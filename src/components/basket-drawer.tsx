import { ArrowRight, Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react'
import type { Bill } from '@/lib/cart'
import { stores } from '@/lib/catalog'
import { ProductImage } from './product-browser'

type BasketDrawerProps = {
  review: boolean
  onClose: () => void
  bill: Bill
  atCounter: boolean
  onCheckout?: () => void
  onQuantity: (id: string, quantity: number) => void
}

export function BasketDrawer({ review, atCounter, onClose, bill, onCheckout, onQuantity }: BasketDrawerProps) {
  const { basket, total, savings } = bill
  const { formatPrice, products, sourceNote } = stores[bill.market]
  const items = products.filter(product => basket[product.id] > 0)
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
      {review && savings > 0 && <p>Before offers <strong>{formatPrice(total + savings)}</strong></p>}
      {savings > 0 && <p>You save <strong>{formatPrice(savings)}</strong></p>}
      <p className="total">Total <strong>{formatPrice(total)}</strong></p>
      {review && <small>Demo checkout. {sourceNote}. Local prices may vary. No money will be charged.</small>}
      {onCheckout && items.length > 0 && !review
        ? <button className="primary" onClick={onCheckout}>Checkout <ArrowRight size={19} /></button>
        : <button className="primary" onClick={onClose}>{atCounter && items.length ? 'Choose payment' : atCounter ? 'Back to counter' : 'Keep shopping'} <ArrowRight size={19} /></button>}
    </footer>
  </>
}
