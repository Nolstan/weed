import {
  Mesh,
  CylinderGeometry,
  RingGeometry,
  MeshBasicMaterial,
  ShaderMaterial,
  CanvasTexture,
  SRGBColorSpace,
} from 'three'
import { group } from './optics.js'
import { ease, windowed } from '../time.js'

function labelTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 768
  const ctx = canvas.getContext('2d')
  ctx.translate(384, 384)
  ctx.fillStyle = '#ff4821'
  ctx.fillRect(-384, -384, 768, 768)
  ctx.fillStyle = '#12120d'
  ctx.textAlign = 'center'
  ctx.font = '700 110px Instrument, sans-serif'
  ctx.fillText('Highform', 0, -135)
  ctx.font = '700 28px Instrument, sans-serif'
  ctx.fillText('SIDE A', -224, 10)
  ctx.fillText('33 ⅓', 224, 10)
  ctx.font = '48px Anton, sans-serif'
  ctx.fillText('ROOTS & RHYTHM', 0, 184)
  ctx.font = '600 24px Instrument, sans-serif'
  ctx.fillText('NOLSTAN KUMWENDA', 0, 232)
  for (const r of [360, 350, 79, 66]) {
    ctx.beginPath()
    ctx.lineWidth = 3
    ctx.arc(0, 0, r, 0, Math.PI * 2)
    ctx.stroke()
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

export function record(scene) {
  const vinyl = group(scene)
  const side = new Mesh(
    new CylinderGeometry(1, 1, 0.019, 160, 1, true),
    new MeshBasicMaterial({ color: 0x393936, transparent: true }),
  )
  side.rotation.x = Math.PI / 2
  const disk = new Mesh(
    new RingGeometry(0.018, 1, 192),
    new ShaderMaterial({
      transparent: true,
      uniforms: { angle: { value: 0 }, fade: { value: 1 } },
      vertexShader: `
      varying vec2 coord;
      void main(){
        coord=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec2 coord;
      uniform float angle,fade;
      void main(){
        float r=length(coord);
        float a=atan(coord.y,coord.x);
        float groove=sin(1500.*r + a + sin(r*68.)*.6);
        float band=sin(r*49.)*.013+.022*sin(r*225.);
        float spec=pow(abs(cos(a+angle-.5)),24.)*.28 + pow(abs(sin(a+angle+.3)),8.)*.12;
        float light=.058+band+spec*(.84+.25*groove)+.019*groove;
        light*=smoothstep(.002,.006,abs(fract(r*5.)-.2))*.8+.2;
        if(r>.98) light=.12+.12*sin(r*330.)+spec;
        gl_FragColor=vec4(vec3(.96,.97,1.)*light,fade);
      }`,
    }),
  )
  disk.position.z = 0.01
  const label = new Mesh(
    new RingGeometry(0.025, 0.333, 128),
    new MeshBasicMaterial({ transparent: true, map: labelTexture() }),
  )
  label.position.z = 0.013
  vinyl.add(disk, side, label)
  return ({ t, aspect, clock, x, y }) => {
    vinyl.visible = t > 18 && t <= 22.1
    if (!vinyl.visible) return
    const entry = 1 - ease(18, 20.42, t),
      macro = ease(20.68, 22.85, t)
    const a = (20.6 - t) * 2.35 - clock * 0.22
    const fade = windowed(18, 18.45, 22.12, 22.83, t)
    side.material.opacity = label.material.opacity = disk.material.uniforms.fade.value = fade
    disk.material.uniforms.angle.value = a
    vinyl.rotation.set(0.36 + entry * 0.95 - macro * 0.43 + y * 0.15, -0.19 + entry * 0.55 + x * 0.11, a)
    vinyl.position.set(entry * aspect * 1.64, entry * 0.4, macro * 2.94)
    vinyl.scale.setScalar((0.84 + 0.25 * entry) * Math.min(1, aspect * 1.05))
  }
}
