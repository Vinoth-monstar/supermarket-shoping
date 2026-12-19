import assert from 'node:assert/strict'
import test from 'node:test'
import { Group, PerspectiveCamera, Raycaster, Vector2, Vector3 } from './three-r180/three.module.min.js'
import { flyToSlot, shelfFlight } from './flight.js'

for (const [device, width, height, scale] of [['desktop', 1512, 710, 1.11], ['phone', 390, 786, .43]]) {
  test(device + ' shelf flights start at the tap, clear the basket and land in the assigned slot', () => {
    const camera = new PerspectiveCamera(56, width / height, .05, 5)
    const group = new Group()
    group.scale.set(scale, scale, 1)
    group.position.y = -.302 * (1 - scale)
    group.rotation.y = .034
    const caster = new Raycaster()
    const end = new Vector3(-.108, -.312, -1.025)
    const position = new Vector3()
    for (const [x, y, depth] of [[-.91, -.62, 1.1], [.84, .68, 3], [.13, -.05, 12]]) {
      caster.setFromCamera(new Vector2(x, y), camera)
      const flight = shelfFlight(caster.ray, depth, group)
      flyToSlot(position, flight, end, 0)
      const projected = group.localToWorld(position.clone()).project(camera)
      assert.ok(Math.abs(projected.x - x) < 1e-6 && Math.abs(projected.y - y) < 1e-6)
      flyToSlot(position, flight, end, .5)
      assert.ok(position.y > -.232, 'the product arcs over the rim')
      assert.ok(position.z > flight.start.z && position.z < end.z)
      flyToSlot(position, flight, end, 1)
      assert.ok(position.distanceTo(end) < 1e-6)
    }
  })
}
