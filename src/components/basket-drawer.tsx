import { useEffect, useRef } from 'react'
import { ArrowRight, Leaf, Minus, Plus, ShoppingBasket, Trash2, X } from 'lucide-react'
import { formatPrice, products } from '@/lib/catalog'

type BasketDrawerProps = {
  open: boolean
  onClose: () => void
  basket: Record<string, number>
  onQuantity: (id: string, quantity: number) => void
}

export function BasketDrawer({ open, onClose, basket, onQuantity }: BasketDrawerProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const items = products.filter(product => (basket[product.id] || 0) > 0)
  const count = items.reduce((sum, product) => sum + basket[product.id], 0)
  const total = items.reduce((sum, product) => sum + product.price * basket[product.id], 0)

  useEffect(() => {
    const element = dialog.current
    if (!element) return
    if (open && !element.open) {
      element.showModal()
      closeButton.current?.focus()
    }
    if (!open && element.open) element.close()
    if (!open) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = previousOverflow }
  }, [open])

  return (
    <dialog ref={dialog} className="basket-dialog shadow-2xl" aria-labelledby="basket-title" aria-describedby="basket-note" onCancel={event => { event.preventDefault(); onClose() }} onClick={event => {
      if (event.target !== event.currentTarget) return
      const bounds = event.currentTarget.getBoundingClientRect()
      if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) onClose()
    }}>
      <div className="flex h-full min-w-0 flex-col">
        <header className="flex items-center justify-between gap-4 border-b border-forest/10 px-6 py-6 sm:px-8">
          <div><p className="mb-1 text-[10px] font-semibold tracking-[1.6px] text-forest">A LITTLE EVERYDAY GOODNESS</p><h2 id="basket-title" className="flex items-center gap-3 font-display text-2xl font-bold tracking-tight">Your basket <span className="flex size-6 items-center justify-center rounded-full bg-sage font-sans text-xs font-semibold text-forest">{count}</span></h2></div>
          <button ref={closeButton} type="button" onClick={onClose} aria-label="Close basket" className="flex size-10 shrink-0 items-center justify-center rounded-full border border-forest/15 bg-transparent text-forest transition-colors hover:bg-sage"><X size={20} /></button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6 sm:px-8">
          {items.length === 0 ? (
            <div className="flex min-h-[300px] flex-col items-center justify-center text-center">
              <span className="mb-5 flex size-20 items-center justify-center rounded-full bg-sage text-forest"><ShoppingBasket size={34} strokeWidth={1.4} /></span>
              <h3 className="font-display text-xl font-bold">A fresh start for your basket.</h3>
              <p className="mt-3 max-w-[250px] text-sm leading-6 text-[#6a7364]">Find a few everyday favorites and add a little goodness to your list.</p>
              <button type="button" onClick={onClose} className="mt-6 inline-flex items-center gap-5 rounded-full bg-forest px-6 py-3 text-sm font-semibold text-white hover:bg-forest-dark">Explore the shop <ArrowRight size={16} /></button>
            </div>
          ) : (
            <ul className="divide-y divide-forest/10">
              {items.map(product => <li key={product.id} className="flex min-w-0 gap-4 py-5 first:pt-0">
                <div className="size-20 shrink-0 overflow-hidden rounded-xl bg-[#f1f0e9]"><img src={product.image} alt={product.alt} width="100" height="100" className="aspect-square h-full w-full object-cover mix-blend-multiply" /></div>
                <div className="min-w-0 flex-1"><h3 className="text-sm leading-5 font-semibold [overflow-wrap:anywhere]">{product.name}</h3><p className="mt-1 text-xs text-[#727b6d]">{product.unit} · {formatPrice(product.price)}</p><div className="mt-3 flex flex-wrap items-center justify-between gap-3"><div className="flex items-center rounded-full border border-forest/20"><button type="button" onClick={() => onQuantity(product.id, basket[product.id] - 1)} aria-label={`Decrease ${product.name} quantity`} className="p-2 text-forest hover:text-forest-dark"><Minus size={13} /></button><span className="w-7 text-center text-xs font-semibold" aria-label={`${basket[product.id]} in basket`}>{basket[product.id]}</span><button type="button" onClick={() => onQuantity(product.id, basket[product.id] + 1)} disabled={basket[product.id] >= 99} aria-label={`Increase ${product.name} quantity`} className="p-2 text-forest hover:text-forest-dark disabled:opacity-40"><Plus size={13} /></button></div><span className="text-sm font-bold text-forest">{formatPrice(product.price * basket[product.id])}</span><button type="button" onClick={() => onQuantity(product.id, 0)} aria-label={`Remove ${product.name} from basket`} className="rounded-full p-2 text-[#70796b] hover:bg-sage hover:text-forest"><Trash2 size={15} /></button></div></div>
              </li>)}
            </ul>
          )}
        </div>
        <footer className="border-t border-forest/10 bg-[#f4f5ec] px-6 py-6 sm:px-8">
          <div className="mb-4 flex items-center justify-between gap-4"><span className="text-sm font-medium">Estimated total</span><span className="font-display text-2xl font-bold text-forest" aria-live="polite">{formatPrice(total)}</span></div>
          <p id="basket-note" className="mb-5 flex items-start gap-2 text-[11px] leading-5 text-[#63715d]"><Leaf size={14} className="mt-0.5 shrink-0" /><span>This is a temporary shopping list, not an order. Prices are illustrative. Your basket clears when you reload or leave the page. No checkout or payment is available.</span></p>
          <button type="button" onClick={onClose} className="flex w-full items-center justify-center gap-3 rounded-full bg-forest px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-forest-dark">Keep exploring <ArrowRight size={16} /></button>
        </footer>
      </div>
    </dialog>
  )
}
