import { ArrowUpRight, Plus, Search, X } from 'lucide-react'
import { categories, formatPrice, offer, products, type Product } from '@/lib/catalog'

export function ProductImage({ product }: { product: Product }) {
  const index = product.tile % 40
  return <span aria-hidden="true" className={'product-photo' + (product.tile < 20 ? ' produce-photo' : '')}
    style={{ backgroundImage: product.tile < 40 ? 'var(--packs0)' : 'var(--packs1)',
      backgroundPosition: (index % 8) * 100 / 7 + '% ' + Math.floor(index / 8) * 25 + '%' }} />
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

const normalise = (s: string) => s.toLowerCase().normalize('NFD').replace(/[’'\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ')

export function ProductBrowser({ query, category, deals, basket, onSearch, onSelect, onAdd }: Props) {
  const terms = normalise(query).trim().split(' ')
  const visible = products.filter(product => {
    if (deals && !product.original) return false
    const text = [product.name, product.category, product.unit, product.id, product.source.split('/')[1].split(/-\d/)[0]].join(' ')
    const words = normalise(text)
    return (deals || terms.every(term => words.includes(term))) &&
      (category === 'All products' || category === product.category)
  })
  if (deals) visible.sort((a, b) => a.price / a.original! - b.price / b.original!)
  return (
    <>
      {!deals && (
        <label className="search-field">
          <Search size={20} />
          <input autoFocus aria-label="Search groceries" type="text" placeholder="Search groceries" maxLength={100}
            value={query} onChange={e => onSearch(e.target.value, category)}
            onKeyDown={e => { if (e.key === 'Enter' && visible[0]) onSelect(visible[0]) }} />
          {query && <button aria-label="Clear search" onClick={() => onSearch('', category)}><X size={18} /></button>}
        </label>
      )}
      <div className="filters">{categories.map(option =>
          <button key={option} aria-pressed={category === option} onClick={() => onSearch(query, option)}>{option}</button>
        )}</div>
      <div className="catalogue-note">{visible.length} {deals ? 'offer' : 'product'}{visible.length !== 1 && 's'} · BigBasket price snapshot, 18 Dec 2026. Local prices may vary.</div>
      <ul className="product-list">
        {visible.map(product => (
          <li key={product.id}>
            <button className="product-link" onClick={() => onSelect(product)}>
              <ProductImage product={product} />
              <span className="details">
                <strong>{product.name} <ArrowUpRight size={13} /></strong>
                <small>{product.unit} {product.original && <b className="offer">{offer(product)}</b>}</small>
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
