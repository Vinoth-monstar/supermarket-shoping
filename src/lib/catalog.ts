export type Product = {
  id: string
  name: string
  category: string
  unit: string
  price: number
  image: string
  alt: string
  badge?: string
}

export const categories = ['All products', 'Fruits', 'Vegetables', 'Dairy & eggs', 'Bakery']

export const products: Product[] = [
  {
    id: 'strawberries',
    name: 'Sweet strawberries',
    category: 'Fruits',
    unit: '250 g punnet',
    price: 449,
    image: 'https://files.monstarx.app/yysg4e2bv9/public/images/fresh-strawberries.webp',
    alt: 'Fresh ripe strawberries with green leaves',
    badge: 'FRESH PICK',
  },
  {
    id: 'avocados',
    name: 'Ripe Hass avocados',
    category: 'Vegetables',
    unit: 'Pack of 2',
    price: 350,
    image: 'https://files.monstarx.app/yysg4e2bv9/public/images/ripe-avocados.webp',
    alt: 'Two ripe Hass avocados, one cut to show the stone',
  },
  {
    id: 'eggs',
    name: 'Farm-fresh brown eggs',
    category: 'Dairy & eggs',
    unit: 'Carton of 6',
    price: 399,
    image: 'https://files.monstarx.app/yysg4e2bv9/public/images/farm-brown-eggs.webp',
    alt: 'Six brown eggs in a recycled paper carton',
  },
  {
    id: 'sourdough',
    name: 'Artisan sourdough',
    category: 'Bakery',
    unit: 'One 500 g loaf',
    price: 575,
    image: 'https://files.monstarx.app/yysg4e2bv9/public/images/artisan-sourdough.webp',
    alt: 'A golden artisan sourdough loaf with two slices',
    badge: 'BAKERY FAVORITE',
  },
]

export function formatPrice(cents: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100)
}
