import { stores, type Market } from './catalog.ts'

export type Unit = { id: string, key: number }
export type Cart = { units: Unit[], nextKey: number }
export const emptyCart: Cart = { units: [], nextKey: 0 }

// A tap identifies a physical unit, even when there are several of one SKU.
export function removeUnit(cart: Cart, key: number): Cart {
  const units = cart.units.filter(unit => unit.key !== key)
  return units.length === cart.units.length ? cart : { ...cart, units }
}

// Keep each physical addition in order, even when it is another unit of an
// earlier product. Decreasing a quantity takes the most recent one out first.
export function changeQuantity(cart: Cart, id: string, quantity?: number): Cart {
  const current = cart.units.reduce((n, unit) => n + Number(unit.id === id), 0)
  const target = Math.max(0, Math.min(99, quantity === undefined ? current + 1 : Math.trunc(quantity)))
  if (!Number.isFinite(target) || target === current) return cart
  if (target < current) {
    let keep = target
    return { ...cart, units: cart.units.filter(unit => unit.id !== id || keep-- > 0) }
  }
  const units = cart.units.slice()
  let nextKey = cart.nextKey
  for (let i = current; i < target; i++) units.push({ id, key: nextKey++ })
  return { units, nextKey }
}

// The header, bill, and register all use this one calculation in integer paise or sen.
export function billFor(units: Unit[], market: Market = 'in') {
  const { byId } = stores[market]
  const basket: Record<string, number> = {}
  let total = 0
  let savings = 0
  for (const { id } of units) {
    const product = byId[id]
    basket[id] = (basket[id] ?? 0) + 1
    total += product.price
    savings += (product.original ?? product.price) - product.price
  }
  return { market, basket, count: units.length, total, savings }
}

export type Bill = ReturnType<typeof billFor>
