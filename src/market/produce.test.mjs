// Run with node --experimental-strip-types --test src/market/*.test.mjs
import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from './three-r180/three.module.min.js'
import { stores } from '../lib/catalog.ts'
import { producePacks } from './produce.js'
import { createTargets } from './targets.js'

function trays(store) {
  const material = new T.MeshBasicMaterial()
  const apple = new T.SphereGeometry()
  const packs = producePacks(T, {
    fruitShapes: { apple, round: new T.SphereGeometry() },
    sign: label => Object.assign(new T.MeshBasicMaterial(), { name: label }),
    paint: () => material, apple: material, orange: material, mango: material,
  }, store)
  return { packs, apple }
}

for (const store of Object.values(stores)) {
  test(store.name + ' apple packs show their declared count and move as independent trays', () => {
    const { packs, apple } = trays(store)
    const first = packs.pick('apples', .185)
    const second = packs.pick('apples', .185)
    const count = store.market === 'my' ? 6 : 4
    assert.equal(first.children.filter(part => part.geometry === apple).length, count)
    assert.ok(first.children.some(part => part.material.name === count + ' pcs'))
    assert.ok(first.children.every(part => part.parent === first))
    assert.notEqual(first.children[0], second.children[0])
    assert.equal(first.children[0].geometry, second.children[0].geometry)
  })

  test(store.name + ' tray lids are picked ahead of adjacent bays from the entrance', () => {
    const { packs } = trays(store)
    const targets = createTargets(T)
    const eye = new T.Vector3(-.28, 1.453, 5.25)
    const fruit = store.products.filter(item => item.category === 'Fruits')
    const lids = []
    for (const [i, item] of fruit.entries()) {
      const z = 5.12 - 1.3 * i
      targets.register(item.id, -2.115, 1.291, z, 1.3, 1.91, Math.PI / 2, .34 - Math.PI / 2)
      for (let row = 0; row < 4; row++) {
        for (let col = -1; col <= 1; col++) {
          const x = -1.47 - .416 * row, y = 1.04 + .148 * row, depth = z + col * .407
          packs.stock(() => {}, targets.register, item.id, x, y, depth, .393, -.89)
          lids.push([item.id, new T.Vector3(x + .051, y + .066, depth)])
        }
      }
    }
    assert.equal(lids.length, 120)
    for (const [id, point] of lids) {
      const ray = new T.Ray(eye, point.sub(eye).normalize())
      assert.equal(targets.hit(ray)?.id, id)
    }
  })
}
