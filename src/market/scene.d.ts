export type Department = 'produce' | 'dairy' | 'bakery' | 'entrance'
export interface MarketView {
  go: (department: Department, product?: string) => void
  updateCart: (icons: number[]) => void
  pause: (value: boolean) => void
  dispose: () => void
}
export function startMarket(
  canvas: HTMLCanvasElement,
  onSelect: (product: string | null) => void,
  onActivity: () => void,
  onFailure: () => void,
): Promise<MarketView>
