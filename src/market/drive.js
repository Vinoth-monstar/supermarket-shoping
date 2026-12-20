// The limits include clearance for the basket at the fruit island, the
// refrigerated cases and both ends of the walkable aisle. Distances in metres.
export const produceShift = -.96
export const caseShift = 1.16
export const aisle = { left: -.71 + produceShift, right: 1.48 + caseShift, front: -6.79, back: 6.38 }
export const wheelRadius = .052
const clamp = (n, min, max) => Math.max(min, Math.min(max, n))
const approach = (now, goal, amount) => now + clamp(goal - now, -amount, amount)

export function steering(offset, width) {
  if (Math.abs(offset) <= 7) return 0
  const range = clamp(width * .22, 62, 156)
  const amount = clamp((Math.abs(offset) - 7) / (range - 7), 0, 1)
  // Positive yaw is left in the store. Leave a dead zone for thumb jitter.
  return -Math.sign(offset) * amount * (.45 + .55 * amount)
}

export function createDrive() {
  let forward = 0
  let lateral = 0
  let turning = 0
  let straighten = false
  function stop() {
    forward = lateral = turning = 0
    straighten = false
  }
  function start(yaw) {
    // The entrance is angled towards the fruit. Ease onto the aisle axis
    // during a straight push, but never fight an intentional turn.
    straighten = Math.abs(Math.sin(yaw)) < .15
  }
  function advance(pose, dt, input, reduced) {
    const { drive, strafe, steer } = input
    if (steer || !drive) straighten = false
    turning = reduced ? steer : approach(turning, steer, dt * (steer ? 6 : 10))
    pose.yaw += turning * 1.65 * dt
    if (straighten) {
      const axis = Math.round(pose.yaw / Math.PI) * Math.PI
      pose.yaw += (axis - pose.yaw) * (1 - Math.exp(-4 * dt))
      if (Math.abs(axis - pose.yaw) < .001) {
        pose.yaw = axis
        straighten = false
      }
    }
    const speed = drive * (drive < 0 ? 1.14 : 1.86) * (1 - .38 * Math.abs(turning))
    forward = reduced ? speed : approach(forward, speed, dt * (drive && Math.abs(speed) > Math.abs(forward) ? 3.65 : 7.4))
    lateral = reduced ? strafe : approach(lateral, strafe * 1.35, dt * (strafe ? 4.5 : 7.4))
    const sin = Math.sin(pose.yaw), cos = Math.cos(pose.yaw)
    const vx = lateral * cos - forward * sin
    const vz = -lateral * sin - forward * cos
    const distance = Math.hypot(vx, vz)
    // Brake before a head-on obstacle. A glancing approach can continue
    // parallel to the shelf. Steering remains available at a complete stop.
    const roomX = vx < 0 ? pose.x - aisle.left : aisle.right - pose.x
    const roomZ = vz < 0 ? pose.z - aisle.front : aisle.back - pose.z
    const limit = Math.min(
      Math.abs(vx) > .45 * distance ? roomX / Math.abs(vx) : Infinity,
      Math.abs(vz) > .45 * distance ? roomZ / Math.abs(vz) : Infinity,
    )
    const brake = Math.min(1, Math.sqrt(10 * Math.max(0, limit) / (distance || 1)))
    pose.x = clamp(pose.x + vx * dt * brake, aisle.left, aisle.right)
    pose.z = clamp(pose.z + vz * dt * brake, aisle.front, aisle.back)
    forward *= brake
    lateral *= brake
    return brake === 0 && !!drive
  }
  return { start, advance, stop, get moving() { return !!(forward || lateral || turning) } }
}

// Base stride, wheel travel and load response on actual displacement, so a
// stationary trolley stays still even when held against an aisle boundary.
export function createRide() {
  const ride = { bob: 0, sway: 0, lean: 0, pitch: 0, roll: 0, wheels: 0, caster: 0, settling: false }
  let stride = 0
  let speed = 0
  function step(dt, distance, signedTravel, turn, reduced) {
    const velocity = clamp(signedTravel / dt, -2.4, 2.4)
    const pace = Math.min(1, distance / dt / 1.8)
    const yawRate = clamp(turn / dt, -1.8, 1.8)
    stride = (stride + distance * 4.45) % (Math.PI * 2)
    ride.wheels = (ride.wheels - signedTravel / wheelRadius) % (Math.PI * 2)
    function ease(value, target, rate) {
      if (reduced) return 0
      const next = target + (value - target) * Math.exp(-rate * dt)
      return Math.abs(next) < .00005 && !target ? 0 : next
    }
    ride.bob = ease(ride.bob, .009 * pace * Math.sin(stride * 2), 22)
    ride.sway = ease(ride.sway, .009 * pace * Math.sin(stride), 15)
    ride.lean = ease(ride.lean, yawRate * .045, 9)
    ride.roll = ease(ride.roll, yawRate * .008 * pace, 8)
    ride.caster = ease(ride.caster, yawRate * .36, 12)
    // Groceries lag behind acceleration, then tip forward slightly on braking.
    const acceleration = clamp((velocity - speed) / dt, -8, 8)
    ride.pitch = ease(ride.pitch, acceleration * .009, 12)
    speed = velocity
    ride.settling = !!(ride.bob || ride.sway || ride.lean || ride.roll || ride.pitch || ride.caster || speed)
  }
  return { ride, step }
}
