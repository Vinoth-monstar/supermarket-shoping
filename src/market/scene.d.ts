import type { PaymentMethod, Receipt } from '../lib/receipt'
import type { Store } from '../lib/catalog'
import type { Bill, Unit } from '../lib/cart'
import type { StoreAudio } from './audio'

export interface MarketView {
  go: (id: string) => void
  clearSelection: () => void
  updateCart: (units: Unit[], bill: Bill, receipt: Receipt | null, method: PaymentMethod | null, added?: Unit) => void
  checkout: (onArrival: () => void) => void
  skipWalk: () => void
  resumeShopping: () => void
  pause: (value: boolean) => void
  dispose: () => void
}
export function startMarket(
  canvas: HTMLCanvasElement,
  handle: HTMLButtonElement,
  tooltip: HTMLDivElement,
  onShelfTap: (product: string) => Unit | null,
  onActivity: () => void,
  onFailure: () => void,
  onRemove: (unit: Unit) => boolean,
  store: Store,
  atlases: string[],
  audio: StoreAudio,
): Promise<MarketView>
