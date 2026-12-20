import assert from 'node:assert/strict'
import test from 'node:test'
import { aisle, createDrive, createRide, steering, wheelRadius } from './drive.js'
import { bindHandle } from './handle.js'

const push = { drive: 1, steer: 0, strafe: 0 }
const idle = { ...push, drive: 0 }

function simulate(pose, fps = 60) {
  const driver = createDrive()
  driver.start(pose.yaw)
  function run(seconds, input, reduced = false) {
    let blocked
    for (let i = 0; i < Math.round(fps * seconds); i++) {
      blocked = driver.advance(pose, 1 / fps, input, reduced)
      assert.ok(pose.x >= aisle.left && pose.x <= aisle.right)
      assert.ok(pose.z >= aisle.front && pose.z <= aisle.back)
    }
    return blocked
  }
  return { driver, run }
}

test('push builds to walking speed and coasts briefly on release at different frame rates', () => {
  for (const fps of [20, 60, 120]) {
    const pose = { x: 0, z: 0, yaw: 0 }
    const { driver, run } = simulate(pose, fps)
    run(.5, push)
    const first = -pose.z
    run(.5, push)
    assert.ok(first > .4 && first < .55)
    assert.ok(-pose.z - first > .9 && -pose.z - first < .95)
    const release = pose.z
    run(.3, idle)
    assert.ok(release - pose.z > .16 && release - pose.z < .25)
    assert.equal(driver.moving, false)
    const rest = pose.z
    run(2, idle)
    assert.equal(pose.z, rest)
  }
})

test('a straight push starts down the aisle, stops at the bakery and can turn away', () => {
  const pose = { x: -.28, z: 5.25, yaw: .13 }
  const { driver, run } = simulate(pose)
  assert.equal(run(10, push), true)
  assert.ok(Math.abs(pose.x + .28) < .1)
  assert.equal(pose.z, aisle.front)
  assert.equal(driver.moving, false)
  run(1.9, { ...push, steer: -1 })
  run(1, push)
  assert.ok(pose.z > aisle.front + 1)
  assert.equal(run(12, push), true)
  assert.equal(pose.z, aisle.back)
})

test('steering ignores thumb jitter, scales with screen width and stops at either shelf', () => {
  for (const sign of [-1, 1]) {
    assert.equal(steering(sign * 7, 390), 0)
    assert.ok(Math.abs(steering(sign * 50, 390)) > Math.abs(steering(sign * 50, 1280)))
    const steer = steering(sign * 200, 1280)
    assert.equal(steer, -sign)
    const pose = { x: 0, z: 0, yaw: 0 }
    const { run } = simulate(pose)
    run(.95, { ...push, steer })
    assert.equal(run(3, push), true)
    assert.equal(pose.x, sign === -1 ? aisle.left : aisle.right)
    run(.5, { ...push, drive: -1 })
    assert.ok(pose.x > aisle.left && pose.x < aisle.right)
  }
})

test('interruptions cancel motion and reduced motion stops without coasting', () => {
  const pose = { x: 0, z: 0, yaw: 0 }
  const { driver, run } = simulate(pose)
  run(.6, { ...push, steer: .4 })
  driver.stop()
  const stopped = { ...pose }
  run(.5, idle)
  assert.deepEqual(pose, stopped)
  run(.4, push, true)
  const released = { ...pose }
  run(.4, idle, true)
  assert.deepEqual(pose, released)
})

test('the wheels track displacement and the load settles after braking', () => {
  const { step, ride } = createRide()
  const dt = 1 / 60
  step(dt, wheelRadius / 2, wheelRadius / 2, .02, false)
  assert.equal(ride.wheels, -.5)
  assert.ok(ride.pitch > 0 && ride.lean > 0 && ride.caster > 0)
  step(dt, 0, 0, 0, false)
  assert.ok(ride.pitch < 0)
  for (let i = 0; i < 100; i++) step(dt, 0, 0, 0, false)
  assert.equal(ride.wheels, -.5)
  assert.equal(ride.settling, false)
  step(dt, wheelRadius / 2, -wheelRadius / 2, -.02, true)
  assert.equal(ride.wheels, 0)
  for (const effect of ['sway', 'bob', 'lean', 'pitch', 'roll']) assert.equal(ride[effect], 0)
})

class Handle extends EventTarget {
  dataset = {}
  setAttribute(name, value) { this[name] = value }
  hasAttribute(name) { return name === 'data-blocked' && this.dataset.blocked !== undefined }
  toggleAttribute(name, value) {
    assert.equal(name, 'data-blocked')
    if (value) this.dataset.blocked = ''
    else delete this.dataset.blocked
  }
  setPointerCapture(id) { this.captured = id }
  hasPointerCapture(id) { return this.captured === id }
  releasePointerCapture(id) { assert.equal(id, this.captured); this.captured = undefined }
  send(type, props = {}) {
    const event = new Event(type, { cancelable: true })
    this.dispatchEvent(Object.assign(event, { pointerId: 1, button: 0, isPrimary: true, clientX: 180 }, props))
  }
}

test('only the captured pointer steers, and all release paths reset the grip', () => {
  const button = new Handle()
  const grip = bindHandle(button, { clientWidth: 390 }, () => true, () => {})
  button.send('pointerdown', { isPrimary: false })
  assert.equal(grip.active(), false)
  for (const end of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    button.send('pointerdown')
    button.send('pointermove', { clientX: 60 })
    button.send('pointerup', { pointerId: 2 })
    assert.equal(button['aria-pressed'], 'true')
    assert.equal(grip.steer, 1)
    button.send('pointermove', { clientX: 310 })
    assert.equal(grip.steer, -1)
    grip.blocked(true)
    assert.equal(button.hasAttribute('data-blocked'), true)
    button.send(end)
    assert.equal(grip.active(), false)
    assert.equal(button['aria-pressed'], 'false')
    assert.equal(grip.steer, 0)
    assert.equal(button.captured, undefined)
    assert.deepEqual(button.dataset, {})
  }
})

test('a focused handle responds to Space or Enter and releases on focus loss', () => {
  const button = new Handle()
  const grip = bindHandle(button, { clientWidth: 390 }, () => true, () => {})
  for (const code of ['Space', 'Enter']) {
    button.send('keydown', { code })
    assert.equal(grip.active(), true)
    button.send('keyup', { code })
    assert.equal(grip.active(), false)
    button.send('keydown', { code })
    button.send('blur')
    assert.equal(grip.active(), false)
  }
})
