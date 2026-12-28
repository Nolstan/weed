import { PerspectiveCamera, Scene, TextureLoader, SRGBColorSpace, WebGLRenderer } from 'three'
import { botany } from './scenes/botany.js'
import { record } from './scenes/record.js'
import { ritual } from './scenes/ritual.js'
import { exhale } from './scenes/exhale.js'

export async function createStage(canvas) {
  const context = canvas.getContext('webgl2', {
    alpha: true,
    antialias: false,
    powerPreference: 'high-performance',
  })
  if (!context) throw Error('WebGL 2 unavailable')
  const renderer = new WebGLRenderer({ canvas, context, alpha: true })
  renderer.setClearColor(0, 0)
  const camera = new PerspectiveCamera((2 * Math.atan(1 / 3) * 180) / Math.PI, 1, 0.024, 32)
  const scene = new Scene()
  const loader = new TextureLoader()
  const maps = {}
  async function load(name) {
    const map = await loader.loadAsync('/images/' + name + '.webp')
    if (['flower', 'leaf', 'hand'].includes(name)) map.colorSpace = SRGBColorSpace
    map.anisotropy = Math.min(2, renderer.capabilities.getMaxAnisotropy())
    maps[name] = map
  }
  await Promise.all(
    ['flower', 'leaf', 'roll', 'coal', 'tendril', 'hand', 'cloud', 'signature'].map(load),
  )
  const shots = [botany, record, ritual, exhale].map((build) => build(scene, maps))
  // Lower the moving resolution only after sustained GPU pressure. Resolve a
  // still at full quality whenever the visitor stops scrubbing.
  let w,
    h,
    lastRatio,
    quality = 1,
    slow = 0,
    fast = 0
  return (frame) => {
    if (frame.moving) {
      slow = frame.delta > 0.034 ? slow + 1 : Math.max(0, slow - 1)
      fast = frame.delta < 0.019 ? fast + 1 : 0
      if (slow >= 5) {
        quality = Math.max(0.5, quality - 0.25)
        slow = 0
      }
      if (fast >= 80) {
        quality = Math.min(1, quality + 0.25)
        fast = 0
      }
    }
    const ratio = frame.moving ? quality : 1
    if (w !== frame.width || h !== frame.height || lastRatio !== ratio) {
      w = frame.width
      h = frame.height
      lastRatio = ratio
      renderer.setDrawingBufferSize(
        w,
        h,
        ratio * Math.min(devicePixelRatio, 1.8, Math.sqrt(2800000 / (w * h))),
      )
      camera.aspect = frame.aspect
      camera.updateProjectionMatrix()
    }
    camera.position.set(0, 0, 3)
    camera.rotation.set(0, 0, 0)
    for (const shot of shots) shot(frame, camera)
    renderer.render(scene, camera)
  }
}
