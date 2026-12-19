import assert from 'node:assert/strict'
import test from 'node:test'
import { Group, PerspectiveCamera, Raycaster, Vector2, Vector3 } from './three-r180/three.module.min.js'
import { flyToShelf, flyToSlot, returnFlight, shelfFlight } from './flight.js'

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

  test(device + ' returns preserve the projected lift-off position and each exact shelf point', () => {
    const camera = new PerspectiveCamera(device === 'phone' ? 83 : 62, width / height, .045, 42)
    const cartCamera = new PerspectiveCamera(56, width / height, .05, 5)
    camera.setViewOffset(width, height, 30, 16, width, height)
    cartCamera.setViewOffset(width, height, 30, 0, width, height)
    camera.position.set(.4, 1.45, 4.8)
    camera.rotation.set(-.12, .28, 0, 'YXZ')
    camera.updateMatrixWorld()
    const shelfPoints = [new Vector3(2.216, 2, 1.2), new Vector3(2.216, 2, 1.53)]
    const flights = shelfPoints.map((point, i) => {
      const trolley = new Group()
      trolley.scale.set(scale, scale, 1)
      trolley.position.y = -.302 * (1 - scale)
      const item = new Group()
      item.position.set(i ? .102 : -.108, -.312, -1.025)
      trolley.add(item)
      trolley.updateMatrixWorld(true)
      const pixel = item.getWorldPosition(new Vector3()).project(cartCamera)
      const edge = new Vector3(.055, .06, 0).applyMatrix4(item.matrixWorld).project(cartCamera)
      const flight = returnFlight(item, point, camera, cartCamera)
      trolley.remove(item)
      flyToShelf(flight, 0)
      item.updateMatrixWorld(true)
      const projected = item.position.clone().project(camera)
      const projectedEdge = new Vector3(.055, .06, 0).applyMatrix4(item.matrixWorld).project(camera)
      for (const axis of ['x', 'y']) {
        assert.ok(Math.abs(projected[axis] - pixel[axis]) < 1e-6)
        assert.ok(Math.abs(projectedEdge[axis] - edge[axis]) < 1e-6)
      }
      return flight
    })
    camera.rotation.y += Math.PI / 2
    camera.updateMatrixWorld()
    flights.forEach((flight, index) => {
      flyToShelf(flight, .35)
      assert.ok(flight.mesh.position.y > flight.start.y)
      flyToShelf(flight, 1)
      assert.ok(flight.mesh.position.distanceTo(shelfPoints[index]) < 1e-6)
    })
  })
}

test('a return to an aisle behind checkout passes beside the camera', () => {
  const camera = new PerspectiveCamera(56, 1.8, .045, 42)
  const item = new Group()
  item.position.set(-.1, -.31, -1)
  item.updateMatrixWorld(true)
  const shelf = new Vector3(2, .3, 9)
  const flight = returnFlight(item, shelf, camera, camera)
  for (let i = 0; i <= 100; i++) {
    flyToShelf(flight, i / 100)
    assert.ok(item.position.length() > .65)
  }
  assert.ok(item.position.distanceTo(shelf) < 1e-6)
})
