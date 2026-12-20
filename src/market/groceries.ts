import type { Market } from '../lib/catalog'

// The drawer and 3D packs share one pair of textures for the active store.
export async function groceryImages(market: Market) {
  const atlases = market === 'my'
    ? [import('./textures/malaysia0.txt?raw'), import('./textures/malaysia1.txt?raw')]
    : [import('./textures/groceries0.txt?raw'), import('./textures/groceries1.txt?raw')]
  return (await Promise.all(atlases)).map(atlas => atlas.default)
}
