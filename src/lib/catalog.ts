import { malaysia, malayKeywords } from './malaysia.ts'

export type Market = 'in' | 'my'

// BigBasket India listing snapshot, 18 Dec 2026. Prices are integer paise.
// The final field identifies the source listing under www.bigbasket.com/pd/.
// Row order is also the tile order in the two 8 × 5 grocery atlases.
type Listing = [id: string, name: string, unit: string, price: number, original: number | null, source: string]
const listings: Record<string, Listing[]> = {
  'Fruits': [
    ['apples', 'Shimla apples', '4 pcs', 12500, 16875, '40033819/fresho-apple-shimla-4-pcs/'],
    ['ambri', 'Kashmir Ambri apples', '1 kg', 28300, 35375, '10000394/fresho-apple-ambri-1-kg/'],
    ['mosambi', 'Sweet lime (mosambi)', '1 kg', 8300, 10500, '40203347/fresho-mosambi-economy-1-kg/'],
    ['oranges', 'Nagpur oranges', '1 kg', 9600, 15125, '10000266/fresho-orange-nagpur-regular-1-kg/'],
    ['bananas', 'Robusta bananas', '1 kg', 5100, 8875, '10000025/fresho-banana-robusta-1-kg/'],
    ['guava', 'Guava', '1 kg', 11400, 14250, '10000369/fresho-guava-1-kg/'],
    ['pomegranate', 'Pomegranate', '1 kg', 15900, 27625, '40120006/fresho-pomegranate-small-1-kg/'],
    ['papaya', 'Papaya', '1 pc', 7500, 9500, '10000152/fresho-papaya-medium-1-pc/'],
    ['grapes', 'Bangalore Blue grapes', '1 kg', 9000, 11375, '20001009/fresho-grapes-bangalore-blue-1-kg/'],
    ['kiwi', 'Green kiwi', '3 pcs', 10500, 13125, '20000911/fresho-kiwi-green-3-pcs/'],
  ],
  'Vegetables': [
    ['onion', 'Onions', '1 kg', 7450, 9500, '10000148/fresho-onion-1-kg/'],
    ['tomato', 'Local tomatoes', '1 kg', 2640, 3300, '10000203/fresho-tomato-local-1-kg/'],
    ['potato', 'Potatoes', '1 kg', 3520, 4400, '40048457/fresho-potato-new-crop-1-kg/'],
    ['capsicum', 'Green capsicum', '250 g', 850, 1125, '10000068/fresho-capsicum-green-250-g/'],
    ['palak', 'Palak (spinach)', '500 g', 2500, 3125, '10000188/fresho-palak-cleaned-without-roots-500-g/'],
    ['cucumber', 'Cucumber', '1 kg', 5440, 6800, '10000102/fresho-cucumber-1-kg/'],
    ['bhindi', 'Bhindi (okra)', '250 g', 1900, 2500, '10000143/fresho-ladies-finger-250-g/'],
    ['carrot', 'Orange carrots', '1 kg', 9000, 11250, '10000070/fresho-carrot-orange-1-kg/'],
    ['garlic', 'Garlic', '250 g', 5250, 9500, '10000115/fresho-garlic-250-g/'],
    ['cauliflower', 'Cauliflower', '1 pc', 5350, 6875, '10000074/fresho-cauliflower-1-pc/'],
  ],
  'Dairy': [
    ['milk', 'Amul Taaza toned milk', '1 L', 8000, null, '306926/amul-homogenised-toned-milk-1-l-carton/'],
    ['goodlife', 'Nandini GoodLife milk', '1 L', 6400, null, '100285703/nandini-goodlife-toned-milk-1-l-carton/'],
    ['gold', 'Amul Gold milk', '1 L', 8300, null, '104707/amul-homogenised-standardised-milk-1-l-carton/'],
    ['lactose-free', 'Amul lactose-free milk', '250 ml', 2600, null, '40049915/amul-lactose-free-milk-250-ml-tetra-pack/'],
    ['full-cream', 'Amul Gold full cream milk', '1 L', 7250, 7400, '40175764/amul-amul-gold-1-l/'],
    ['arokya', 'Arokya full cream milk', '500 ml', 4100, null, '40148684/arokya-full-cream-milk-500-ml-pouch/'],
    ['nandini', 'Nandini toned milk', '500 ml', 2650, 2700, '40149832/nandini-pasteurised-toned-milk-500-ml-pouch/'],
    ['cow-milk', 'Mother Dairy cow milk', '1 L', 6400, 6500, '40159658/mother-dairy-cow-milk-1-l/'],
    ['paneer', 'Amul Malai paneer', '200 g', 7600, null, '40096747/amul-malai-fresh-paneer-200-g/'],
    ['butter', 'Amul salted butter', '500 g', 23000, null, '104864/amul-butter-pasteurised-500-g-carton/'],
    ['cheese', 'Amul cheese slices', '200 g · 10 slices', 13800, 14000, '104808/amul-cheese-slices-200-g-pouch/'],
    ['dahi', 'Amul Masti dahi', '1 kg', 8500, null, '40147629/amul-masti-dahi-1-kg-pouch/'],
  ],
  'Cold drinks': [
    ['maaza', 'Maaza mango drink', '1.75 L', 8271, 9200, '40197903/maaza-mango-fruit-drink-175-l-pet-bottle/'],
    ['frooti', 'Frooti mango drink', '2 L', 7708, 9400, '40194542/frooti-mango-drink-2-l-bottle/'],
    ['appy', 'Appy Fizz', '1 L', 4600, 6000, '265692/appy-fizz-apple-juice-based-drink-1-l-bottle/'],
    ['sprite', 'Sprite', '750 ml', 3900, 4000, '251006/sprite-soft-drink-lime-flavoured-750-ml/'],
    ['thums-up', 'Thums Up', '2 L', 9300, 9900, '251039/thums-up-soft-drink-2-l-bottle/'],
    ['coke', 'Coca-Cola Original', '2.25 L', 8500, 9000, '40222667/coca-cola-soft-drink-225-l/'],
    ['coconut-water', 'Storia coconut water', '1 L', 9536, 14900, '40213832/storia-tender-coconut-water-no-added-sugar-1-l-pet-bottle/'],
    ['bisleri', 'Bisleri drinking water', '24 × 500 ml', 21600, null, '197349/bisleri-mineral-water-500-ml-carton/'],
  ],
  'Tea & coffee': [
    ['tata-tea', 'Tata Tea Gold', '1 kg', 43400, 54000, '240065/tata-tea-gold-tea-1-kg/'],
    ['bru', 'BRU instant coffee', '200 g', 36450, 44000, '266579/bru-instant-coffee-200-g-pouch/'],
    ['nescafe', 'Nescafé Classic coffee', '180 g', 59000, 64000, '40107789/nescafe-classic-100-pure-instant-coffee-200-g-dawn-jar/'],
    ['roses', '3 Roses dust tea', '500 g', 38950, 41000, '266572/3-roses-dust-tea-500-g-carton/'],
  ],
  'Staples': [
    ['atta', 'Aashirvaad whole wheat atta', '5 kg', 28638, 31400, '126903/aashirvaad-atta-whole-wheat-5-kg-pouch/'],
    ['rice', 'Daawat Rozana basmati rice', '5 kg', 41900, 48600, '40075197/daawat-basmati-rice-rozana-super-90-5-kg/'],
    ['toor', 'Tata Sampann toor dal', '500 g', 11100, 12800, '40000292/tata-sampann-unpolished-toor-dalarhar-dal-500-g-pouch/'],
    ['moong', 'Tata Sampann moong dal', '1 kg', 18600, 22000, '30002287/tata-sampann-unpolished-moong-dal-1-kg-pouch/'],
    ['salt', 'Tata iodised salt', '1 kg', 2800, null, '241600/tata-salt-iodized-1-kg-pouch/'],
    ['sugar', 'Madhur refined sugar', '5 kg', 37300, 44500, '214431/madhur-sugar-refined-5-kg-pouch/'],
    ['oil', 'Fortune Sunlite sunflower oil', '1 L', 18400, 23000, '274145/fortune-sun-lite-sunflower-refined-oil-1-l-pouch/'],
    ['ghee', 'Nandini pure ghee', '1 L', 83400, 85000, '213273/nandini-pure-ghee-1-l-pouch/'],
  ],
  'Spices': [
    ['haldi', 'Tata Sampann turmeric', '500 g', 15642, 18000, '40095122/tata-sampann-turmeric-powder-500-g/?nc=l2category&t_pos_item=2&t_pos_sec=1&t_s=Turmeric%252FHaldi%2520Powder%2520With%2520Natural%2520Oils'],
    ['chilli', 'Everest Kashmirilal chilli', '100 g', 9700, 10000, '269285/everest-powder-kashmirilal-ground-chilly-100-g-carton/?nc=l2category&t_pos_item=27&t_pos_sec=1&t_s=Kashmirilal%2520Chilli%2520Powder'],
    ['garam-masala', 'Catch Super Garam Masala', '200 g', 7350, 9800, '30006819/catch-super-garam-masala-200-g-pouch/?nc=l2category&t_pos_item=45&t_pos_sec=1&t_s=Super%2520Garam%2520Masala'],
    ['dhania', 'Tata Sampann coriander', '500 g', 17815, 20500, '40095123/tata-sampann-coriander-powder-500-g/?nc=l2category&t_pos_item=11&t_pos_sec=1&t_s=Coriander%252FDhania%2520Powder%2520With%2520Natural%2520Oils'],
  ],
  'Snacks': [
    ['lays', 'Lay’s India’s Magic Masala', '2 × 82 g', 7200, 9600, '1212516/lays-potato-chips-indias-magic-masala-2x115-g/'],
    ['kurkure', 'Kurkure Masala Munch', '94 g', 2550, 3000, '40207351/kurkure-namkeen-masala-munch-122-g/'],
    ['bingo', 'Bingo! Mad Angles Achaari', '100 g', 4500, 5000, '40172829/bingo-mad-angles-chips-achaari-masti-130-g/'],
    ['cream-onion', 'Lay’s Cream & Onion', '2 × 80 g', 7200, 9600, '1212514/lays-potato-chips-american-style-cream-onion-flavour-2x115-g/'],
    ['kitkat', 'Nestlé KitKat', '38.5 g', 3000, null, '40018531/nestle-kitkat-crispy-wafer-bar-4-pcs/'],
    ['dairy-milk', 'Cadbury Dairy Milk', '112 g', 11250, 12500, '40307753/cadbury-dairy-milk-chocolate-bar-134-g-family-pack/'],
    ['marie', 'Britannia Marie Gold', '950 g', 11800, 14000, '40197801/britannia-marie-gold-biscuits-1-kg/'],
    ['parle', 'Parle-G biscuits', '800 g', 8100, 10000, '102102/parle-gluco-biscuits-parle-g-800-g-pouch/'],
  ],
  'Pantry': [
    ['maggi', 'Maggi masala noodles', '560 g', 10400, 12000, '266109/maggi-2-minute-instant-noodles-masala-560-g-pouch/'],
    ['jam', 'Kissan mixed fruit jam', '700 g', 25950, 28000, '40002118/kissan-mixed-fruit-jam-700-g/'],
    ['oats', 'Quaker rolled oats', '1 kg', 16400, 19900, '208345/quaker-oats-breakfast-cereal-rich-in-protein-dietary-fibre-nutritious-easy-to-cook-1-kg-pouch/'],
    ['muesli', 'Kellogg’s fruit & nut muesli', '750 g', 40587, 48900, '40189244/kelloggs-muesli-breakfast-cereal-with-multigrain-21-fruit-nut-seeds-750-g-0/'],
    ['hide-seek', 'Hide & Seek Caffè Mocha', '100 g', 2363, 3000, '100145877/parle-hide-seek-caffe-mocha-cookies-120-g-pouch/'],
    ['bourbon', 'Sunfeast Dark Fantasy Bourbon', '99 g', 1500, 3000, '40077089/sunfeast-dark-fantasy-bourbon-chocolate-cream-biscuits-150-g/'],
    ['monaco', 'Parle Monaco', '696 g', 11700, 13500, '40204930/parle-monaco-classic-800-g/'],
    ['chocolate', 'Amul dark chocolate', '150 g', 18000, null, '40003735/amul-dark-chocolate-55-rich-in-cocoa-150-g-carton/'],
  ],
  'Bakery': [
    ['wheat-bread', 'Britannia whole wheat bread', '400 g', 5500, 6000, '40314806/britannia-100-whole-wheat-sandwich-bread-400-g-pouch/'],
    ['white-bread', 'Harvest Gold white bread', '350 g', 2900, 3500, '40026514/harvest-gold-bread-white-350-g/'],
    ['pav', 'Britannia pav', '200 g', 3500, null, '20000008/britannia-britannia-pav-200-g-pouch/'],
    ['burger', 'English Oven burger buns', '100 g', 1700, null, '40111561/english-oven-bun-burger-100-g/'],
    ['multigrain', 'English Oven multigrain bread', '400 g', 7500, null, '70001651/english-oven-bread-multigrain-400-g-pouch/'],
    ['brown-bread', 'Britannia brown bread', '400 g', 4200, null, '40092241/britannia-brown-bread-with-goodness-of-wheat-enriched-with-vitamins-400-g/'],
    ['milk-bread', 'Britannia Milk Slice', '400 g', 5000, 6000, '20000005/britannia-milk-bread-400-g-pouch/'],
    ['sweet-bun', 'Modern sweet buns', '200 g', 2100, 2500, '40223054/modern-sweet-plus-bun-soft-tasty-200-g/'],
  ],
}

