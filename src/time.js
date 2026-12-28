// Seconds on the master reel. Each seek lands on a composed frame.
export const duration = 40
export const scenes = [
  { name: 'The flower', start: 0, cue: 0 },
  { name: 'The plant', start: 5.6, cue: 8.6 },
  { name: 'Roots & rhythm', start: 13.1, cue: 16.3 },
  { name: 'The ritual', start: 22.1, cue: 25.3 },
  { name: 'The exhale', start: 27.2, cue: 29.2 },
]
export const beats = [0, 8.6, 16.3, 20.6, 25.3, 29.2, 32.4, 35, duration]
export const chapter = (t) => scenes.findLastIndex((scene) => scene.start <= t)
export const mix = (a, b, t) => a + (b - a) * t
export const clamp = (x) => Math.min(1, Math.max(0, x))
export const range = (a, b, t) => clamp((t - a) / (b - a))
export function ease(a, b, t) {
  const x = range(a, b, t)
  return x * x * (3 - 2 * x)
}
export const windowed = (a, b, c, d, t) => ease(a, b, t) * (1 - ease(c, d, t))
export const number = (n) => String(n).padStart(2, '0')

// The close-up is cropped to cover its frame. Share the crop and push-in
// between the photograph and the WebGL breath, in units of viewport height.
export function inhalePose(t, aspect) {
  const progress = ease(30.9, 33.8, t)
  const width = Math.max(aspect, Math.min(aspect * 2.55, 1930 / 815))
  const height = (width * 815) / 1930
  return {
    width,
    height,
    zoom: 1.02 + 0.32 * progress,
    x: aspect <= 0.9 ? 0.006 * width : 0,
    y: -progress * Math.max(1, height) * 0.035,
  }
}
