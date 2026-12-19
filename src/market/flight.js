// The shelf and the trolley have different lenses. Use the same screen ray
// under the trolley lens so the very first frame stays under the shopper's tap.
export function shelfFlight(cartRay, shelfDepth, group) {
  const scale = group.scale.y
  // The trolley is scaled down on phones. Bring the loose grocery closer
  // so a narrow bottle is still legible while it crosses the aisle.
  const depth = Math.max(1.3, Math.min(3.4, shelfDepth) * Math.min(1, scale * 1.45))
  const start = cartRay.at(-depth / cartRay.direction.z, cartRay.origin.clone())
  // A low shelf needs more clearance over the rim than a high one.
  const lift = (.32 - .36 * start.y / depth) * Math.sqrt(depth) / scale
  return { start: group.worldToLocal(start), lift }
}

// Ease toward the basket in depth, with a parabolic lift and a vertical landing.
export function flyToSlot(position, flight, end, progress) {
  const ease = progress * (2 - progress)
  position.lerpVectors(flight.start, end, ease)
  position.y += flight.lift * 4 * progress * (1 - progress)
  return ease
}

// Match the two cameras at lift-off, then travel in store coordinates. This
// keeps the endpoint attached to the shelf even if the shopper turns around.
export function returnFlight(mesh, shelfPoint, camera, cartCamera) {
  mesh.matrixWorld.decompose(mesh.position, mesh.quaternion, mesh.scale)
  const depth = -mesh.position.z * camera.projectionMatrix.elements[5] / cartCamera.projectionMatrix.elements[5]
  const start = mesh.position.clone().project(cartCamera)
  start.z = -1
  start.applyMatrix4(camera.projectionMatrixInverse)
  start.multiplyScalar(-depth / start.z).applyMatrix4(camera.matrixWorld)
  const end = shelfPoint.clone()
  const distance = start.distanceTo(end)
  const local = end.clone().applyMatrix4(camera.matrixWorldInverse)
  const side = Math.sign(local.x) || 1
  const arc = start.clone().set(0, 0, 0)
  // Carry the pack around the side of the camera for shelves behind it.
  if (local.z > -.5) {
    const clearance = Math.min(1, local.z + .5)
    arc.set(side * (1.1 + distance * .08), 0, -.65 - distance * .1)
      .multiplyScalar(clearance).applyQuaternion(camera.quaternion)
  }
  const rise = Math.max(0, end.y - start.y)
  arc.y += Math.min(.58, .31 + distance * .06) - Math.min(.19, rise * .2)
  const rotation = mesh.quaternion.clone().premultiply(camera.quaternion)
  const upright = camera.quaternion.clone()
  const size = mesh.scale.clone()
  // The phone basket is narrower than the aisle models. Restore the pack's
  // store proportions as it recedes so labels remain readable in flight.
  const stockSize = size.clone().setScalar(1.32)
  const duration = Math.min(.94, .66 + distance * .035)
  return { mesh, start, end, arc, rotation, upright, size, stockSize, side, duration, elapsed: 0 }
}

export function flyToShelf(flight, progress) {
  const { mesh, start, end, arc, rotation, upright, size, stockSize, side } = flight
  const ease = progress ** 3 * (4 - 3 * progress)
  const lift = Math.sin(Math.PI * progress)
  mesh.position.lerpVectors(start, end, ease).addScaledVector(arc, lift)
  mesh.quaternion.slerpQuaternions(rotation, upright, ease)
  mesh.rotateZ(-side * .24 * lift)
  mesh.rotateY(side * .38 * lift)
  // Tuck the pack into the existing stock in the last few frames.
  const settle = Math.max(0, (progress - .86) / .14)
  mesh.scale.lerpVectors(size, stockSize, progress).multiplyScalar(1 - settle * settle)
}
