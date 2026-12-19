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
