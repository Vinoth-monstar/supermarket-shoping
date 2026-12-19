// Run with node --experimental-strip-types --test src/lib/*.test.mjs
import assert from 'node:assert/strict'
import test from 'node:test'
import { billFor, changeQuantity, emptyCart } from './cart.ts'
import { demoReceipt, methodName, readReceipt, receiptImage, rememberReceipt } from './receipt.ts'

function sampleBill() {
  const cart = changeQuantity(changeQuantity(emptyCart, 'apples', 2), 'milk')
  return billFor(cart.units)
}

test('UPI and card capture independent, itemized price snapshots in paise', () => {
  const bill = sampleBill()
  const upi = demoReceipt(bill, 'UPI')
  const card = demoReceipt(bill, 'Card')
  bill.basket.apples = 0
  bill.total = 0
  assert.match(upi.id, /^DEMO-[A-F0-9]{8}$/)
  assert.notEqual(upi.id, card.id)
  assert.equal(methodName(upi.method), 'UPI')
  assert.equal(methodName(card.method), 'Card •••• 4242')
  for (const receipt of [upi, card]) {
    assert.equal(receipt.count, 3)
    assert.equal(receipt.total, 33000)
    assert.equal(receipt.savings, 8750)
    assert.deepEqual(receipt.lines.map(l => [l.name, l.quantity, l.price, l.regular]), [
      ['Shimla apples', 2, 12500, 16875],
      ['Amul Taaza toned milk', 1, 8000, 8000],
    ])
  }
})

test('an empty trolley cannot be paid', () => {
  assert.throws(() => demoReceipt(billFor([]), 'UPI'), /empty/)
})

test('downloaded receipts credit both products and preserve the demo amount and disclaimer', t => {
  const text = []
  const canvas = { getContext: () => ({
    fillRect() {},
    fillText(value, x, y) {
      assert.ok(x > 0 && x < canvas.width && y > 0 && y < canvas.height)
      text.push(value)
    },
  }) }
  const original = Object.getOwnPropertyDescriptor(globalThis, 'document')
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'document', original)
    else delete globalThis.document
  })
  Object.defineProperty(globalThis, 'document', { configurable: true, value: { createElement: () => canvas } })
  for (const method of ['UPI', 'Card']) {
    text.length = 0
    receiptImage(demoReceipt(sampleBill(), method))
    assert.ok(text.includes('MonBill POS demo · Counter 01'))
    assert.ok(text.includes('Store built with MonstarX'))
    assert.ok(text.includes(methodName(method)))
    assert.equal(text[text.indexOf('Demo total') + 1], '₹330')
    assert.ok(text.includes('No money was charged. No order was placed.'))
  }
})

test('only the last demo receipt is restored and invalid totals are rejected', t => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage')
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'sessionStorage', original)
    else delete globalThis.sessionStorage
  })
  const entries = new Map()
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: {
    setItem: (key, value) => entries.set(key, value),
    getItem: key => entries.get(key) ?? null,
  } })
  assert.equal(readReceipt(), null)
  for (const method of ['UPI', 'Card']) {
    const receipt = demoReceipt(sampleBill(), method)
    rememberReceipt(receipt)
    assert.deepEqual(readReceipt(), receipt)
  }
  assert.equal(entries.size, 1)
  const receipt = readReceipt()
  const key = entries.keys().next().value
  for (const invalid of [{ total: 1 }, { count: 2 }, { savings: 0 }, { lines: [] }, { method: 'Unknown' }, { created: null }]) {
    entries.set(key, JSON.stringify({ ...receipt, ...invalid }))
    assert.equal(readReceipt(), null)
  }
  entries.set(key, '{')
  assert.equal(readReceipt(), null)
  Object.defineProperty(globalThis, 'sessionStorage', { get() { throw new Error('Storage blocked') } })
  assert.doesNotThrow(() => rememberReceipt(receipt))
  assert.equal(readReceipt(), null)
})
