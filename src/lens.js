// An inspection lens for the opening specimen. The source is sampled at
// native resolution, so magnification reveals the trichomes rather than pixels.
export function inspectionLens() {
  const button = document.getElementById('inspect')
  const lens = button.firstElementChild
  let enabled = false
  const reset = () => {
    enabled = false
    button.setAttribute('aria-pressed', false)
  }
  function locate(clientX, clientY) {
    const rect = button.getBoundingClientRect()
    const x = Math.max(0, Math.min(rect.width, clientX - rect.left))
    const y = Math.max(0, Math.min(rect.height, clientY - rect.top))
    lens.style.left = x + 'px'
    lens.style.top = y + 'px'
    const zoom = Math.max(2.3, Math.min(3.7, 1100 / rect.height))
    lens.style.backgroundSize = rect.width * zoom + 'px auto'
    lens.style.backgroundPosition =
      'calc(50% + ' +
      (rect.width / 2 - x) * zoom +
      'px) calc(50% + ' +
      (rect.height / 2 - y) * zoom +
      'px)'
  }
  button.onclick = (e) => {
    if (enabled) return reset()
    enabled = true
    button.setAttribute('aria-pressed', true)
    const box = button.getBoundingClientRect()
    locate(
      e.detail ? e.clientX : box.left + box.width * 0.5,
      e.detail ? e.clientY : box.top + box.height * 0.5,
    )
  }
  button.onpointermove = (e) => {
    if (enabled) locate(e.clientX, e.clientY)
  }
  button.onpointerleave = (e) => {
    if (e.pointerType === 'mouse') reset()
  }
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') reset()
  })
  window.addEventListener('resize', reset)
  return (t) => {
    const disabled = t > 0.42
    if (button.hidden !== disabled) button.hidden = disabled
    if (enabled && disabled) reset()
  }
}
