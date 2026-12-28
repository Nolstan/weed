import {
  Mesh,
  CylinderGeometry,
  MeshStandardMaterial,
  DirectionalLight,
  HemisphereLight,
  ShaderMaterial,
  AdditiveBlending,
  PlaneGeometry,
  Vector3,
  MeshBasicMaterial,
  CanvasTexture,
  Sprite,
  SpriteMaterial,
  RepeatWrapping,
  SphereGeometry,
} from 'three'
import { group, randomSeed } from './optics.js'
import { ease, mix, windowed } from '../time.js'

const TIP = -1.18
const end = 0.36

// Anatomical pivots on the source plate, in pixels. The web and wrist stay
// anchored as pressure transfers from the distal joints to the pads.
function rigHand(texture) {
  const unit = 0.00195
  const geo = new PlaneGeometry(1, 1, 156, 80)
  const { uv, position } = geo.attributes
  const open = new Float32Array(position.array.length)
  const originX = 230,
    originY = 440
  for (let i = 0; i < position.count; i++) {
    const px = uv.getX(i) * 1774,
      py = (1 - uv.getY(i)) * 887
    const thumb = ease(385, 486, py)
    const blend = 1 - ease(460, 1050, px)
    const z =
      blend * (thumb * 0.112 - 0.044) - 0.18 * ease(890, 1760, px) - 0.08 * ((py - 450) / 440) ** 2
    const sx = (px - originX) * unit * (1 + ease(1270, 1774, px) * 0.45),
      sy = (originY - py) * unit
    const weight = 1 - ease(270, 915, px)
    const y = sy + weight * mix(-0.023, 0.031, thumb)
    position.setXYZ(i, sx, y, z)
    // Blend an open pose using separate rotations about the knuckles.
    const pivot = mix(635, 744, thumb)
    const a = mix(-0.154, 0.126, thumb) * blend
    const dx = (px - pivot) * unit,
      dy = (mix(225, 583, thumb) - py) * unit
    open[i * 3] = sx + dx * (Math.cos(a) - 1) - dy * Math.sin(a)
    open[i * 3 + 1] = y + dx * Math.sin(a) + dy * (Math.cos(a) - 1)
    open[i * 3 + 2] = z + 0.06 * weight * (thumb - 0.5)
  }
  const attr = position.clone()
  attr.array.set(open)
  geo.morphAttributes.position = [attr]
  const material = new MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    alphaTest: 0.02,
  })
  const hand = new Mesh(geo, material)
  hand.renderOrder = 3
  return hand
}

function wrap(texture) {
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.repeat.set(0.48, 1.48)
  const width = end - TIP
  const geometry = new CylinderGeometry(0.081, 0.102, width, 72, 119)
  const pos = geometry.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i)
    const a = Math.atan2(x, z)
    const r =
      1 +
      0.021 * Math.cos(a * 5 + y * 11) +
      0.009 * Math.sin(9 * a - y * 32) +
      0.012 * Math.cos(a + 46 * y)
    pos.setXYZ(i, x * r, y + 0.006 * Math.sin(a * 6), z * r + 0.008 * Math.cos(3 * y))
  }
  geometry.computeVertexNormals()
  const m = new MeshStandardMaterial({
    map: texture,
    roughness: 0.89,
    bumpMap: texture,
    bumpScale: 0.0035,
    transparent: true,
  })
  const roll = new Mesh(geometry, m)
  roll.rotation.z = -Math.PI / 2
  roll.position.x = (end + TIP) / 2
  return roll
}

