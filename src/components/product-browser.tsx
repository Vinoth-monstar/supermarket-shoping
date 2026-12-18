import { useEffect, useState } from 'react'
import { Apple, ArrowRight, Carrot, Check, Croissant, LayoutGrid, Milk, Plus, Search, SearchX, X } from 'lucide-react'
import { categories, formatPrice, products } from '@/lib/catalog'

type SearchState = { q: string; category: string }
type Props = {
  search: SearchState
  basket: Record<string, number>
  ready: boolean
  onAdd: (id: string) => void
  onSearch: (search: SearchState) => void
}
const categoryIcons = [LayoutGrid, Apple, Carrot, Milk, Croissant]

export function ProductBrowser({ search, basket, ready, onAdd, onSearch }: Props) {
  const [draft, setDraft] = useState(search.q)
  useEffect(() => setDraft(search.q), [search.q])
  const visible = products.filter(product =>
    (search.category === 'All products' || product.category === search.category) &&
    `${product.name} ${product.category}`.toLowerCase().includes(search.q.trim().toLowerCase()),
  )

  return (
    <section id="shop" aria-labelledby="shop-heading" className="container-shop py-11 sm:py-14">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2.5 text-[10px] font-bold tracking-[2px] text-forest">FILL YOUR BASKET WITH GOODNESS</p>
          <h2 id="shop-heading" className="font-display text-[29px] leading-tight font-extrabold tracking-[-1px] sm:text-[34px]">Your everyday favorites<span className="text-[#829c68]">.</span></h2>
          <p className="mt-3 text-[13px] text-[#6c7667]">Fresh picks, pantry pleasures, and a few little joys.</p>
        </div>
        <a href="#products" className="inline-flex items-center gap-2 text-xs font-semibold text-forest hover:underline">Discover the good stuff <ArrowRight size={15} /></a>
      </div>

      <div className="my-7 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div className="flex min-w-0 flex-wrap gap-2" role="group" aria-label="Filter by grocery category">
          {categories.map((category, index) => {
            const Icon = categoryIcons[index]
            const active = search.category === category
            return <button type="button" key={category} disabled={!ready} aria-pressed={active} onClick={() => onSearch({ q: draft.trim(), category })} className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2.5 text-[11px] font-medium transition-colors disabled:opacity-60 sm:px-4 ${active ? 'border-forest bg-forest text-white hover:bg-forest-dark' : 'border-forest/12 bg-transparent text-[#586351] hover:border-forest/35 hover:bg-sage'}`}><Icon size={15} strokeWidth={1.6} />{category}</button>
          })}
        </div>
        <form role="search" onSubmit={event => { event.preventDefault(); onSearch({ q: draft.trim(), category: search.category }) }} className="w-full lg:w-[240px] lg:shrink-0">
          <fieldset disabled={!ready} className="flex min-w-0 items-center gap-2 rounded-full border border-forest/15 bg-white px-3.5 py-2.5 focus-within:border-forest">
            <label htmlFor="product-search" className="sr-only">Search groceries</label>
            <input id="product-search" type="search" maxLength={100} value={draft} onChange={event => setDraft(event.target.value)} placeholder="Find your favorites…" className="min-w-0 flex-1 bg-transparent text-xs text-ink outline-none placeholder:text-[#81877c]" />
            <button type="submit" aria-label="Search groceries" className="shrink-0 rounded-full text-forest hover:text-forest-dark"><Search size={17} strokeWidth={1.7} /></button>
          </fieldset>
        </form>
      </div>

      {search.q && <div className="mb-5 flex flex-wrap items-center gap-3 text-xs text-[#697461]"><span>Results for “{search.q}”</span><button type="button" onClick={() => { setDraft(''); onSearch({ q: '', category: search.category }) }} className="inline-flex items-center gap-1 rounded-full bg-sage px-2.5 py-1.5 text-forest hover:bg-[#e0e8d8]">Clear search <X size={12} /></button></div>}
      <div id="products" className="grid min-w-0 grid-cols-1 gap-5 min-[460px]:grid-cols-2 lg:grid-cols-4">
        {visible.map(product => {
          const count = basket[product.id] || 0
          return (
            <article key={product.id} className="product-card min-w-0 overflow-hidden rounded-[17px] border border-forest/10 bg-white p-3.5 transition-shadow hover:shadow-[0_6px_25px_#203b2910]">
              <div className="relative overflow-hidden rounded-[11px] bg-[#f6f5f0]">
                <img src={product.image} alt={product.alt} width="400" height="400" loading="lazy" className="product-image aspect-[1.17] w-full object-cover" />
                {product.badge && <span className="absolute top-3 left-3 rounded-full bg-white/95 px-2.5 py-1.5 text-[8px] font-bold tracking-[.6px] text-forest">{product.badge}</span>}
              </div>
              <div className="px-1 pt-4 pb-1">
                <p className="text-[9px] font-medium tracking-[1.1px] text-[#798270]">{product.category.toUpperCase()}</p>
                <h3 className="mt-1.5 text-sm font-semibold tracking-[-.2px]">{product.name}</h3>
                <p className="mt-1 text-[11px] text-[#7a8175]">{product.unit}</p>
                <div className="mt-4 flex items-center justify-between gap-2">
                  <p className="font-display text-lg font-extrabold text-forest">{formatPrice(product.price)}</p>
                  <button type="button" disabled={!ready || count >= 99} onClick={() => onAdd(product.id)} aria-label={count >= 99 ? `Maximum quantity of ${product.name} reached` : `Add ${product.name} to basket${count ? `, ${count} already added` : ''}`} className="inline-flex h-9 min-w-9 items-center justify-center gap-1.5 rounded-full bg-[#edf2e8] px-2.5 text-forest transition-colors hover:bg-forest hover:text-white disabled:opacity-50">{count ? <><Check size={15} /><span className="text-xs font-semibold" aria-live="polite">{count}</span></> : <Plus size={19} />}</button>
                </div>
              </div>
            </article>
          )
        })}
      </div>
      {visible.length === 0 && <div className="rounded-2xl border border-dashed border-forest/20 bg-sage/40 px-5 py-12 text-center"><SearchX size={30} className="mx-auto text-forest" /><h3 className="mt-4 text-lg font-semibold">No groceries found just yet</h3><p className="mt-2 text-sm text-[#697461]">Try another search or explore our full little collection.</p><button type="button" onClick={() => { setDraft(''); onSearch({ q: '', category: 'All products' }) }} className="mt-5 rounded-full bg-forest px-5 py-3 text-sm font-semibold text-white hover:bg-forest-dark">Show all products</button></div>}
      <p className="mt-5 text-[10px] text-[#747e6e]" aria-live="polite">{visible.length} {visible.length === 1 ? 'favorite' : 'favorites'} to make your day a little better. Prices shown in USD.</p>
    </section>
  )
}
