// Positive Z leads back to the street. Keep the cross-aisle in front of
// the shelves clear so the path to the till never cuts through a cabinet.
export const shopfront = { x: 0, z: 19.5, yaw: 0, pitch: -.065 }
export const parkedHandle = { x: -.19, y: 1.046, z: 15.92 }
export const handleReach = .682
const gripZ = parkedHandle.z + handleReach
export const entrance = { x: -.23, z: 6.17, yaw: .10, pitch: -.046 }
export const counter = { x: 4.32, z: 10.95 }
export const tillView = { x: counter.x, z: counter.z - 2.47, yaw: Math.PI, pitch: -.044 }
export const doorstep = 13.45
export const outside = { x: 0, z: 17.28, yaw: Math.PI, pitch: -.032 }

export function ease(value, from = 0, to = 1) {
  const t = Math.max(0, Math.min(1, (value - from) / (to - from)))
  return t * t * (3 - 2 * t)
}
const mix = (a, b, f) => a + (b - a) * f
export function nearYaw(from, to) {
  return to + Math.round((from - to) / (2 * Math.PI)) * 2 * Math.PI
}

// The doors respond to the same approach sensor in both directions.
export function doorOpening(z) {
  return Math.min(ease(gripZ - z, 0, gripZ - doorstep - 1.55), ease(z, 9.19, 11.7))
}

export function gripProgress(z) {
  return 1 - ease(z, gripZ, parkedHandle.z + 2.15)
}

// Each movement is sampled from elapsed time, including a skipped walk.
export function walkPose(leg, t, start) {
  if (leg === 'enter') {
    const approach = ease(t, 0, .37)
    const walk = ease(t, .33, 1)
    return {
      x: entrance.x * ease(t, .64, 1),
      z: mix(shopfront.z, gripZ, approach) + (entrance.z - gripZ) * walk,
      pitch: mix(shopfront.pitch, entrance.pitch, walk) - .085 * Math.sin(approach * Math.PI),
      yaw: entrance.yaw * ease(t, .67, 1),
    }
  }
  if (leg === 'exit') {
    const turn = ease(t, 0, .26) - ease(t, .31, .60)
    return {
      x: mix(tillView.x, outside.x, ease(t, .07, .55)),
      z: tillView.z + .72 * ease(t, .11, .41) + (outside.z - tillView.z - .72) * ease(t, .39, 1),
      yaw: nearYaw(start.yaw, Math.PI) - 1.23 * turn,
      pitch: mix(tillView.pitch, outside.pitch, ease(t)),
    }
  }
  const down = ease(t, .09, .71)
  const across = ease(t, .62, 1)
  const turn = ease(t, 0, .25)
  return {
    x: mix(mix(start.x, .4, down), tillView.x, across),
    z: mix(mix(start.z, 7.94, down), tillView.z, across),
    yaw: mix(start.yaw, nearYaw(start.yaw, Math.PI), turn) + 1.06 * (ease(t, .5, .71) - ease(t, .77, 1)),
    pitch: mix(start.pitch, tillView.pitch, turn),
  }
}
