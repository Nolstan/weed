import { inspectionLens } from './lens.js'
import { beats, chapter, clamp, duration, ease, mix, number, scenes } from './time.js'
import { layout, sizePoster } from './layout.js'

const updateLens = inspectionLens()
const $ = (id) => document.getElementById(id)
const root = document.documentElement
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const menu = $('index'),
  track = $('progress'),
  play = $('play'),
  next = $('advance')
const audio = $('score'),
  sound = $('sound'),
  fullscreen = $('fullscreen')
const pointer = { x: 0, y: 0 }
const frame = { t: 0, x: 0, y: 0, clock: 0 }
let render,
  length,
  playing = false,
  scrubbing = false,
  travel,
  lastScene,
  lastTime,
  lastPaint
const scrollTime = () => clamp(scrollY / length) * duration
const setTime = (time) => scrollTo(0, Math.round(length * clamp(time / duration)))

function resize() {
  frame.width = innerWidth
  frame.height = innerHeight
  frame.aspect = innerWidth / innerHeight
  frame.portrait = frame.aspect <= 0.9
  length = Math.max(1, document.body.scrollHeight - innerHeight)
  sizePoster(innerWidth, innerHeight)
  lastPaint = null
}
addEventListener('resize', resize)
document.fonts.ready.then(resize)
resize()
frame.t = scrollTime()

// First paint is a normal HTML poster. Only replace it once GPU assets are ready.
function fallback() {
  render = null
  root.classList.remove('has-gl')
  root.classList.add('no-gl')
  $('stage').hidden = true
  const take = document.querySelector('.take')
  take.onloadedmetadata =
    take.onseeked =
    take.onerror =
      () => {
        lastPaint = null
      }
  take.src = '/images/ritual.mp4'
  lastPaint = null
}
$('stage').addEventListener('webglcontextlost', (event) => {
  event.preventDefault()
  fallback()
})
import('./stage.js')
  .then(async ({ createStage }) => {
    render = await createStage($('stage'))
    lastPaint = null
  })
  .catch((err) => {
    console.warn('Using the lightweight film.', err)
    fallback()
  })

function playback(state) {
  playing = state
  play.setAttribute('aria-pressed', state)
  $('play-state').textContent = state ? 'Pause film' : frame.t > 39.96 ? 'Replay film' : 'Play film'
  if (state && !audio.paused) audio.currentTime = frame.t
}
function stop() {
  travel = null
  if (playing) playback(false)
}
function toggle() {
  travel = null
  if (frame.t >= duration - 0.04) {
    frame.t = 0
    setTime(0)
  }
  playback(!playing)
}
function seek(to, instant = false) {
  stop()
  if (reduce.matches || instant) {
    frame.t = to
    setTime(to)
  } else {
    travel = {
      from: frame.t,
      to,
      elapsed: 0,
      seconds: Math.min(1.7, 0.54 + Math.abs(frame.t - to) * 0.066),
    }
  }
}
function step(dir) {
  const t = travel?.to ?? frame.t
  const goal =
    dir > 0 ? beats.find((time) => time > t + 0.15) : beats.findLast((time) => time < t - 0.15)
  seek(goal ?? 0)
}

$('menu').onclick = () => {
  stop()
  $('menu').setAttribute('aria-expanded', true)
  menu.showModal()
}
$('close').onclick = () => menu.close()
menu.onclose = () => $('menu').setAttribute('aria-expanded', false)
const buttons = scenes.map(({ name, cue }, i) => {
  const button = document.createElement('button')
  button.innerHTML = '<small>' + number(i + 1) + '</small>' + name
  button.onclick = () => {
    menu.close()
    if (i === scenes.length - 1 && !reduce.matches) {
      seek(scenes[i].start, true)
      playback(true)
    } else seek(cue, true)
  }
  menu.querySelector('nav').append(button)
  return button
})
document.querySelector('.brand').onclick = (e) => {
  e.preventDefault()
  seek(0, true)
}
next.onclick = () => {
  if (frame.t >= 39.84) seek(0, true)
  else if (frame.t >= 24 && !playing && !reduce.matches) toggle()
  else step(1)
}
play.onclick = toggle
track.oninput = () => seek(Number(track.value), true)
track.onpointerdown = () => {
  scrubbing = true
  stop()
}
addEventListener('pointerup', () => (scrubbing = false))
addEventListener('pointercancel', () => (scrubbing = false))
addEventListener('wheel', stop, { passive: true })
addEventListener('touchmove', stop, { passive: true })
addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') return
  pointer.x = (e.clientX / innerWidth) * 2 - 1
  pointer.y = (e.clientY / innerHeight) * 2 - 1
})
document.addEventListener('pointerleave', () => {
  pointer.x = pointer.y = 0
})
addEventListener('keydown', (e) => {
  if (menu.open || e.metaKey || e.ctrlKey || e.altKey || e.target === track) return
  if (e.key === ' ' && e.target.closest('button,a')) return
  switch (e.key) {
    case ' ':
      toggle()
      break
    case 'ArrowLeft':
    case 'ArrowUp':
    case 'PageUp':
      step(-1)
      break
    case 'ArrowRight':
    case 'ArrowDown':
    case 'PageDown':
      step(1)
      break
    case 'Home':
      seek(0, true)
      break
    case 'End':
      seek(duration, true)
      break
    case 'Escape':
      stop()
      break
    default:
      return
  }
  e.preventDefault()
})
if (!document.fullscreenEnabled) fullscreen.hidden = true
fullscreen.onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await root.requestFullscreen()
  } catch {
    fullscreen.hidden = true
  }
}
document.onfullscreenchange = () =>
  fullscreen.setAttribute(
    'aria-label',
    document.fullscreenElement ? 'Exit fullscreen' : 'Enter fullscreen',
  )
