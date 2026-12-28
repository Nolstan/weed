import { ease, windowed } from './time.js'

const $ = (selector) => document.querySelector(selector)
const { style } = document.documentElement
const film = $('#film'),
  cover = $('.cover'),
  title = $('h1')
const intro = $('.intro'),
  seal = $('.seal'),
  shadow = $('.shadow')
const plant = $('.plant'),
  culture = $('.culture'),
  ritual = $('.ritual')
const listener = $('.culture img'),
  disc = $('.culture .sun')
const photo = $('.inhale'),
  light = $('.inhale div')
const stage = $('.backdrop')
const fallback = ['.fan', '.cigar', '.fingers', '.cloud', '.credit'].map($)
const vinyl = $('.record'),
  take = $('.take')
const show = (node, v) => {
  node.style.visibility = v > 0.001 ? 'visible' : 'hidden'
  node.style.opacity = v
}

export function sizePoster(width, height) {
  // Use the real ink bounds so the display type keeps its margins on wide monitors.
  const measure = document.createElement('canvas').getContext('2d')
  const fontSize = parseFloat(getComputedStyle(title).fontSize)
  measure.font = fontSize + 'px Anton, Impact, sans-serif'
  const bounds = measure.measureText('CANNABIS')
  const narrow = width / height <= 0.9
  const cap = Math.min(width * (narrow ? 0.34 : 0.265), height * 0.396)
  style.setProperty('--cap', cap + 'px')
  style.setProperty('--sx', (width * (narrow ? 0.92 : 0.928)) / title.offsetWidth)
  style.setProperty('--sy', cap / (bounds.actualBoundingBoxAscent + bounds.actualBoundingBoxDescent))
}

function flatShots(t) {
  const [leaf, roll, hand, cloud, credit] = fallback
  const push = ease(29, 31, t)
  show(leaf, windowed(5.2, 6, 12.5, 13.4, t))
  leaf.style.transform = 'rotate(' + (t * 6 - 42) + 'deg)'
  show(vinyl, windowed(18, 19, 22.2, 22.8, t))
  vinyl.style.transform =
    'perspective(850px) rotateX(' +
    (12 + 60 * (1 - ease(18, 20, t))) +
    'deg) rotate(' +
    (t - 20) * 100 +
    'deg) scale(' +
    (0.85 + ease(20.8, 22.6, t) * 4.6) +
    ')'
  vinyl.style.left = 50 + 100 * (1 - ease(18, 20.3, t)) + '%'
  const inShot = t >= 22.1 && t < 31.04
  const usingVideo = take.readyState >= 1 && !take.error
  if (inShot && usingVideo && !take.seeking && Math.abs(t - 22.1 - take.currentTime) > 0.026)
    take.currentTime = t - 22.1
  show(take, inShot && usingVideo ? 1 : 0)
  show(roll, usingVideo ? 0 : windowed(22.6, 23.4, 30.7, 31.3, t))
  show(hand, usingVideo ? 0 : windowed(27.2, 28, 30.7, 31.3, t))
  roll.style.transform = 'rotate(' + (-30 + ease(25, 28, t) * 30) + 'deg) scale(' + (1 + push * 2) + ')'
  hand.style.left = 118 - 55 * ease(27, 29, t) + '%'
  hand.style.transform = 'scale(' + (1 + push * 2) + ')'
  hand.style.transformOrigin = '13% 50%'
  show(cloud, windowed(32.9, 34.8, 35.6, 38, t))
  cloud.style.transform = 'scale(' + (0.1 + ease(32.9, 36, t) * 1.8) + ')'
  show(credit, ease(35.5, 37.9, t))
}