function ember(map) {
  const geo = new SphereGeometry(1, 96, 50)
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const edge =
      1 +
      0.048 * Math.sin(x * 11 + y * 22) +
      0.05 * Math.cos(y * 24 + z * 9) +
      0.028 * Math.sin(48 * z - x * 47)
    p.setXYZ(i, x * 0.145 * edge, y * 0.106 * edge, z * 0.106 * edge)
  }
  geo.computeVertexNormals()
  const material = new ShaderMaterial({
    transparent: true,
    uniforms: { tex: { value: map }, time: { value: 0 }, fade: { value: 0 } },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 local;
      void main(){
        vUv=uv;
        local=position;
        vNormal=normalMatrix*normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform sampler2D tex;
      uniform float time,fade;
      varying vec2 vUv;
      varying vec3 vNormal,local;
      void main(){
        float noise=texture2D(tex,vUv*.76).r;
        float big=texture2D(tex,vUv*.095).r;
        float heat=.62+sin(time*5.3)*.06+sin(time*9.3)*.032;
        float flame=smoothstep(.15,.36,big*.54+noise*.68);
        float band=1.-smoothstep(.012,.071,abs(local.x-.033+(big-.3)*.111));
        float ash=.1+.53*noise+.09*max(vNormal.y,0.);
        float lum=flame*heat+band*.66;
        vec3 hot=vec3(lum*1.63,lum*lum*.59,lum*lum*lum*.21);
        vec3 color=mix(vec3(ash),hot,smoothstep(.25,.59,lum));
        if(local.x>.091) color*=.1;
        gl_FragColor=vec4(color,fade);
      }`,
  })
  const mesh = new Mesh(geo, material)
  mesh.position.x = TIP
  return mesh
}

function glowTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 192
  const ctx = c.getContext('2d')
  const grad = ctx.createRadialGradient(96, 96, 1, 96, 96, 95)
  grad.addColorStop(0, '#ffca60')
  grad.addColorStop(0.16, '#ff460296')
  grad.addColorStop(0.43, '#ff2c0130')
  grad.addColorStop(1, '#ff1e0000')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 192, 192)
  return new CanvasTexture(c)
}

function heat(parent, cloud) {
  const glow = new Sprite(
    new SpriteMaterial({
      map: glowTexture(),
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
    }),
  )
  glow.renderOrder = 4
  const smoke = group(parent)
  parent.add(glow)
  const rand = randomSeed(564)
  for (let i = 0; i < 13; i++) {
    const s = new Sprite(
      new SpriteMaterial({
        map: cloud,
        blending: AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
    )
    s.material.rotation = rand() * 6.28
    smoke.add(s)
  }
  return (position, time, opacity, scale) => {
    smoke.position.copy(position)
    glow.position.copy(position)
    glow.position.z += 0.12 * scale
    glow.scale.setScalar(0.78 * scale)
    glow.material.opacity = (0.55 + 0.13 * Math.cos(time * 5.8)) * opacity
    smoke.children.forEach((s, i) => {
      const phase = (time * 0.145 + i / 13) % 1
      const size = scale * (0.1 + phase * 0.9)
      s.position.set(scale * phase * Math.sin(phase * 8 - time) * 0.21, phase * scale * 1.36, 0)
      s.scale.set(size * 0.66, size * 1.3, 1)
      s.material.opacity = opacity * (1 - phase) * 0.17
    })
  }
}

export function ritual(scene, { hand, surface, cloud }) {
  const stage = group(scene),
    lift = group(stage),
    blunt = group(lift)
  const fingers = rigHand(hand)
  const wrapper = wrap(surface),
    ash = ember(surface)
  const path = new Vector3(),
    sight = new Vector3()
  const key = new DirectionalLight(0xffead9, 2.6)
  key.position.set(-2, 3, 1)
  const rim = new DirectionalLight(0xff9e5a, 3)
  rim.position.set(-1, 2, -2)
  stage.add(key, rim, new HemisphereLight(0xffeace, 0x593320, 0.65))
  lift.add(fingers)
  blunt.add(wrapper, ash)
  const updateHeat = heat(stage, cloud)

  return ({ t, clock, aspect, portrait, x, y }, camera) => {
    stage.visible = t > 22.1 && t < 31.04
    if (!stage.visible) return
    const opacity = windowed(22, 22.1, 30.98, 31.04, t)
    const entry = 1 - ease(22.38, 25.12, t)
    const align = ease(25.05, 28.36, t)
    const reaching = 1 - ease(26.79, 28.58, t)
    const opening = 1 - ease(28.26, 28.92, t)
    const draw = ease(29, 31.48, t)
    const twist = ease(29, 30.68, t)
    const scale = Math.min(1.18, aspect * 1.018)
    const breath = Math.sin(clock * 0.87) * 0.015
    const float = 1 - align
    const sweep = entry * 1.35 + 0.16 * float + 0.07 * x
    camera.position.set(-Math.sin(sweep) * 3, 0.2 * y + entry * 0.76, Math.cos(sweep) * 3)
    camera.lookAt(0, 0, 0)
    // Pull away from the burning tip, roll onto the side, and return to the lens.
    const yaw = entry * 0.26 + float * 0.16 + draw * 0.29
    const pitch = float * 0.19
    lift.rotation.set(pitch, yaw, 0.37 * float + 0.15 * align + twist * 0.13)
    lift.scale.setScalar(scale)
    lift.position.set(
      scale * (0.41 + entry * 0.13 - twist * 0.26) + x * 0.012,
      breath - 0.06 + entry * 0.16 + 0.105 * twist,
      entry * 1.36 + draw * 2.13,
    )
    blunt.rotation.x = entry * 2.3 + float * (t - 25) * 0.77
    fingers.visible = t > 26.8
    fingers.position.set(reaching * (2.4 + aspect), reaching * 1.6, 0.013 + reaching * 0.85)
    fingers.rotation.set(-reaching * 0.72, -reaching * 0.27, reaching * 0.62)
    fingers.morphTargetInfluences[0] = opening
    fingers.material.opacity = opacity * ease(26.8, 27.9, t)
    wrapper.material.opacity = opacity
    ash.material.uniforms.fade.value = opacity
    ash.material.uniforms.time.value = t + clock
    ash.getWorldPosition(path)
    if (entry > 0) {
      // Frame the tip independently of sensor width through the radial match cut.
      const distance = mix(2.6, 0.345, entry)
      const f = (distance * (1 - entry) * scale) / 3
      sight.set(-0.79 * f, -0.49 * f, -distance).applyQuaternion(camera.quaternion)
      sight.add(camera.position).sub(path)
      lift.position.addScaledVector(sight, ease(0, 0.37, entry))
      ash.getWorldPosition(path)
    }
    updateHeat(path, clock + t, opacity, scale)
  }
}
