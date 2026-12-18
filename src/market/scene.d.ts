export interface MarketView {
  go: (id: string) => void
  clearSelection: () => void
  updateCart: (ids: string[]) => void
  pause: (value: boolean) => void
  dispose: () => void
}
export function startMarket(
  canvas: HTMLCanvasElement,
  tooltip: HTMLDivElement,
  onSelect: (product: string | null) => void,
  onActivity: () => void,
  onFailure: () => void,
): Promise<MarketView>
