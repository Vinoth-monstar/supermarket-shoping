import { steering } from './drive.js'

// Keep pointer capture on the handle, even if the finger slides over a shelf
// or a checkout button. An interrupted press must never leave the cart rolling.
export function bindHandle(button, canvas, begin, invalidate, options) {
  let pointerId = null
  let key = null
  let origin = 0
  let steer = 0
  const active = () => pointerId !== null || key !== null

  function release() {
    const id = pointerId
    pointerId = key = null
    steer = 0
    if (id !== null && button.hasPointerCapture(id)) button.releasePointerCapture(id)
    button.setAttribute('aria-pressed', 'false')
    delete button.dataset.turn
    delete button.dataset.blocked
    invalidate()
  }
  function press(e) {
    if (active() || !begin()) return false
    e.preventDefault()
    button.setAttribute('aria-pressed', 'true')
    invalidate()
    return true
  }
  button.addEventListener('pointerdown', e => {
    if (e.button !== 0 || !e.isPrimary || !press(e)) return
    pointerId = e.pointerId
    origin = e.clientX
    button.setPointerCapture(pointerId)
  }, options)
  button.addEventListener('pointermove', e => {
    if (pointerId !== e.pointerId) return
    steer = steering(e.clientX - origin, canvas.clientWidth)
    button.dataset.turn = steer > 0 ? 'left' : steer < 0 ? 'right' : 'straight'
    invalidate()
  }, options)
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    button.addEventListener(name, e => {
      if (pointerId === e.pointerId) release()
    }, options)
  }
  button.addEventListener('contextmenu', e => e.preventDefault(), options)
  button.addEventListener('keydown', e => {
    if (e.code !== 'Space' && e.code !== 'Enter') return
    if (!e.repeat && press(e)) key = e.code
    e.preventDefault()
  }, options)
  button.addEventListener('keyup', e => { if (key === e.code) release() }, options)
  button.addEventListener('blur', () => { if (key) release() }, options)
  return {
    active, release,
    get steer() { return steer },
    blocked(value) {
      if (active() && button.hasAttribute('data-blocked') !== value) button.toggleAttribute('data-blocked', value)
    },
  }
}
