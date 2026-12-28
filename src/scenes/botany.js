import {
  Vector3,
  InstancedMesh,
  InstancedBufferAttribute,
  Object3D,
  DynamicDrawUsage,
  IcosahedronGeometry,
  MeshBasicMaterial,
  BufferGeometry,
  Float32BufferAttribute,
  Points,
  PointsMaterial,
} from 'three'
import { ease, windowed, range } from '../time.js'
import { surface, group, randomSeed } from './optics.js'

function flowerRelief(u, v) {
  const spine = 0.805 - 0.615 * v
  const width = 0.35 * Math.pow(Math.sin(Math.PI * v), 0.52)
  const center = Math.max(0, 1 - ((u - spine) / (width + 0.03)) ** 2)
  const ridges = 0.012 * Math.sin(u * 33 + v * 54) + 0.012 * Math.cos(48 * u - 39 * v)
  return 0.215 * Math.sqrt(center) * Math.sin(v * Math.PI) ** 0.45 + ridges * center - 0.06 * (u - 0.5)
}

// The loose flecks are irregular solids mapped from the skin of the flower.
function scatter(parent, map) {
  const rand = randomSeed(4496)
  const count = 95
  const geometry = new IcosahedronGeometry(1, 0)
  const material = new MeshBasicMaterial({ map, transparent: true })
  const shards = new InstancedMesh(geometry, material, count)
  shards.instanceMatrix.setUsage(DynamicDrawUsage)
  shards.frustumCulled = false
  shards.renderOrder = -1
  parent.add(shards)
  const patches = [],
    specks = []
  for (let i = 0; i < count; i++) {
    const cx = 0.23 + rand() * 0.58,
      cy = 0.73 - 0.52 * cx + rand() * 0.1
    patches.push(cx, cy, i)
    const angle = rand() * 6.28,
      d = 0.48 + rand() * 0.42
    const radius = i < 8 ? 0.012 + rand() * 0.018 : 0.001 + rand() ** 2 * 0.006
    specks.push({
      radius,
      x: Math.cos(angle) * d * 0.97,
      y: Math.sin(angle) * d * 0.86,
      z: (rand() - 0.5) * 0.95,
      speed: rand() + 0.3,
    })
  }
  geometry.setAttribute('patchUV', new InstancedBufferAttribute(new Float32Array(patches), 3))
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute vec3 patchUV;\n' +
      shader.vertexShader
        .replace(
          '#include <uv_vertex>',
          '#include <uv_vertex>\nvMapUv = patchUV.xy + .06 * position.xy;',
        )
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\ntransformed *= 1.+.25*sin(position.x*28.+position.y*15.+patchUV.z);',
        )
  }
  const shard = new Object3D()
  return (frame, progress, scale) => {
    const { clock, t, x, y } = frame
    shards.scale.setScalar(scale)
    material.opacity = 1 - ease(4.4, 5.5, t)
    const time = t + clock * 0.42
    for (let i = 0; i < count; i++) {
      const o = specks[i]
      shard.scale.set(o.radius * 1.45, o.radius, o.radius * 0.6)
      const a = time * 0.17 * o.speed
      const depthOffset = 0.16 * (o.z + 0.3)
      shard.position.set(
        o.x * Math.cos(a) - o.y * Math.sin(a) + x * depthOffset,
        o.y * Math.cos(a) + o.x * Math.sin(a) + 0.024 * Math.sin(i + time) - y * depthOffset,
        o.z + progress * (0.5 + o.speed),
      )
      shard.rotation.set(time * o.speed + i, 2 * i + time * 0.6, i + time * 0.8)
      shard.updateMatrix()
      shards.setMatrixAt(i, shard.matrix)
    }
    shards.instanceMatrix.needsUpdate = true
  }
}

function pollen(parent) {
  const rand = randomSeed(115)
  const positions = []
  for (let i = 0; i < 900; i++) positions.push((rand() - 0.5) * 7, (rand() - 0.5) * 5, rand() * 4 - 2)
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(positions, 3))
  const points = new Points(
    geo,
    new PointsMaterial({
      size: 0.007,
      color: 0xffefaa,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    }),
  )
  parent.add(points)
  return points
}

function fanRelief(u, v) {
  const a = Math.atan2(u - 0.5, 0.76 - v)
  const d = Math.hypot(u - 0.5, v - 0.76)
  return (0.07 * Math.cos(a * 10) + 0.15 * Math.sin(9 * d + a * 1.7)) * d
}

