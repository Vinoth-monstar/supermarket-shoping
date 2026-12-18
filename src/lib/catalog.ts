import type { Department } from '@/market/scene'

export type Product = {
  id: string
  name: string
  category: string
  unit: string
  price: number
  original?: number
  icon: number
  department: Department
  image?: string
}

export const categories = ['All products', 'Fruits', 'Vegetables', 'Dairy & eggs', 'Bakery']
const images = 'https://files.monstarx.app/yysg4e2bv9/public/images/'
export const products: Product[] = [
  { id: 'apples', name: 'Shimla apples', category: 'Fruits', unit: '500 g', price: 96, original: 120, icon: 0, department: 'produce' },
  { id: 'mango', name: 'Alphonso mangoes', category: 'Fruits', unit: '500 g', price: 149, icon: 1, department: 'produce' },
  { id: 'oranges', name: 'Nagpur oranges', category: 'Fruits', unit: '500 g', price: 64, original: 80, icon: 2, department: 'produce' },
  { id: 'bananas', name: 'Robusta bananas', category: 'Fruits', unit: '6 pieces', price: 42, icon: 3, department: 'produce' },
  { id: 'lettuce', name: 'Green lettuce', category: 'Vegetables', unit: '1 head', price: 49, icon: 4, department: 'produce' },
  { id: 'milk', name: 'Fresh milk', category: 'Dairy & eggs', unit: '1 L', price: 58, icon: 5, department: 'dairy' },
  { id: 'juice', name: 'Orange juice', category: 'Dairy & eggs', unit: '500 ml', price: 79, original: 99, icon: 6, department: 'dairy' },
  { id: 'sourdough', name: 'Artisan sourdough', category: 'Bakery', unit: '500 g loaf', price: 70, icon: 7, department: 'bakery', image: images + 'artisan-sourdough.webp' },
  { id: 'strawberries', name: 'Sweet strawberries', category: 'Fruits', unit: '250 g punnet', price: 129, icon: 9, department: 'produce', image: images + 'fresh-strawberries.webp' },
  { id: 'avocados', name: 'Ripe Hass avocados', category: 'Vegetables', unit: 'Pack of 2', price: 189, icon: 10, department: 'produce', image: images + 'ripe-avocados.webp' },
  { id: 'eggs', name: 'Farm-fresh brown eggs', category: 'Dairy & eggs', unit: 'Carton of 6', price: 72, icon: 11, department: 'dairy', image: images + 'farm-brown-eggs.webp' },
]

export function formatPrice(rupees: number) {
  return '₹' + rupees.toLocaleString('en-IN')
}
