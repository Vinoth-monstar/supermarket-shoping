import assert from 'node:assert/strict'
import test from 'node:test'
import { stores, offer } from './catalog.ts'
import { billFor, changeQuantity, emptyCart } from './cart.ts'
import { demoReceipt, readReceipt, receiptDate, receiptImage, rememberReceipt } from './receipt.ts'

test('each shelf has a separate Malaysian listing, pack and price in sen', () => {
  const { products, formatPrice } = stores.my
  assert.equal(products.length, 80)
  assert.equal(new Set(products.map(p => p.source)).size, 80)
  assert.equal(products.filter(p => p.original).length, 38)
  for (const [tile, item] of products.entries()) {
    assert.equal(item.tile, tile)
    assert.equal(item.id, stores.in.products[tile].id)
    assert.notEqual(item.source, stores.in.products[tile].source)
    assert.equal(item.market, 'my')
    assert.ok(Number.isInteger(item.price) && item.price > 0)
    assert.match(formatPrice(item.price), /^RM\d+\.\d{2}$/)
    if (item.original) {
      assert.ok(item.original > item.price && Number.isInteger(item.original))
      assert.match(offer(item), /^(RM\d+\.\d{2}|\d+%) off$/)
    }
  }
  assert.equal(offer(stores.my.byId.oil), 'RM0.40 off')
  assert.equal(offer(stores.my.byId.maaza), '26% off')
})

const cart = changeQuantity(changeQuantity(emptyCart, 'goodlife', 2), 'maaza')
const my = billFor(cart.units, 'my')
const india = billFor(cart.units, 'in')

test('ringgit totals, discounts, local time and available payment methods follow the store', () => {
  assert.equal(my.total, 1923)
  assert.equal(my.savings, 377)
  assert.equal(stores.my.formatPrice(my.total), 'RM19.23')
  assert.throws(() => demoReceipt(my, 'UPI'), /unavailable/)
  assert.throws(() => demoReceipt(india, 'DuitNow QR'), /unavailable/)
  for (const method of ['Card', 'DuitNow QR']) {
    const receipt = demoReceipt(my, method)
    assert.equal(receipt.method, method)
    assert.equal(receipt.lines[0].name, 'Dutch Lady Pure Farm fresh milk')
    assert.equal(receipt.lines[1].name, '100PLUS Original')
    assert.match(receiptDate({ ...receipt, created: Date.UTC(2026, 11, 19, 16, 30) }), /20 Dec 2026.*12:30.*MYT/)
  }
})

test('stored receipts are isolated by country and legacy Indian receipts still work', t => {
  const entries = new Map()
  const original = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage')
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'sessionStorage', original)
    else delete globalThis.sessionStorage
  })
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: {
    getItem: key => entries.get(key), setItem: (key, value) => entries.set(key, value),
  } })
  const first = demoReceipt(india, 'UPI')
  const second = demoReceipt(my, 'DuitNow QR')
  rememberReceipt(first)
  assert.equal(readReceipt('my'), null)
  rememberReceipt(second)
  assert.deepEqual(readReceipt('my'), second)
  assert.deepEqual(readReceipt('in'), first)
  const [key] = entries.keys()
  entries.set(key, JSON.stringify({ ...first, market: undefined }))
  assert.deepEqual(readReceipt('in'), first)
  entries.set(key, JSON.stringify(second))
  assert.equal(readReceipt('in'), null)
})

test('downloaded Malaysia receipts use local branding and currency', t => {
  const text = []
  const original = Object.getOwnPropertyDescriptor(globalThis, 'document')
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'document', original)
    else delete globalThis.document
  })
  const canvas = { getContext: () => ({ fillRect() {}, fillText: v => text.push(v) }) }
  Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: () => canvas } })
  receiptImage(demoReceipt(my, 'DuitNow QR'))
  assert.ok(text.includes('RM19.23'))
  assert.ok(text.includes('DuitNow QR'))
  assert.ok(text.includes('Malaysia · Kaunter Ekspres 01'))
  assert.doesNotMatch(text.join(' '), /monbill|UPI|₹|IST/i)
})
