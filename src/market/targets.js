import { produceShift, caseShift } from './drive.js'

// Shelf surfaces are registered alongside their visible geometry. A ray hits
// the closest rectangle, including tilted fruit trays and freestanding offers.
export function createTargets(T) {
  const surfaces = []
  const point = new T.Vector3()
  function register(id, x, y, z, width, height, yaw = 0, tilt = 0) {
    const center = new T.Vector3(x, y, z)
    const rotation = new T.Euler(tilt, yaw, 0, 'YXZ')
    const u = new T.Vector3(1, 0, 0).applyEuler(rotation)
    const v = new T.Vector3(0, 1, 0).applyEuler(rotation)
    const normal = new T.Vector3(0, 0, 1).applyEuler(rotation)
    const plane = new T.Plane().setFromNormalAndCoplanarPoint(normal, center)
    surfaces.push({ id, center, plane, u, v, width, height })
  }

  function hit(ray) {
    let distance = Infinity
    let result = null
    for (const surface of surfaces) {
      const t = ray.distanceToPlane(surface.plane)
      if (t == null || t >= distance) continue
      ray.at(t, point).sub(surface.center)
      if (Math.abs(point.dot(surface.u)) > surface.width / 2 ||
          Math.abs(point.dot(surface.v)) > surface.height / 2) continue
      distance = t
      result = surface
    }
    return result
  }
  return { register, hit, find: id => surfaces.find(s => s.id === id) }
}

export function viewpoint(surface) {
  const { x, y, z } = surface.center
  const bakery = z < -8.3 && x > -3.9 + produceShift
  const wall = x < -3.9 + produceShift
  const px = bakery ? Math.max(-.65, Math.min(1.28, x)) : x > 0 ? caseShift - .18 : produceShift + (wall ? -.35 : .4)
  const pz = bakery ? -5.98 : Math.max(-6.69, Math.min(5.65, z + (wall ? -.63 : x < 0 ? .65 : 0)))
  const island = x < 0 && !wall && !bakery
  const aim = bakery && y < 1 ? 1.23 : y
  const yaw = Math.atan2(px - x, pz - z)
  const pitch = Math.atan2(aim - 1.453, Math.hypot(x - px, z - pz)) - (island ? .228 : .12)
  return { x: px, z: pz, yaw, pitch }
}
