import { BufferGeometry, Float32BufferAttribute, Mesh, ShaderMaterial } from 'three'
import { ease, mix } from '../time.js'

const start = -1.315
const end = 0.36
export const emberX = -1.135

// Keep the ash, char line and wrapper on one surface through the end-on orbit.
// Pack the short rings around the broken edge and the folds of the mouthpiece.
function rolledLeaf() {
  const positions = [],
    coords = [],
    indices = []
  const sides = 112
  function ring(x, radius, cap = 1) {
    const offset = positions.length / 3
    const u = (x - start) / (end - start)
    const ash = 1 - ease(-1.2, -1.124, x)
    const fold = ease(0.294, end, x)
    for (let j = 0; j < sides; j++) {
      const a = (2 * Math.PI * j) / sides
      const y = Math.sin(a),
        z = Math.cos(a)
      const creases =
        0.018 * Math.sin(5 * a + 12 * x) +
        0.01 * Math.cos(9 * a - 33 * x) +
        0.008 * Math.sin(3 * a + 56 * x)
      const flakes =
        Math.sin(13 * a + 86 * x) * Math.cos(7 * a - 128 * x) + 0.41 * Math.sin(35 * a + 79 * x)
      const r = radius * (1 + creases + 0.021 * ash * flakes + 0.034 * fold * Math.sin(8 * a))
      const edge =
        ash * (0.0016 * flakes + 0.003 * Math.cos(3 * a)) + fold * 0.004 * Math.sin(5 * a)
      positions.push(
        x + cap * edge,
        y * r + 0.004 * Math.sin(u * 10),
        z * r + 0.005 * Math.sin(u * 6),
      )
      // The end plate is projected along the axis. The side plate wraps around it.
      const angle = a > Math.PI ? a - 2 * Math.PI : a
      const arc =
        Math.sign(angle) *
        Math.min(Math.abs(angle) / 2.28, (Math.PI - Math.abs(angle)) / (Math.PI - 2.28))
      coords.push(u, arc * cap)
      if (offset === 0) continue
      const b = offset + j,
        c = offset + ((j + 1) % sides)
      indices.push(b - sides, b, c, b - sides, c, c - sides)
    }
  }
  for (let i = 0; i <= 24; i++) {
    const a = (i * Math.PI) / 48
    ring(start + 0.04 * (1 - Math.cos(a)), 0.098 * Math.sin(a), Math.sin(a))
  }
  for (let i = 1; i <= 60; i++) ring(mix(start + 0.04, -1.1, i / 60), mix(0.098, 0.102, i / 60))
  for (let i = 1; i <= 175; i++) ring(mix(-1.1, end, i / 175), mix(0.102, 0.081, i / 175))
  ring(end + 0.004, 0.076)
  ring(end - 0.01, 0.063)
  ring(end - 0.018, 0, 0)
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(coords, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

export function blunt({ roll, coal }) {
  const material = new ShaderMaterial({
    transparent: true,
    uniforms: {
      wrapper: { value: roll },
      embers: { value: coal },
      heat: { value: 0 },
      grip: { value: 0 },
      fade: { value: 1 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 local, vNormal;
      void main(){
        vUv=uv;
        local=position;
        vNormal=normalMatrix*normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform sampler2D wrapper,embers;
      uniform float heat,grip,fade;
      varying vec2 vUv;
      varying vec3 local,vNormal;
      void main(){
        vec3 n=normalize(vNormal);
        // Stay inside the silhouette of the side photograph (2172 x 724).
        float sideY=.523+vUv.y*mix(.127,.147,smoothstep(.075,.16,vUv.x));
        vec3 leaf=texture2D(wrapper,vec2(.016+vUv.x*.965,sideY)).rgb;
        vec3 tip=texture2D(embers,.5+local.zy*4.52).rgb;
        // Carry the darker fissures onto the sides of the ash.
        vec3 cinder=texture2D(embers,vec2(.2+vUv.x*5.1,.5+.43*vUv.y)).rgb;
        leaf=mix(leaf,cinder,.61*(1.-smoothstep(.045,.098,vUv.x)));
        float side=smoothstep(.01,.034,vUv.x+.009*(tip.g-leaf.g));
        vec3 albedo=mix(tip,leaf,side);
        float ash=1.-smoothstep(.115,.155,vUv.x);
        float fire=ash*smoothstep(.21,.75,albedo.r-albedo.b);
        float key=max(0.,dot(n,normalize(vec3(-.42,.83,.48))));
        float rim=pow(1.-clamp(n.z,0.,1.),2.)*max(0.,n.y);
        float shadow=grip*exp(-32.*local.x*local.x)*(.18+.48*abs(n.y));
        vec3 lit=albedo*(.67+.55*key+.32*rim)*(1.-shadow);
        lit+=vec3(.19,.104,.046)*rim*(1.-ash);
        vec3 glow=albedo*vec3(1.28,1.18,.98)+vec3(.19,.079,.014);
        gl_FragColor=vec4(mix(lit,glow*heat,fire),fade);
      }`,
  })
  return new Mesh(rolledLeaf(), material)
}
