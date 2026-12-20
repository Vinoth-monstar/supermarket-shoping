import { stores, type Market } from './catalog.ts'
import type { Bill } from './cart.ts'

export type PaymentMethod = 'UPI' | 'DuitNow QR' | 'Card'
export type Receipt = {
  market: Market
  id: string
  created: number
  method: PaymentMethod
  count: number
  savings: number
  total: number
  lines: { name: string, unit: string, quantity: number, price: number, regular: number }[]
}

// Keep the demo completely local. The receipt owns its price snapshot, so
// starting another basket or updating the catalogue cannot change a past bill.
export function demoReceipt(bill: Bill, method: PaymentMethod): Receipt {
  if (!bill.count || bill.total <= 0) throw new Error('The trolley is empty.')
  const { market } = bill
  const { byId, qrMethod } = stores[market]
  if (method !== 'Card' && method !== qrMethod) throw new Error('Payment method unavailable in this store.')
  return {
    market,
    id: 'DEMO-' + crypto.getRandomValues(new Uint32Array(1))[0].toString(16).padStart(8, '0').toUpperCase(),
    created: Date.now(), method, count: bill.count, total: bill.total, savings: bill.savings,
    lines: Object.entries(bill.basket).map(([id, quantity]) => {
      const { name, unit, price, original } = byId[id]
      return { name, unit, quantity, price, regular: original ?? price }
    }),
  }
}

// Preserve the original India key and receipts created before the store selector.
function storageKey(market: Market) {
  return 'supermarket:latest-demo-receipt:v1' + (market === 'in' ? '' : ':' + market)
}

export function rememberReceipt(receipt: Receipt) {
  try {
    sessionStorage.setItem(storageKey(receipt.market), JSON.stringify(receipt))
  } catch {
    // Storage can be blocked in an embedded preview. Keep the in-memory copy.
  }
}

export function readReceipt(market: Market = 'in'): Receipt | null {
  try {
    const value = JSON.parse(sessionStorage.getItem(storageKey(market)) ?? 'null') as Receipt | null
    if (value && value.market === undefined && market === 'in') value.market = 'in'
    if (!value || value.market !== market || !/^DEMO-[A-F0-9]{8}$/.test(value.id) || !Number.isSafeInteger(value.created) || !Number.isFinite(new Date(value.created).getTime()) ||
      (value.method !== stores[market].qrMethod && value.method !== 'Card') || !Array.isArray(value.lines) || !value.lines.length ||
      value.lines.length > 100 || !value.lines.every(line =>
        typeof line.name === 'string' && typeof line.unit === 'string' &&
        Number.isSafeInteger(line.quantity) && line.quantity >= 1 && line.quantity <= 99 &&
        Number.isSafeInteger(line.price) && line.price > 0 &&
        Number.isSafeInteger(line.regular) && line.regular >= line.price)) return null
    const sum = (field: 'price' | 'regular') => value.lines.reduce((n, line) => n + line.quantity * line[field], 0)
    if (value.lines.reduce((n, l) => n + l.quantity, 0) !== value.count ||
        sum('price') !== value.total || sum('regular') - value.total !== value.savings) return null
    return value
  } catch {
    return null
  }
}

export function receiptDate(receipt: Receipt) {
  const my = receipt.market === 'my'
  return new Intl.DateTimeFormat(my ? 'en-MY' : 'en-IN', {
    timeZone: my ? 'Asia/Kuala_Lumpur' : 'Asia/Kolkata', day: '2-digit', month: 'short', year: 'numeric',
    hour: 'numeric', minute: '2-digit', hour12: true,
  }).format(receipt.created) + (my ? ' MYT' : ' IST')
}

export function methodName(method: PaymentMethod) {
  return method === 'Card' ? 'Card •••• 4242' : method
}

// Draw a self-contained receipt so saving it also works without a print
// service or a network connection. The on-screen version remains HTML.
export function receiptImage(receipt: Receipt) {
  const { formatPrice, receiptTitle } = stores[receipt.market]
  const canvas = document.createElement('canvas')
  const width = canvas.width = 920
  const height = canvas.height = 840 + 102 * receipt.lines.length
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Unable to create receipt')
  const ink = '#123c2a', muted = '#54665b', cream = '#fffcf5'
  function text(value: string, y: number, size = 28, right = false, color = ink, bold = false, max = 800) {
    ctx!.textAlign = right ? 'right' : 'left'
    ctx!.font = (bold ? '700 ' : '500 ') + size + 'px "DM Sans", Arial, sans-serif'
    ctx!.fillStyle = color
    ctx!.fillText(value, right ? width - 54 : 54, y, max)
  }
  function rule(y: number) {
    ctx!.fillStyle = '#cdd4c9'
    for (let x = 54; x < width - 54; x += 18) ctx!.fillRect(x, y, 10, 2)
  }
  ctx.fillStyle = cream
  ctx.fillRect(0, 0, width, height)
  ctx.fillStyle = ink
  ctx.fillRect(0, 0, width, 133)
  text('SuperMarket', 86, 56, false, cream, true)
  text('DEMO RECEIPT', 79, 27, true, '#ffcf67', true)
  text(receipt.id, 197, 30, false, ink, true)
  text(receiptDate(receipt), 197, 26, true, muted)
  text(receiptTitle, 250, 28, false, muted)
  text(methodName(receipt.method), 250, 28, true)
  rule(289)
  text(receipt.count + (receipt.count === 1 ? ' item' : ' items'), 347, 30, false, ink, true)
  text('Amount', 347, 30, true, ink, true)
  let y = 416
  for (const line of receipt.lines) {
    text(line.name, y, 30, false, ink, true, 577)
    text(formatPrice(line.price * line.quantity), y, 30, true, ink, true, 228)
    text(line.unit + '  ·  ' + line.quantity + ' × ' + formatPrice(line.price), y + 40, 26, false, muted, false, 565)
    if (line.regular > line.price) text('Saved ' + formatPrice((line.regular - line.price) * line.quantity), y + 40, 24, true, '#187447', false, 230)
    y += 102
  }
  rule(y - 13)
  text('Before offers', y + 47)
  text(formatPrice(receipt.total + receipt.savings), y + 47, 28, true)
  text('You saved', y + 98, 28, false, '#187447')
  text(formatPrice(receipt.savings), y + 98, 28, true, '#187447')
  text('Demo total', y + 174, 44, false, ink, true)
  text(formatPrice(receipt.total), y + 174, 48, true, ink, true, 500)
  rule(y + 215)
  text('Payment successful · Preview only', y + 275, 29, false, ink, true)
  text('No money was charged. No order was placed.', y + 319, 26, false, muted)
  text('Store built with MonstarX', y + 379, 26, false, ink, true)
  text(receipt.market === 'my' ? 'monstarx.com' : 'monbill.biz  ·  monstarx.com', y + 379, 24, true, muted)
  return canvas
}

export async function downloadReceipt(receipt: Receipt) {
  const image = receiptImage(receipt)
  const data = await new Promise<Blob | null>(resolve => image.toBlob(resolve, 'image/png'))
  if (!data) throw new Error('Unable to save receipt')
  const url = URL.createObjectURL(data)
  const link = document.createElement('a')
  link.href = url
  link.download = 'SuperMarket-' + receipt.id + '.png'
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 30000)
}