export function botany(scene, { flower, leaf }) {
  const opening = group(scene)
  const bud = surface(flower, 0.92, 1.38, flowerRelief, 144)
  opening.add(bud)
  const pieces = scatter(opening, flower)
  const canopy = group(scene)
  const leaves = []
  const fan = surface(leaf, 1.72, 1.58, fanRelief, 95)
  canopy.add(fan)
  const motes = pollen(canopy)
  // Passing foreground leaves create an iris at entry and exit.
  for (let i = 0; i < 9; i++) {
    const copy = fan.clone()
    copy.material = fan.material.clone()
    copy.material.color.setHex(i % 2 ? 0x515442 : 0x909679)
    copy.renderOrder = i < 5 ? -1 : 2
    canopy.add(copy)
    leaves.push(copy)
  }
  const target = new Vector3()
  return (frame, camera) => {
    const { t, x, y, aspect, portrait, clock } = frame
    opening.visible = t < 5.85
    canopy.visible = t > 5 && t < 13.55
    if (opening.visible) {
      const advance = ease(1.05, 5.78, t)
      const dive = range(2.5, 5.8, t) ** 2.55
      const scale = portrait ? Math.min(0.48, 0.92 * aspect) / 0.69 : Math.min(1, (0.51 * aspect) / 0.69)
      const orbit = 0.1 * Math.sin(clock * 0.61) + 0.47 * advance + x * 0.39
      const dist = 3 - advance * 0.98 - dive * 1.75
      camera.position.set(
        Math.sin(orbit) * dist,
        0.06 * Math.sin(clock * 0.55) + 0.32 * y + 0.4 * advance - 0.42 * dive,
        Math.cos(orbit) * dist,
      )
      target.set(0, 0, 0)
      camera.lookAt(target)
      bud.rotation.set(
        y * 0.055 + 0.032 * Math.sin(clock * 0.8),
        -0.045 * Math.sin(clock * 0.74),
        0.032 * Math.sin(clock * 0.51) + advance * 0.56,
      )
      bud.position.set(
        -0.015 * x,
        (portrait ? 0.02 : 0.06) + 0.012 * Math.sin(clock * 1.1) - 0.12 * advance,
        0,
      )
      bud.scale.setScalar(scale * (1 + 0.14 * advance) + dive * (1 - scale))
      bud.material.opacity = 1 - ease(5.25, 5.85, t)
      pieces(frame, dive, scale)
    }
    if (canopy.visible) {
      const enter = 1 - ease(5.5, 8.3, t),
        exit = ease(10.1, 13.4, t)
      const leafScale = portrait ? Math.min(1.05, aspect * 1.14) : Math.min(1, aspect * 0.73)
      if (!opening.visible) {
        const orbit = -enter * 0.9 + 0.43 * exit + 0.065 * (t - 9) + 0.08 * x
        const distance = 3 - enter * 1.12 - exit * 0.94
        camera.position.set(
          Math.sin(orbit) * distance,
          enter * 1.22 - 0.98 * exit + y * 0.2,
          Math.cos(orbit) * distance,
        )
        target.set(-0.08 * exit, 0, 0)
        camera.lookAt(target)
        camera.rotateZ(-0.32 * enter + 0.15 * exit)
      }
      fan.position.set((portrait ? 0.1 : 0.335) * aspect, portrait ? -0.17 : 0, 0.1)
      fan.rotation.set(
        0.04 * y + 0.25 * exit,
        0.17 * Math.cos(clock * 0.4) + 0.15 * x,
        0.25 - 0.06 * (t - 7) + 0.036 * Math.sin(clock),
      )
      fan.scale.setScalar(leafScale * (1 + enter * 0.5 + exit * 0.46))
      const opacity = windowed(5.25, 6.65, 12.15, 13.55, t)
      fan.material.opacity = opacity
      motes.rotation.set(0, clock * 0.013 + t * 0.055, t * 0.02)
      motes.material.opacity = opacity * 0.46
      for (let i = 0; i < leaves.length; i++) {
        const l = leaves[i],
          a = i * 2.4 + 0.19 * t + 0.025 * clock
        const r = i < 5 ? 1.85 : 1.55 - enter * 0.9 - exit * 0.82
        l.position.set(
          Math.cos(a) * r * aspect,
          Math.sin(a) * r,
          i < 5 ? -0.94 : 1.06 + 0.35 * Math.sin(i + clock * 0.23),
        )
        l.rotation.set(0.45 * Math.sin(a * 1.2), i, 0.9 + a)
        l.scale.setScalar((i < 5 ? 1.4 : 0.9) * Math.min(1, aspect * 1.4))
        l.material.opacity = opacity * (i < 5 ? 0.24 : 0.85)
      }
    }
  }
}
