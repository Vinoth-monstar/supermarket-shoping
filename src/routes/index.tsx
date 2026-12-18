import { useEffect, useState } from 'react'
import { createFileRoute, stripSearchParams } from '@tanstack/react-router'
import { ArrowDown, ArrowRight, Check, ChevronRight, Heart, Leaf, Menu, ShieldCheck, ShoppingBasket, Sparkles, Sprout, X } from 'lucide-react'
import { ProductBrowser } from '@/components/product-browser'
import { BasketDrawer } from '@/components/basket-drawer'
import { categories } from '@/lib/catalog'

const defaults = { q: '', category: 'All products' }

export const Route = createFileRoute('/')({
  validateSearch: (search: Record<string, unknown>) => ({
    q: typeof search.q === 'string' ? search.q.slice(0, 100) : '',
    category: typeof search.category === 'string' && categories.includes(search.category) ? search.category : defaults.category,
  }),
  search: { middlewares: [stripSearchParams(defaults)] },
  component: ShopPage,
})

function ShopPage() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const [basket, setBasket] = useState<Record<string, number>>({})
  const [basketOpen, setBasketOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [ready, setReady] = useState(false)
  useEffect(() => setReady(true), [])
  const basketCount = Object.values(basket).reduce((sum, quantity) => sum + quantity, 0)

  function updateQuantity(id: string, quantity: number) {
    setBasket(previous => {
      const next = { ...previous }
      if (quantity <= 0) delete next[id]
      else next[id] = Math.min(99, quantity)
      return next
    })
  }

  function addProduct(id: string) {
    setBasket(previous => ({ ...previous, [id]: Math.min(99, (previous[id] || 0) + 1) }))
  }

  return (
    <div className="min-h-screen bg-cream text-ink">
      <div className="bg-forest px-5 py-2.5 text-center text-[11px] font-medium tracking-wide text-white sm:text-xs">
        <span className="inline-flex items-center gap-2"><Leaf size={13} aria-hidden="true" /> A little fresher. A little better. Every day.</span>
      </div>

      <header className="container-shop relative flex h-[94px] items-center justify-between gap-3 border-b border-forest/10">
        <a href="#" aria-label="SuperMarket Shoping home" className="flex min-w-0 items-center gap-2.5 text-forest">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-forest text-white"><ShoppingBasket size={25} strokeWidth={1.7} /></span>
          <span className="font-display text-[17px] leading-[1.25] font-extrabold tracking-[-.6px] sm:text-xl">SuperMarket<span className="block text-[12px] font-semibold tracking-[2.3px] sm:text-[13px]">Shoping<span className="text-[#90a875]">.</span></span></span>
        </a>
        <nav aria-label="Main navigation" className="hidden items-center gap-9 text-sm font-medium md:flex">
          <a href="#shop" className="text-forest transition-colors hover:text-forest-dark">Shop fresh</a>
          <a href="#why-us" className="text-ink/75 transition-colors hover:text-forest">Why choose us</a>
          <a href="#about" className="text-ink/75 transition-colors hover:text-forest">Our story</a>
        </nav>
        <div className="flex shrink-0 items-center gap-2">
          <button type="button" onClick={() => setBasketOpen(true)} disabled={!ready} className="flex items-center gap-2 rounded-full border border-forest/20 bg-transparent px-3 py-2.5 text-sm font-semibold text-forest transition-colors hover:bg-sage disabled:opacity-60 sm:gap-3 sm:px-5" aria-label={`Open basket, ${basketCount} items`}>
            <ShoppingBasket size={19} strokeWidth={1.7} /><span className="hidden sm:inline">My basket</span><span className="flex size-5 items-center justify-center rounded-full bg-forest text-[10px] text-white" aria-live="polite">{basketCount}</span>
          </button>
          <button type="button" disabled={!ready} onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen} aria-controls="mobile-menu" aria-label={menuOpen ? 'Close navigation' : 'Open navigation'} className="rounded-full p-2 text-forest hover:bg-sage md:hidden">{menuOpen ? <X size={22} /> : <Menu size={22} />}</button>
        </div>
        {menuOpen && <nav id="mobile-menu" aria-label="Mobile navigation" className="absolute top-[84px] right-0 left-0 z-20 grid gap-1 rounded-2xl border border-forest/10 bg-cream p-3 shadow-lg md:hidden">{[['Shop fresh', '#shop'], ['Why choose us', '#why-us'], ['Our story', '#about']].map(([label, href]) => <a key={href} href={href} onClick={() => setMenuOpen(false)} className="rounded-xl p-3 text-sm font-medium text-forest hover:bg-sage">{label}</a>)}</nav>}
      </header>

      <main>
        <section className="container-shop py-6 sm:py-8" aria-labelledby="hero-title">
          <div className="relative grid items-center overflow-hidden rounded-[22px] bg-[#edf1e5] md:min-h-[492px] md:grid-cols-[1.04fr_1fr]">
            <div className="relative z-10 px-6 pt-10 pb-2 sm:px-11 sm:pt-12 md:py-14 lg:pl-14">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-forest/15 bg-white/45 px-3 py-1.5 text-[10px] font-semibold tracking-[1.1px] text-forest"><Sprout size={13} /> FRESH FINDS, EVERY DAY</div>
              <h1 id="hero-title" className="font-display text-[46px] leading-[1.12] font-extrabold tracking-[-2.2px] text-ink sm:text-[60px] lg:text-[68px]">Good food.<br />Better <span className="font-editorial font-medium italic text-forest">everyday.</span></h1>
              <p className="mt-5 max-w-[330px] text-[14px] leading-7 text-[#637160] sm:text-[15px]">Farm-fresh favorites and everyday essentials.<br className="hidden sm:block" /> A little goodness for every basket.</p>
              <a href="#shop" className="mt-7 inline-flex items-center gap-7 rounded-full bg-forest px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-forest-dark">Explore the shop <ArrowRight size={17} /></a>
              <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-[11px] font-medium text-[#506049]"><span className="flex items-center gap-1.5"><Check size={14} className="text-forest" /> Thoughtfully selected</span><span className="flex items-center gap-1.5"><Check size={14} className="text-forest" /> Everyday goodness</span></div>
            </div>
            <div className="relative flex min-w-0 items-center justify-center p-3 pt-0 sm:p-4 md:h-full md:p-0">
              <img src="https://files.monstarx.app/yysg4e2bv9/public/images/fresh-grocery-tote.webp" alt="A canvas grocery tote filled with fresh vegetables, fruit and a baguette" width="700" height="700" fetchPriority="high" className="hero-image aspect-square w-full max-w-[490px] object-cover md:scale-[1.09]" />
              <div className="absolute right-6 bottom-9 flex size-[88px] -rotate-12 flex-col items-center justify-center rounded-full border-[5px] border-[#edf1e5] bg-forest text-center text-white shadow-sm sm:right-7 sm:bottom-12 sm:size-[100px]"><Leaf size={19} strokeWidth={1.5} /><span className="mt-1 text-[9px] leading-3.5 font-semibold tracking-[1.6px]">A FRESH<br />PERSPECTIVE</span></div>
            </div>
          </div>
        </section>

        <section id="why-us" aria-label="Our fresh approach" className="container-shop grid grid-cols-2 gap-x-5 gap-y-6 border-b border-forest/10 pt-2 pb-9 md:grid-cols-4 md:gap-8 md:pt-3 md:pb-10">
          {[
            { icon: Sprout, title: 'Freshness first', text: 'The good stuff, thoughtfully picked.' },
            { icon: Heart, title: 'Everyday value', text: 'Little joys for your daily table.' },
            { icon: ShieldCheck, title: 'Quality at heart', text: 'Food you can feel good about.' },
            { icon: ShoppingBasket, title: 'Keep it simple', text: 'Your favorites, all in one place.' },
          ].map(({ icon: Icon, title, text }) => <div key={title} className="flex min-w-0 items-start gap-3"><span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#eef1e7] text-forest"><Icon size={21} strokeWidth={1.5} /></span><div className="min-w-0"><h2 className="text-[12px] font-semibold sm:text-[13px]">{title}</h2><p className="mt-1 text-[10px] leading-4 text-[#747c70] sm:text-[11px]">{text}</p></div></div>)}
        </section>

        <ProductBrowser search={search} basket={basket} ready={ready} onAdd={addProduct} onSearch={next => { void navigate({ search: previous => ({ ...previous, ...next }), resetScroll: false }) }} />

        <section id="about" className="container-shop pb-14">
          <div className="flex flex-col items-start justify-between gap-6 rounded-[20px] bg-[#f0eee3] px-7 py-8 sm:flex-row sm:items-center sm:px-10 sm:py-9">
            <div className="flex min-w-0 items-start gap-5"><span className="hidden size-14 shrink-0 items-center justify-center rounded-full border border-forest/20 text-forest sm:flex"><Leaf size={28} strokeWidth={1.2} /></span><div><p className="mb-2 text-[10px] font-semibold tracking-[1.8px] text-forest">A LITTLE ABOUT US</p><h2 className="font-display text-2xl font-bold tracking-[-.8px] sm:text-[28px]">Good food brings us together.</h2><p className="mt-2 max-w-[570px] text-sm leading-6 text-[#6a7364]">We believe the best moments start with simple ingredients. Discover a thoughtful little collection of fresh favorites for your everyday table.</p></div></div>
            <a href="#shop" className="inline-flex shrink-0 items-center gap-3 text-sm font-semibold text-forest underline decoration-forest/30 underline-offset-8 hover:decoration-forest">Find your favorites <ArrowRight size={17} /></a>
          </div>
        </section>
      </main>

      <footer className="border-t border-forest/10 bg-white/40 py-7">
        <div className="container-shop flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center"><div><p className="flex items-center gap-2 text-sm font-bold text-forest"><ShoppingBasket size={18} /> SuperMarket Shoping<span className="text-[#8ba173]">.</span></p><p className="mt-2 text-[11px] text-[#767d72]">A little fresher. A little better.</p></div><p className="max-w-[370px] text-[10px] leading-5 text-[#767d72] sm:text-right">A concept grocery shop. Prices are illustrative.<br />Your basket is a temporary shopping list, not an order.</p><a href="#" className="flex items-center gap-2 text-xs font-medium text-forest">Back to top <ArrowDown size={14} className="rotate-180" /></a></div>
      </footer>
      <BasketDrawer open={basketOpen} onClose={() => setBasketOpen(false)} basket={basket} onQuantity={updateQuantity} />
      <span className="sr-only"><Sparkles /><ChevronRight /></span>
    </div>
  )
}
