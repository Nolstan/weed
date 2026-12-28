import {
  BufferGeometry,
  Float32BufferAttribute,
  Mesh,
  PlaneGeometry,
  Points,
  ShaderMaterial,
  Vector2,
  AdditiveBlending,
} from 'three'
import { ease, windowed } from '../time.js'
import { group, randomSeed } from './optics.js'

// Sample the luminous filaments of the inscription. Each mote will travel from
// the same volume of breath to its own point on a letter, in either direction.
function smokeParticles(map, uniforms) {
  const sample = document.createElement('canvas')
  sample.width = 540
  sample.height = 360
  const ctx = sample.getContext('2d')
  ctx.drawImage(map.image, 0, 0, 540, 360)
  const pixels = ctx.getImageData(0, 0, 540, 360).data
  const rand = randomSeed(47814),
    coords = [],
    scatter = []
  for (let j = 0; j < pixels.length; j += 4) {
    if (rand() > (0.34 * pixels[j]) / 255) continue
    const i = j / 4
    coords.push((i % 540) / 540 - 0.5, 0.5 - Math.floor(i / 540) / 360, rand())
    const a = rand() * Math.PI * 2,
      d = rand() ** 0.75
    scatter.push(Math.cos(a) * d, Math.sin(a) * d, rand())
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(coords, 3))
  geo.setAttribute('scatter', new Float32BufferAttribute(scatter, 3))
  const mat = new ShaderMaterial({
    uniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: AdditiveBlending,
    vertexShader: `
      uniform float aspect,time,forming,growth,power;
      uniform vec2 size;
      attribute vec3 scatter;
      varying float alpha;
      void main(){
        float age=smoothstep(.0,.77+scatter.z*.23,forming);
        vec2 target=position.xy*size;
        vec2 p=scatter.xy;
        float a=sin(time*.35+scatter.z*.7+dot(p,p)*5.)*.77;
        p=mat2(cos(a),sin(a),-sin(a),cos(a))*p;
        p*=vec2(1.1,.65)*growth;
        p+=vec2(.26,-.07)*(1.-growth);
        p=mix(p,target,age);
        p+=.055*vec2(sin(8.*p.y+time),cos(7.*p.x-time))*(1.-.89*age);
        float z=(position.z-.5)*1.4*(1.-age);
        gl_Position=vec4(p.x/aspect,p.y,0.,1.-z*.33);
        gl_PointSize=5.+(1.-age)*scatter.z*12.;
        alpha=(.011+scatter.z*.008)*power;
      }`,
    fragmentShader: `
      varying float alpha;
      void main(){
        vec2 v=gl_PointCoord-.5;
        float d=dot(v,v);
        gl_FragColor=vec4(.75,.85,1.,alpha*(1.-smoothstep(.0,.25,d)));
      }`,
  })
  const points = new Points(geo, mat)
  points.frustumCulled = false
  points.renderOrder = 12
  return points
}

const billow = `
  uniform sampler2D vapour, letters;
  uniform float aspect,time,forming,growth,fade;
  uniform vec2 size,parallax;
  varying vec2 vUv;
  mat2 turn(float a){return mat2(cos(a),-sin(a),sin(a),cos(a));}
  // Two counter-rotating flow fields carry the foreground and rear wisps.
  vec2 flow(vec2 p, float t){
    vec2 q=p*2.7;
    vec2 curl=vec2(sin(q.y*1.47+t+sin(q.x*1.4)), cos(q.x*1.21-t*.6+sin(q.y)));
    q=turn(.86)*(q*2.72+curl);
    curl+=.41*vec2(cos(q.y+t),sin(q.x+t*1.2));
    q=turn(-1.04)*(q*2.13+curl);
    return curl+.155*vec2(sin(q.x-t*.88),cos(q.y+t*.8));
  }
  void main(){
    vec2 p=(vUv-.5)*vec2(2.*aspect,2.);
    float t=time*.25;
    vec2 f=flow(p,t);
    float k=smoothstep(.0,1.,forming);
    vec2 origin=vec2(.24,-.08)*(1.-growth);
    vec2 b=(p-origin+parallax*.04)/(growth*1.85+.06);
    float layer1=texture2D(vapour,turn(t*.5)*(b+f*.038)+.5).r;
    float layer2=texture2D(vapour,turn(-t*.62)*(b*1.27-f*.065)+.5).r;
    float layer3=texture2D(vapour,turn(.7+t*.32)*(b*.62+f*.042)+.5).r;
    float fog=(layer1*.75+layer2*.52+layer3*.36)*(1.-k*.88);
    // Refraction falls as the cloud gathers into the dense letter strokes.
    vec2 uv=(p-parallax*.012)/size;
    vec2 st=.5+uv*(1.+.24*(1.-k))+f*(.003+.141*(1.-k));
    float letter=texture2D(letters,st).r;
    float fringe=texture2D(letters,st-f*.015+vec2(.0,-.01)).r;
    float mist=(letter*1.09+fringe*.17)*smoothstep(.04,.9,forming+.075*f.x);
    float density=mist+fog;
    vec3 light=mix(vec3(.68,.79,.88),vec3(1.,.995,.968),smoothstep(.16,.85,density));
    gl_FragColor=vec4(light,min(1.,density)*fade);
  }
`

export function exhale(scene, { cloud, signature }) {
  const volume = group(scene)
  const params = {
    vapour: { value: cloud },
    letters: { value: signature },
    time: { value: 0 },
    aspect: { value: 1 },
    growth: { value: 0 },
    forming: { value: 0 },
    power: { value: 0 },
    fade: { value: 0 },
    size: { value: new Vector2() },
    parallax: { value: new Vector2() },
  }
  const mist = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      uniforms: params,
      vertexShader: `
      varying vec2 vUv;
      void main(){vUv=uv; gl_Position=vec4(position.xy,0.,1.);}
    `,
      fragmentShader: billow,
      transparent: true,
      depthWrite: false,
      depthTest: false,
    }),
  )
  mist.renderOrder = 11
  volume.add(mist, smokeParticles(signature, params))
  return ({ t, aspect, x, y, clock }) => {
    volume.visible = t > 32.65
    if (!volume.visible) return
    const width = Math.min(2.18, aspect * 2)
    params.time.value = clock * 0.6 + t * 1.15
    params.aspect.value = aspect
    params.size.value.set(width, width / 1.5)
    params.parallax.value.set(x, -y)
    params.fade.value = ease(32.65, 33.72, t)
    params.growth.value = ease(32.6, 35.78, t)
    params.forming.value = ease(34, 38.65, t)
    params.power.value = windowed(33.1, 34.6, 36.45, 38.35, t)
  }
}
