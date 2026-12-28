import {
  Mesh,
  ShaderMaterial,
  AdditiveBlending,
  PlaneGeometry,
  Vector3,
  MeshBasicMaterial,
  CanvasTexture,
  Sprite,
  SpriteMaterial,
} from 'three'
import { group } from './optics.js'
import { blunt, emberX } from './blunt.js'
import { ease, mix, windowed } from '../time.js'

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

function heat(parent, tendril) {
  const glow = new Sprite(
    new SpriteMaterial({
      map: glowTexture(),
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
      depthTest: false,
    }),
  )
  glow.renderOrder = 4
  // Keep the wisps upright as the leaf rolls. Two streams share a source,
  // then travel at different speeds and broaden as they lose heat.
  const smoke = new Mesh(
    new PlaneGeometry(1.34, 1.75).translate(0, 0.875, 0),
    new ShaderMaterial({
      uniforms: {
        plume: { value: tendril },
        time: { value: 0 },
        opacity: { value: 0 },
      },
      transparent: true,
      depthWrite: false,
      vertexShader: `
        varying vec2 vUv;
        void main(){
          vUv=uv;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader: `
        uniform sampler2D plume;
        uniform float time,opacity;
        varying vec2 vUv;
        float stream(vec2 p,float t,float direction){
          float h=p.y;
          float wave=8.*h-t;
          float drift=sin(wave+sin(4.*h-t*.37))+.37*sin(2.8*wave+direction);
          float width=.42+.64*h+.09*sin(wave);
          float x=(p.x+(.04+.045*direction)*h*drift)/width;
          float y=h+h*(.073*sin(wave+3.*x)+.026*cos(21.*x-2.*t));
          vec2 uv=vec2(.492+direction*x,.057+.934*y);
          uv.x+=h*.019*sin(y*54.-3.*t+9.*x);
          return texture2D(plume,uv).r;
        }
        void main(){
          vec2 p=vUv-vec2(.5,0.);
          p.x+=p.y*(.041+.115*sin(5.*p.y-time*.77))+.018*sin(19.*p.y-time*2.)*smoothstep(0.,.24,p.y);
          float density=stream(p,time,1.)+.51*stream(p,time*1.24+2.,-1.);
          float edge=1.-smoothstep(.28,.5,abs(vUv.x-.5));
          float fade=smoothstep(0.,.04,p.y)*(1.-smoothstep(.58,.97,p.y))*edge;
          vec3 light=mix(vec3(.98,.62,.36),vec3(.79,.86,.92),smoothstep(0.,.18,p.y));
          gl_FragColor=vec4(light,opacity*fade*(1.-exp(-density*1.35)));
        }`,
    }),
  )
  smoke.renderOrder = 2
  parent.add(smoke, glow)
  return (position, camera, time, fire, opacity, scale) => {
    glow.position.copy(position)
    glow.scale.setScalar(0.54 * scale)
    glow.material.opacity = 0.28 * fire * opacity
    smoke.position.set(-0.028, 0.054, 0).multiplyScalar(scale).applyQuaternion(camera.quaternion)
    smoke.position.add(position)
    smoke.quaternion.copy(camera.quaternion)
    smoke.scale.setScalar(scale)
    smoke.material.uniforms.time.value = time
    smoke.material.uniforms.opacity.value = 0.78 * opacity
  }
}

export function ritual(scene, maps) {
  const stage = group(scene),
    lift = group(stage)
  const fingers = rigHand(maps.hand)
  const roll = blunt(maps)
  const path = new Vector3(),
    sight = new Vector3()
  lift.add(fingers, roll)
  const updateHeat = heat(stage, maps.tendril)

  return ({ t, clock, aspect, x, y }, camera) => {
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
    const macro = ease(0.46, 1, entry)
    lift.rotation.set(
      pitch * (1 - macro),
      mix(yaw, 0.06, macro),
      mix(0.37 * float + 0.15 * align + twist * 0.13, -0.248, macro),
    )
    lift.scale.setScalar(scale)
    lift.position.set(
      scale * (0.41 + entry * 0.13 - twist * 0.26) + x * 0.012,
      breath - 0.06 + entry * 0.16 + 0.105 * twist,
      entry * 1.36 + draw * 2.13,
    )
    roll.rotation.x = entry * 1.35 + float * (t - 25) * 0.35
    fingers.visible = t > 26.8
    fingers.position.set(reaching * (2.4 + aspect), reaching * 1.6, 0.013 + reaching * 0.85)
    fingers.rotation.set(-reaching * 0.72, -reaching * 0.27, reaching * 0.62)
    fingers.morphTargetInfluences[0] = opening
    fingers.material.opacity = opacity * ease(26.8, 27.9, t)
    const time = clock * 0.86 + t * 0.54
    const fire = 1 + 0.075 * Math.sin(time * 4.8) + 0.035 * Math.sin(time * 11.4) + 0.3 * draw
    roll.material.uniforms.fade.value = opacity
    roll.material.uniforms.heat.value = fire
    roll.material.uniforms.grip.value = 1 - opening
    if (entry > 0) {
      // Frame the tip independently of sensor width through the radial match cut.
      roll.localToWorld(path.set(mix(emberX, -1.31, macro), 0, 0))
      const distance = mix(2.6, 0.358, entry)
      const f = (distance * (1 - entry) * scale) / 3
      sight.set(-0.79 * f, -0.49 * f, -distance).applyQuaternion(camera.quaternion)
      sight.add(camera.position).sub(path)
      lift.position.addScaledVector(sight, ease(0, 0.37, entry))
    }
    roll.localToWorld(path.set(emberX, 0, 0))
    updateHeat(path, camera, time, fire, opacity * (1 - 0.88 * macro), scale)
  }
}
