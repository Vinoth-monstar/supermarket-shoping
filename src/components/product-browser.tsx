import { ArrowUpRight, Plus, Search, X } from 'lucide-react'
import { categories, formatPrice, products, type Product } from '@/lib/catalog'
import goods from '@/market/textures/goods.txt?raw'

export function ProductImage({ product }: { product: Product }) {
  if (product.image) return <img className="product-photo" src={product.image} alt="" />
  const x = (product.icon % 3) * 50
  const y = [0, 44, 100][Math.floor(product.icon / 3)]
  return <span className="product-photo" style={{ backgroundImage: 'url(' + goods + ')', backgroundPosition: x + '% ' + y + '%' }} />
}

export function Price({ product }: { product: Product }) {
  return <span className="price">{formatPrice(product.price)}{product.original && <del>{formatPrice(product.original)}</del>}</span>
}

type Props = {
  query: string
  category: string
  deals: boolean
  basket: Record<string, number>
  onSearch: (query: string, category: string) => void
  onSelect: (product: Product) => void
  onAdd: (id: string) => void
}

export function ProductBrowser({ query, category, deals, basket, onSearch, onSelect, onAdd }: Props) {
  const visible = products.filter(product => {
    if (deals) return product.original
    const matches = (product.name + ' ' + product.category).toLowerCase().includes(query.trim().toLowerCase())
    return matches && (category === 'All products' || category === product.category)
  })
  return (
    <>
      {!deals && <>
        <label className="search-field">
          <Search size={20} />
          <input autoFocus aria-label="Search groceries" type="text" placeholder="Search groceries" maxLength={100}
            value={query} onChange={e => onSearch(e.target.value, category)}
            onKeyDown={e => { if (e.key === 'Enter' && visible[0]) onSelect(visible[0]) }} />
          {query && <button aria-label="Clear search" onClick={() => onSearch('', category)}><X size={18} /></button>}
        </label>
        <div className="filters">{categories.map(option =>
          <button key={option} aria-pressed={category === option} onClick={() => onSearch(query, option)}>{option}</button>
        )}</div>
      </>}
      <ul className="product-list">
        {visible.map(product => (
          <li key={product.id}>
            <button className="product-link" onClick={() => onSelect(product)}>
              <ProductImage product={product} />
              <span className="details">
                <strong>{product.name} <ArrowUpRight size={13} /></strong>
                <small>{product.unit}</small>
                <Price product={product} />
              </span>
            </button>
            <button className="quick-add" aria-label={'Add ' + product.name} disabled={basket[product.id] >= 99} onClick={() => onAdd(product.id)}>
              {basket[product.id] || null} <Plus size={17} />
            </button>
          </li>
        ))}
      </ul>
      {!visible.length && <p className="empty">No matching groceries. Try another product or category.</p>}
    </>
  )
}
