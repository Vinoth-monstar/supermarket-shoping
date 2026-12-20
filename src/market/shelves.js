import { offer } from '../lib/catalog'

// Physical shelf order, top to bottom, left to right from the aisle.
// Each row spans the entire bay, with either one or two products.
export const cases = [
  ['Milk', [['milk', 'goodlife'], ['gold', 'lactose-free'], ['full-cream', 'arokya'], ['nandini', 'cow-milk']]],
  ['Dairy', [['dahi'], ['paneer'], ['butter'], ['cheese']]],
  ['Cold drinks', [['maaza', 'frooti'], ['appy', 'sprite'], ['thums-up', 'coke'], ['coconut-water', 'bisleri']]],
  ['Tea & coffee', [['tata-tea'], ['bru'], ['nescafe'], ['roses']]],
  ['Staples', [['atta', 'rice'], ['toor', 'moong'], ['salt', 'sugar'], ['oil', 'ghee']]],
  ['Spices', [['haldi'], ['chilli'], ['garam-masala'], ['dhania']]],
  ['Snacks', [['lays', 'kurkure'], ['bingo', 'cream-onion'], ['kitkat', 'dairy-milk'], ['marie', 'parle']]],
  ['Pantry', [['maggi', 'jam'], ['oats', 'muesli'], ['hide-seek', 'bourbon'], ['monaco', 'chocolate']]],
]
export const crates = ['apples', 'ambri', 'mosambi', 'oranges', 'bananas', 'guava', 'pomegranate', 'papaya', 'grapes', 'kiwi']
export const greens = ['onion', 'tomato', 'potato', 'capsicum', 'palak', 'cucumber', 'bhindi', 'carrot', 'garlic', 'cauliflower']
export const rails = [2.396, 1.838, 1.36, .878, .34]

// Key only the white background connected to the edge of a pack shot.
// Whites inside a milk carton or a brand mark stay opaque.
export function packTexture(image, tile, store) {
  const india = store.market === 'in'
  const canvas = document.createElement('canvas')
  const size = canvas.width = canvas.height = 192
  const ctx = canvas.getContext('2d')
  const index = tile % 40
  ctx.drawImage(image, index % 8 * size, Math.floor(index / 8) * size, size, size, 0, 0, size, size)
  const pixels = ctx.getImageData(0, 0, size, size)
  const data = pixels.data
  const queue = []
  function visit(i) {
    const p = i * 4
    if (data[p + 3] && Math.min(data[p], data[p + 1], data[p + 2]) > 232) {
      data[p + 3] = 0
      queue.push(i)
    }
  }
  // Some catalogue images include a separate unit callout or a coloured backdrop.
  const bounds = india && {
    25: [17, 16, 175, 176], 29: [8, 19, 184, 139], 31: [15, 10, 124, 181],
    32: [39, 4, 107, 188], 35: [70, 5, 123, 164], 56: [34, 20, 158, 172],
    57: [27, 4, 164, 188], 59: [34, 20, 158, 172], 65: [30, 0, 142, 166],
    68: [15, 74, 173, 132], 69: [10, 49, 185, 133], 79: [10, 8, 182, 187],
  }[tile]
  if (tile >= 20) {
    // Exclude coloured bleed from the adjoining tiles in the WebP atlas.
    for (let i = 0; i < size * size; i++) {
      const x = i % size, y = Math.floor(i / size)
      if (x < 3 || y < 3 || x >= size - 3 || y >= size - 3) data[i * 4 + 3] = 0
      if (india && tile === store.byId.sprite.tile) {
        const radius = y < 23 ? 8 : y < 54 ? 8 + (y - 23) * .53 : 24
        if (Math.abs(x - 96) > radius) data[i * 4 + 3] = 0
      }
    }
    for (let i = 0; i < size; i++) {
      visit(3 * size + i); visit(size * (size - 4) + i); visit(i * size + 3); visit(i * size + size - 4)
    }
    while (queue.length) {
      const i = queue.pop()
      if (i % size) visit(i - 1)
      if (i % size < size - 1) visit(i + 1)
      if (i >= size) visit(i - size)
      if (i < size * (size - 1)) visit(i + size)
    }
  }
  let x0 = size, y0 = size, x1 = 0, y1 = 0
  for (let i = 0; i < size * size; i++) {
    if (!data[i * 4 + 3]) continue
    const x = i % size, y = Math.floor(i / size)
    if (bounds && (x < bounds[0] || y < bounds[1] || x > bounds[2] || y > bounds[3])) continue
    x0 = Math.min(x, x0); y0 = Math.min(y, y0)
    x1 = Math.max(x, x1); y1 = Math.max(y, y1)
  }
  canvas.width = x1 - x0 + 1
  canvas.height = y1 - y0 + 1
  ctx.putImageData(pixels, -x0, -y0)
  return canvas
}

