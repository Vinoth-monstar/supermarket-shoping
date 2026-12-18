import { ArrowRight, Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react'
import { formatPrice, products } from '@/lib/catalog'
import { ProductImage } from './product-browser'

type BasketDrawerProps = {
  review: boolean
  onClose: () => void
  basket: Record<string, number>
  onQuantity: (id: string, quantity: number) => void
  total: number
}

export function BasketDrawer({ review, onClose, basket, onQuantity, total }: BasketDrawerProps) {
  const items = products.filter(product => basket[product.id] > 0)
  const savings = items.reduce((sum, item) => sum + ((item.original ?? item.price) - item.price) * basket[item.id], 0)
  return <>
    {items.length ? <ul className="product-list">
      {items.map(product => {
        const count = basket[product.id]
        return <li key={product.id}>
          <ProductImage product={product} />
          <div className="details">
            <strong>{product.name}</strong>
            <small>{product.unit} · {formatPrice(product.price)}</small>
            <div className="quantity">
              <button aria-label={'Decrease ' + product.name} onClick={() => onQuantity(product.id, count - 1)}><Minus size={15} /></button>
              {count}
              <button aria-label={'Increase ' + product.name} disabled={count >= 99} onClick={() => onQuantity(product.id, count + 1)}><Plus size={15} /></button>
            </div>
          </div>
          <div className="line-total">
            <strong>{formatPrice(product.price * count)}</strong>
            <button onClick={() => onQuantity(product.id, 0)} aria-label={'Remove ' + product.name}><Trash2 size={17} /></button>
          </div>
        </li>
      })}
    </ul> : <div className="empty"><ShoppingCart size={34} />Your trolley is empty.</div>}
    <footer className="summary">
      {savings > 0 && <p>You save <strong>{formatPrice(savings)}</strong></p>}
      <p className="total">Total <strong>{formatPrice(total)}</strong></p>
      {review && <small>Preview only. Prices reflect BigBasket listings on 18 Dec 2026 and may vary locally. Ordering and payment are unavailable.</small>}
      <button className="primary" onClick={onClose}>Keep shopping <ArrowRight size={19} /></button>
    </footer>
  </>
}