audio.volume = 0.68
sound.onclick = async () => {
  if (audio.paused) {
    if (playing) audio.currentTime = frame.t
    try {
      await audio.play()
    } catch {
      sound.hidden = true
    }
  } else audio.pause()
}
function updateSound() {
  sound.setAttribute('aria-pressed', !audio.paused)
  $('sound-state').textContent = audio.paused ? 'off' : 'on'
}
audio.onplay = audio.onpause = updateSound

function updateControls(t) {
  const current = chapter(t),
    final = t > 39.84
  if (lastScene !== current) {
    buttons.forEach((b, i) => b.setAttribute('aria-current', i === current))
    $('current').textContent = number(current + 1)
    track.setAttribute('aria-valuetext', scenes[current].name)
    lastScene = current
  }
  if (!scrubbing) track.value = t
  $('played').style.transform = 'scaleX(' + (0.2 + (0.8 * t) / duration) + ')'
  next.classList.toggle('rewind', final)
  const finale = !playing && !reduce.matches && t >= 24
  const signature = document.querySelector('.final-alt')
  if (t >= 37 && !signature.textContent) signature.textContent = 'MADE BY NOLSTAN LOGIC'
  if (t < 37 && signature.textContent) signature.textContent = ''
  const label = final
    ? 'Back to start'
    : t < 3
      ? 'Scroll to explore'
      : finale
        ? 'Play finale'
        : 'Continue'
  if (next.querySelector('span').textContent !== label) next.querySelector('span').textContent = label
  next.setAttribute('aria-label', final || finale ? label : 'Next shot')
  if (!playing) $('play-state').textContent = final ? 'Replay film' : 'Play film'
}

function animate(now) {
  requestAnimationFrame(animate)
  const dt = Math.min(0.5, (now - (lastTime ?? now)) / 1000)
  lastTime = now
  if (document.hidden || menu.open) return
  if (playing) {
    frame.t = Math.min(duration, frame.t + dt)
    setTime(frame.t)
    if (frame.t === duration) playback(false)
  } else if (travel) {
    travel.elapsed += dt
    const p = ease(0, travel.seconds, travel.elapsed)
    frame.t = mix(travel.from, travel.to, p)
    setTime(frame.t)
    if (p === 1) travel = null
  } else if (!scrubbing) {
    let goal = scrollTime()
    if (reduce.matches) goal = beats.reduce((a, b) => (Math.abs(b - goal) < Math.abs(a - goal) ? b : a))
    frame.t =
      Math.abs(goal - frame.t) < 0.005 || reduce.matches
        ? goal
        : mix(frame.t, goal, 1 - Math.exp(-dt * 10))
  }
  const idle = lastPaint?.t === frame.t
  if (idle && (reduce.matches || now - lastPaint.now < 32)) return
  frame.moving = !idle && lastPaint != null && !reduce.matches
  frame.delta = dt
  if (!reduce.matches) {
    frame.clock += (now - (lastPaint?.now ?? now)) / 1000
    for (const k of ['x', 'y']) frame[k] = mix(frame[k], pointer[k], 1 - Math.exp(-dt * 4.5))
  }
  if (!idle) {
    updateControls(frame.t)
    updateLens(frame.t)
  }
  lastPaint = { t: frame.t, now }
  layout(frame, render)
  if (render) {
    render(frame)
    if (!root.classList.contains('has-gl')) root.classList.add('has-gl')
  }
}
requestAnimationFrame(animate)