export function fillCase(rows, packs, chilled, z, target, store) {
  const { byId, formatPrice } = store
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  const scale = 600
  canvas.width = 1.68 * scale
  canvas.height = Math.ceil((rails[0] - rails.at(-1)) * scale)
  rows.forEach((row, r) => {
    const top = rails[r], base = rails[r + 1]
    const y = (rails[0] - top) * scale
    const height = (top - base) * scale
    const width = canvas.width / row.length
    const gradient = ctx.createLinearGradient(0, y, 0, y + height)
    gradient.addColorStop(0, chilled ? '#f8fbff' : '#ffe6b0')
    gradient.addColorStop(.32, chilled ? '#859196' : '#a5784e')
    gradient.addColorStop(.87, chilled ? '#3b454d' : '#3c2918')
    gradient.addColorStop(1, '#141a16')
    ctx.fillStyle = gradient
    ctx.fillRect(0, y, canvas.width, height + 1)
    row.forEach((id, col) => {
      const item = byId[id]
      const img = packs[item.tile]
      const mid = (col + .5) * width
      const space = width - 37
      const h = height - 71
      const ratio = img.width / img.height
      const n = Math.max(2, Math.min(11, Math.round(space / (h * ratio + 12))))
      const w = Math.min(h * ratio, space / n - 3)
      const ph = w / ratio
      const bottom = y + height - 38
      ctx.save()
      ctx.beginPath()
      ctx.rect(col * width + 7, y + 8, width - 14, height - 35)
      ctx.clip()
      ctx.filter = 'brightness(68%)'
      for (let i = 0; i <= n; i++) ctx.drawImage(img, mid + (i - n / 2) * space / n - w / 2, bottom - ph - 5, w, ph)
      ctx.filter = 'none'
      for (let i = 0; i < n; i++) {
        const x = mid + (i - (n - 1) / 2) * space / n
        ctx.drawImage(img, x - w / 2, bottom - ph, w, ph)
      }
      ctx.restore()
      const shade = ctx.createLinearGradient(0, bottom - 18, 0, bottom)
      shade.addColorStop(0, '#211c1700')
      shade.addColorStop(1, '#211c174d')
      ctx.fillStyle = shade
      ctx.fillRect(col * width, bottom - 18, width, 18)
      ctx.fillStyle = chilled ? '#d1d4d4' : '#bf9769'
      ctx.fillRect(col * width, bottom, width, 39)
      const deal = offer(item)
      const priceWidth = store.market === 'my' ? 152 : 122
      const dealWidth = deal.startsWith('RM') ? 133 : 92
      const ticket = priceWidth + (deal ? dealWidth : 0)
      const left = mid - ticket / 2
      ctx.fillStyle = '#fff9e7'
      ctx.fillRect(left, bottom - 24, ticket, 52)
      ctx.fillStyle = '#173523'
      ctx.textAlign = 'center'
      ctx.font = 'bold 29px Arial'
      ctx.fillText(formatPrice(item.price), left + priceWidth / 2, bottom + 12, priceWidth - 13)
      if (deal) {
        ctx.fillStyle = '#d84913'
        ctx.fillRect(left + priceWidth, bottom - 24, dealWidth, 52)
        ctx.fillStyle = 'white'
        ctx.font = 'bold 21px Arial'
        ctx.fillText(deal, left + priceWidth + dealWidth / 2, bottom + 10, dealWidth - 10)
      }
      target(id, 2.216, (top + base) / 2, z + mid / scale - .84, width / scale, top - base, -Math.PI / 2)
    })
  })
  return canvas
}