// One cart unit always means one sealed pack. Piece-based listings use
// their guaranteed count, so no estimate or weighing step enters the bill.
function saleUnit(category: string, size: string) {
  if (category !== 'Fruits' && category !== 'Vegetables') return { unit: size, packSize: null }
  return { unit: size.replace(/ pcs?$/, '-piece') + ' pack', packSize: size }
}

export const categories = ['All products', ...Object.keys(listings)]
export const products = Object.entries(listings).flatMap(([category, rows]) =>
  rows.map(([id, name, unit, price, original, source]) => ({ id, name, category, ...saleUnit(category, unit), price, original, source }))
).map((item, tile) => ({
  ...item, tile, market: 'in' as Market,
  keywords: item.id + ' ' + item.source.split('/')[1].split(/-\d/)[0],
}))
export type Product = typeof products[number]
export function productLabel(item: Product) {
  return item.packSize ? item.name + ' · ' + item.unit : item.name
}

export const byId = Object.fromEntries(products.map(item => [item.id, item]))

const ringgit = new Intl.NumberFormat('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
function formatRinggit(sen: number) {
  return 'RM' + ringgit.format(sen / 100)
}

export function formatPrice(paise: number) {
  return '₹' + (paise / 100).toLocaleString('en-IN', { minimumFractionDigits: paise % 100 ? 2 : 0 })
}

// The scene shares positions across countries, never price or product data.
const malaysianProducts: Product[] = products.map(({ id, tile, category }) => {
  const [name, unit, price, original, source] = malaysia[id]
  const keywords = malayKeywords[id] ?? ''
  return { id, tile, category, name, ...saleUnit(category, unit), price, original, source, keywords, market: 'my' }
})

export const stores = {
  in: {
    market: 'in', name: 'India', flag: '🇮🇳', currency: 'INR', qrMethod: 'UPI',
    counter: 'MonBill Counter 01', receiptTitle: 'MonBill POS demo · Counter 01',
    sourceNote: 'BigBasket price snapshot, 18 Dec 2026', products, byId, formatPrice,
  },
  my: {
    market: 'my', name: 'Malaysia', flag: '🇲🇾', currency: 'MYR', qrMethod: 'DuitNow QR',
    counter: 'Kaunter Ekspres 01', receiptTitle: 'Malaysia · Kaunter Ekspres 01',
    sourceNote: 'Sunshine Online price snapshot, 20 Dec 2026',
    products: malaysianProducts, byId: Object.fromEntries(malaysianProducts.map(item => [item.id, item])),
    formatPrice: formatRinggit,
  },
} as const
export type Store = typeof stores[Market]

export function offer(item: Product) {
  if (!item.original) return ''
  const saving = item.original - item.price
  const percent = Math.floor(saving * 100 / item.original)
  return (percent >= 5 ? percent + '%' : stores[item.market].formatPrice(saving)) + ' off'
}
