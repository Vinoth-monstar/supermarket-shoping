// Run with node --experimental-strip-types --test src/lib/cart.test.mjs
import assert from 'node:assert/strict'
import test from 'node:test'
import { billFor, changeQuantity, emptyCart } from './cart.ts'
import { products } from './catalog.ts'

test('units keep stable keys across interleaved additions and removals', () => {
  let cart = changeQuantity(emptyCart, 'apples')
  cart = changeQuantity(cart, 'milk')
  cart = changeQuantity(cart, 'apples')
  assert.deepEqual(cart.units.map(u => u.id), ['apples', 'milk', 'apples'])
  const firstTwo = cart.units.slice(0, 2)
  cart = changeQuantity(cart, 'apples', 1)
  assert.deepEqual(cart.units, firstTwo)
  cart = changeQuantity(cart, 'apples')
  assert.equal(cart.units.at(-1).key, 3)
  assert.deepEqual(emptyCart.units, [])
})

test('the register and bill retain paise through quantity changes and emptying', () => {
  let cart = emptyCart
  for (const id of ['apples', 'maaza', 'dahi', 'tata-tea', 'sprite']) cart = changeQuantity(cart, id)
  assert.equal(billFor(cart.units).total, 76571)
  assert.equal(billFor(cart.units).savings, 16004)
  cart = changeQuantity(cart, 'maaza', 2)
  cart = changeQuantity(cart, 'tata-tea', 0)
  assert.deepEqual(billFor(cart.units), {
    basket: { apples: 1, maaza: 2, dahi: 1, sprite: 1 }, count: 5, total: 41442, savings: 6333,
  })
  for (const id of Object.keys(billFor(cart.units).basket)) cart = changeQuantity(cart, id, 0)
  assert.deepEqual(billFor(cart.units), { basket: {}, count: 0, total: 0, savings: 0 })
})

test('packed items count toward the full bill and quantities stay within bounds', () => {
  let cart = emptyCart
  for (const item of products) cart = changeQuantity(cart, item.id, 100)
  const bill = billFor(cart.units)
  assert.equal(bill.count, 99 * products.length)
  assert.equal(bill.total, 99 * products.reduce((sum, item) => sum + item.price, 0))
  assert.equal(bill.total + bill.savings, 99 * products.reduce((sum, item) => sum + (item.original ?? item.price), 0))
  assert.equal(changeQuantity(cart, 'milk'), cart)
  assert.equal(billFor(changeQuantity(cart, 'milk', -1).units).count, bill.count - 99)
})