export function layout({ t, x, y, clock, width, height, portrait }, gl) {
  const black = ease(4.5, 5.65, t) - ease(12.87, 13.33, t) + ease(20.3, 21.7, t)
  const shade =
    windowed(3.7, 4.5, 5.5, 6.4, t) +
    windowed(18, 19.2, 20.4, 21.4, t) +
    windowed(27, 28, 32.3, 34, t) * 0.8
  film.style.setProperty('--shade', shade)
  const green = windowed(4.4, 6.6, 11.9, 13.1, t)
  document.documentElement.classList.toggle('dark', black > 0.54 || shade > 0.48)
  stage.style.opacity = 1 - black
  film.style.backgroundColor =
    green > 0 ? 'rgb(' + [6 + green * 7, 7 + green * 17, 7 + green * 9].join(',') + ')' : '#060706'
  show(cover, 1 - ease(4.45, 5.6, t))
  show(seal, 1 - ease(2.1, 4, t))
  if (t < 5.7) {
    const pull = ease(0.3, 5.6, t)
    const scale = 1 + pull * 0.35 + ease(3.7, 5.6, t) * 0.85
    title.style.transform = 'translate(-50%,-50%) scale(var(--sx),var(--sy)) scale(' + scale + ')'
    title.style.translate = -x * 0.7 + 'vw ' + (-y * 0.55 - pull * 10) + 'vh'
    intro.style.translate = -ease(1.8, 4.8, t) * 30 + 'vw 0'
    shadow.style.opacity = 0.68 * (1 - ease(1, 3.7, t))
    shadow.style.scale = 1 + 0.05 * Math.sin(clock)
    seal.style.transform = 'rotate(' + (2 * Math.sin(clock * 0.7) + t * 21 + x * 6) + 'deg)'
    if (!gl)
      $('.first-frame').style.transform =
        'scale(' + (1 + pull * 1.25) + ') rotate(' + -pull * 32 + 'deg)'
  }
  show(plant, windowed(5.6, 7.3, 11.3, 12.9, t))
  if (t > 5.5 && t < 13) {
    const enter = 1 - ease(5.6, 7.6, t)
    $('.plant h2').style.translate = -enter * 35 + 'vw ' + (8.6 - t) * 1.5 + 'vh'
    $('.plant .sun').style.scale = 0.96 + (t - 8) * 0.045
  }
  show(culture, windowed(12.9, 13.65, 20, 21.1, t))
  if (t > 12.8 && t < 21.2) {
    const enter = 1 - ease(12.9, 15.7, t),
      exit = ease(17, 20.6, t)
    listener.style.transform =
      'translate(' +
      (enter * 22 + x * 1.6 - exit * 35) +
      '%, ' +
      (y + enter * 15) +
      '%) scale(' +
      (1 + 0.23 * enter + exit * 0.7) +
      ')'
    disc.style.scale = 1 + exit * 0.35
    $('.culture h2').style.translate = -(enter * 50 + exit * 75) + 'vw 0'
    $('.culture .caption').style.opacity = 1 - exit
  }
  show(ritual, windowed(22.7, 24, 26, 27.8, t))
  ritual.style.transform = 'scale(' + (1.3 - 0.05 * (t - 23)) + ')'
  show($('.exhale'), windowed(30.98, 31.04, 33.55, 34.9, t))
  if (t > 30.5 && t < 35) {
    const inhale = ease(30.9, 33.8, t)
    const zoom = 1.02 + 0.32 * inhale
    const imgWidth = Math.max(width, Math.min(width * 2.55, (height * 1930) / 815))
    const imgHeight = Math.max(height, (width * 815) / 1930)
    // The ember lies at 40.3% across and 70.6% down the original scope frame.
    light.style.left = width / 2 - 0.097 * imgWidth + 'px'
    light.style.top = height / 2 + 0.206 * Math.min(imgHeight, (width * 2.55 * 815) / 1930) + 'px'
    light.style.opacity = windowed(30.9, 32.45, 32.7, 33.65, t) * (0.86 + 0.14 * Math.sin(t * 27))
    photo.style.transform =
      'translate(' +
      (portrait ? 0.006 * imgWidth : 0) +
      'px,' +
      -inhale * imgHeight * 0.035 +
      'px) scale(' +
      zoom +
      ')'
  }
  if (!gl) flatShots(t)
}
