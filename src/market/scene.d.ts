import type { Receipt } from '../lib/receipt'
import type { Bill, Unit } from '../lib/cart'

export interface MarketView {
  go: (id: string) => void
  clearSelection: () => void
  updateCart: (units: Unit[], bill: Bill, receipt: Receipt | null) => void
  checkout: (onArrival: () => void) => void
  skipWalk: () => void
  resumeShopping: () => void
  pause: (value: boolean) => void
  dispose: () => void
}
export function startMarket(
  canvas: HTMLCanvasElement,
  tooltip: HTMLDivElement,
  onSelect: (product: string | null) => void,
  onActivity: () => void,
  onFailure: () => void,
  onRemove: (unit: Unit) => void,
): Promise<MarketView>
