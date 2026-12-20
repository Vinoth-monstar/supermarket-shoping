import { type Dispatch, type SetStateAction, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react'
import { createFileRoute, stripSearchParams } from '@tanstack/react-router'
import { Apple, ArrowLeft, ArrowRight, Carrot, ChevronDown, ChevronLeft, ChevronRight, ChevronsUp, Coffee, Cookie, CookingPot, Croissant, CupSoda, Map, Milk, Minus, Navigation, Plus, ReceiptText, Search, ShoppingBasket, ShoppingCart, SkipForward, Soup, Tag, Volume2, VolumeX, Wheat, X } from 'lucide-react'
import { ProductBrowser, ProductImage, Price } from '@/components/product-browser'
import { billFor, changeQuantity, emptyCart, removeUnit, type Cart, type Unit } from '@/lib/cart'
import { DigitalReceipt } from '@/components/digital-receipt'
import { PaymentCard } from '@/components/payment-card'
import monstarx from '@/brand/monstarx.svg'
import { demoReceipt, readReceipt, rememberReceipt, type PaymentMethod, type Receipt } from '@/lib/receipt'
import { BasketDrawer } from '@/components/basket-drawer'
import { categories, offer, productLabel, stores, type Product, type Market } from '@/lib/catalog'
import { groceryImages } from '@/market/groceries'
import { createStoreAudio } from '@/market/audio'
import type { MarketView } from '@/market/scene'

type Stage = 'entrance' | 'entering' | 'shopping' | 'walking' | 'returning' | 'billing' | 'success' | 'exiting' | 'outside'
const defaults = { q: '', category: 'All products' }
export const Route = createFileRoute('/')({
  validateSearch: (search: Record<string, unknown>) => ({
    market: search.market === 'my' ? 'my' as const : 'in' as const,
    q: typeof search.q === 'string' ? search.q.slice(0, 100) : '',
    category: typeof search.category === 'string' && categories.includes(search.category) ? search.category : defaults.category,
  }),
  search: { middlewares: [stripSearchParams(defaults)] },
  component: ShopPage,
})

const titles = { search: 'Find groceries', deals: 'Store deals', cart: 'Your trolley', aisles: 'Aisles', checkout: 'Your bill', receipt: 'Digital receipt' }
const departments = [
  ['apples', Apple], ['tomato', Carrot], ['milk', Milk], ['maaza', CupSoda], ['tata-tea', Coffee],
  ['atta', Wheat], ['haldi', Soup], ['lays', Cookie], ['maggi', CookingPot], ['wheat-bread', Croissant],
] as const

function ShopPage() {
  const { market } = Route.useSearch()
  const india = useState(emptyCart)
  const malaysia = useState(emptyCart)
  // Changing store resets the 3D scene and checkout, keeping each trolley intact.
  return <Shop key={market} market={market} cartState={market === 'my' ? malaysia : india} />
}

function Shop({ market, cartState }: { market: Market, cartState: [Cart, Dispatch<SetStateAction<Cart>>] }) {
  const store = stores[market]
  const { byId, products, formatPrice, counter } = store
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const tooltip = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const handle = useRef<HTMLButtonElement>(null)
  const view = useRef<MarketView | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'fallback'>('loading')
  const [retry, setRetry] = useState(0)
  const [panel, setPanel] = useState<keyof typeof titles | null>(search.q || search.category !== defaults.category ? 'search' : null)
  const [selected, setSelected] = useState<string | null>('apples')
  const [atEntry, setAtEntry] = useState(true)
  const [cart, setCart] = cartState
  const [audio] = useState(createStoreAudio)
  const [soundOn, setSoundOn] = useState(true)
  const previousUnits = useRef(cart.units)
  const [shelfNotice, setShelfNotice] = useState<{ message: string } | null>(null)
  const [removal, setRemoval] = useState<{ unit: Unit, before: Cart, after: Cart } | null>(null)
  const [showTapHint, setShowTapHint] = useState(false)
  const hinted = useRef(false)
  const [stage, setStage] = useState<Stage>(panel || cart.units.length ? 'shopping' : 'entrance')
  const previousStage = useRef(stage)
  const [method, setMethod] = useState<PaymentMethod | null>(null)
  const [pending, setPending] = useState<Receipt | null>(null)
  const [lastReceipt, setLastReceipt] = useState<Receipt | null>(null)
  const paid = stage === 'success' || stage === 'exiting' || stage === 'outside' ? lastReceipt : null
  const atDoor = stage === 'entrance' || stage === 'entering'
  const crossing = stage === 'entering' || stage === 'exiting' || stage === 'returning'
  const atDoorOnMount = useEffectEvent(() => atDoor)
  const takeFromScene = useEffectEvent(() => takeTrolley())
  const bill = useMemo(() => billFor(cart.units, market), [cart, market])
  const { basket, count, total } = bill
  const product = products.find(item => item.id === selected)
  const neighbours = product ? products.filter(p => p.category === product.category) : []
  const quantity = product ? basket[product.id] || 0 : 0
  const canUndo = removal && removal.after === cart && !panel && !pending && (stage === 'shopping' || stage === 'billing')

  useEffect(() => audio.mount(setSoundOn), [audio])

  useEffect(() => {
    if (stage === previousStage.current) return
    previousStage.current = stage
    if (stage === 'billing') audio.scan(count)
    if (stage === 'success') audio.success()
  }, [stage, count, audio])

  // The scene tracks where each physical unit came from, including duplicates.
  const addFromShelf = useEffectEvent((id: string) => {
    if (panel || pending || stage !== 'shopping') return null
    const next = changeQuantity(cart, id)
    const item = byId[id]
    if (next === cart) {
      setShelfNotice({ message: 'Limit of 99 reached for ' + item.name })
      return null
    }
    setCart(next)
    setShelfNotice({ message: 'Added ' + productLabel(item) + ' · ' + formatPrice(item.price) })
    return next.units[next.units.length - 1]
  })

  useEffect(() => {
    if (!shelfNotice) return
    if (panel || stage !== 'shopping') return setShelfNotice(null)
    const timer = window.setTimeout(() => setShelfNotice(null), 1800)
    return () => window.clearTimeout(timer)
  }, [shelfNotice, stage, panel])

  const removeFromTrolley = useEffectEvent((unit: Unit) => {
    if (panel || pending || (stage !== 'shopping' && stage !== 'billing')) return false
    const after = removeUnit(cart, unit.key)
    if (after === cart) return false
    setMethod(null)
    setCart(after)
    setShelfNotice(null)
    setRemoval({ unit, before: cart, after })
    setShowTapHint(false)
    return true
  })

  useEffect(() => {
    if (!removal) return
    if (!canUndo) return setRemoval(null)
    const timer = window.setTimeout(() => setRemoval(null), 5000)
    return () => window.clearTimeout(timer)
  }, [removal, canUndo])

  useEffect(() => {
    if (hinted.current || !count || panel || stage !== 'shopping' || status !== 'ready') return
    hinted.current = true
    if (window.matchMedia('(pointer: coarse)').matches) setShowTapHint(true)
  }, [count, panel, stage, status])
  useEffect(() => {
    if (!showTapHint) return
    const timer = window.setTimeout(() => setShowTapHint(false), 3500)
    return () => window.clearTimeout(timer)
  }, [showTapHint])

  useEffect(() => {
    setLastReceipt(readReceipt(market))
  }, [market])

  useEffect(() => {
    if (!pending) return
    // Only the explicit demo confirmation starts this animation. No provider
    // requests, payment credentials or real order records are involved.
    const timer = window.setTimeout(() => {
      rememberReceipt(pending)
      setLastReceipt(pending)
      setCart(previous => ({ ...previous, units: [] }))
      setStage('success')
      setMethod(null)
      setPending(null)
    }, 950)
    return () => window.clearTimeout(timer)
  }, [pending, setCart])

  useEffect(() => {
    let cancelled = false
    const el = canvas.current!
    const main = el.closest('main')!
    function fail() {
      if (cancelled) return
      audio.roll(0)
      setStatus('fallback')
      setStage(stage => {
        if (stage === 'walking') return 'billing'
        if (stage === 'exiting') return 'outside'
        if (stage === 'entrance' || stage === 'entering' || stage === 'returning') return 'shopping'
        return stage
      })
    }
    Promise.all([import('@/market/scene'), groceryImages(market)]).then(([{ startMarket }, images]) => {
      if (cancelled) return
      images.forEach((image, i) => main.style.setProperty('--packs' + i, 'url(' + image + ')'))
      return startMarket(el, handle.current!, tooltip.current!, addFromShelf, () => {
        setAtEntry(false)
        setSelected(null)
      }, fail, removeFromTrolley, store, images, audio, atDoorOnMount(), takeFromScene)
    }).then(instance => {
      if (!instance) return
      if (cancelled) return instance.dispose()
      view.current = instance
      setStatus('ready')
    }).catch(error => {
      console.error('3D store could not start', error)
      fail()
    })
    return () => {
      cancelled = true
      view.current?.dispose()
      view.current = null
    }
  }, [retry, market, store, audio])

  useEffect(() => {
    const element = dialog.current!
    if (panel && !element.open) {
      element.scrollTop = 0
      element.showModal()
      if (panel === 'search') element.querySelector('input')?.focus()
    }
    if (!panel && element.open) element.close()
    view.current?.pause(Boolean(panel || pending))
  }, [panel, status, pending])

  useEffect(() => {
    // Compare committed units so an undo, a restored country basket and
    // payment clearing the trolley don't replay unrelated shopping sounds.
    const before = previousUnits.current
    const units = cart.units
    previousUnits.current = units
    const added = units.length > before.length ? units.find((unit, i) => unit !== before[i]) : undefined
    if (!paid && units.length < before.length) audio.lift()
    const animated = status === 'ready' && view.current && !panel
    if (added && !animated) audio.land(byId[added.id])
    if (status === 'ready') view.current?.updateCart(units, bill, paid, method, animated ? added : undefined)
  }, [cart, bill, paid, method, status, panel, audio, byId])

  function updateQuantity(id: string, value?: number) {
    setCart(previous => changeQuantity(previous, id, value))
  }
  function add(id: string) {
    updateQuantity(id)
  }
  function takeTrolley() {
    if (!view.current || stage !== 'entrance' || status !== 'ready') return
    setStage('entering')
    setSelected('apples')
    setAtEntry(true)
    view.current.enter(() => setStage('shopping'))
  }
  function exitStore() {
    if (stage !== 'success') return
    if (!view.current || status !== 'ready') return setStage('outside')
    setStage('exiting')
    view.current.leave(() => setStage('outside'))
  }
  function restart() {
    if (status !== 'ready' || !view.current) return visit('entrance')
    closePanel()
    setMethod(null)
    setStage('entrance')
    view.current.resetEntrance()
  }
  function checkout() {
    if (!count) return setPanel('cart')
    closePanel()
    setMethod(null)
    if (!view.current || status !== 'ready') return setStage('billing')
    setStage('walking')
    view.current.checkout(() => setStage('billing'))
  }
  function pay() {
    if (!method || pending || !bill.count || stage !== 'billing') return
    setPending(demoReceipt(bill, method))
  }
  function resume() {
    setMethod(null)
    if (!view.current || status !== 'ready') return setStage('shopping')
    setStage('returning')
    view.current.resumeShopping(() => {
      setStage('shopping')
      canvas.current?.focus({ preventScroll: true })
    })
  }
  useEffect(() => {
    if ((stage !== 'walking' && stage !== 'billing') || panel || pending) return
    const back = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      if (method) setMethod(null)
      else resume()
    }
    window.addEventListener('keydown', back)
    return () => window.removeEventListener('keydown', back)
  }, [stage, panel, method, pending, paid])

  function closePanel() {
    if (panel === 'search' || panel === 'deals') void navigate({ search: { ...defaults, market }, replace: true })
    setPanel(null)
  }
  function visit(id: string) {
    if (pending || crossing) return
    closePanel()
    setMethod(null)
    setStage('shopping')
    setAtEntry(id === 'entrance')
    setSelected(id === 'entrance' ? 'apples' : id)
    view.current?.go(id)
  }
  function choose(item: Product) {
    visit(item.id)
  }
  function adjacent(offset: number) {
    if (!product) return
    const index = neighbours.indexOf(product)
    choose(neighbours[(index + offset + neighbours.length) % neighbours.length])
  }

  return <main className="store">
    <header className={'topbar' + (atDoor || stage === 'outside' || crossing ? ' doorbar' : '')} inert={!!pending}>
      <button className="brand" aria-label="SuperMarket entrance" disabled={crossing} onClick={() => {
        if (stage === 'outside') restart()
        else if (stage === 'success') exitStore()
        else if (stage === 'entrance') takeTrolley()
        else visit('entrance')
      }}>
        <ShoppingBasket strokeWidth={2.4} /><span>SuperMarket</span>
      </button>
      <a className="builder-credit" href="https://monstarx.com/" target="_blank" rel="noopener noreferrer">
        Built with <img src={monstarx} alt="MonstarX" width="89" height="24" />
      </a>
      <button className="sound-toggle" aria-label="Store sounds" aria-pressed={soundOn}
        title={soundOn ? 'Mute store sounds' : 'Enable store sounds'} onClick={() => setSoundOn(audio.toggle())}>
        {soundOn ? <Volume2 /> : <VolumeX />}
      </button>
      <label className="store-selector">
        <span aria-hidden="true">{store.flag}</span><b>{store.name}</b><ChevronDown size={15} />
        <select aria-label="Store country" value={market}
          onChange={event => void navigate({ search: { ...defaults, market: event.target.value as Market } })}>
          {Object.values(stores).map(country =>
            <option key={country.market} value={country.market}>{country.flag} {country.name} · {country.currency}</option>
          )}
        </select>
      </label>
      {atDoor || stage === 'returning' ? null : paid ? <button className="cart paid-header" onClick={() => setPanel('receipt')}>
        <ReceiptText /> Digital receipt
      </button> : <>
      <button className="search-trigger" aria-label="Search groceries" onClick={() => setPanel('search')}>
        <Search /><span>Search groceries</span>
      </button>
      <button className="deals" aria-label="Deals" onClick={() => setPanel('deals')}><Tag /><span>Deals</span></button>
      <button className="cart" aria-label={'Open trolley, ' + count + (count === 1 ? ' item, ' : ' items, ') + formatPrice(total)} onClick={() => setPanel(stage === 'billing' ? 'checkout' : 'cart')}>
        <ShoppingCart /><span aria-live="polite">{count}<span className="items"> {count === 1 ? 'item' : 'items'}</span> · {formatPrice(total)}</span>
      </button>
      </>}
    </header>

    <section className={'viewport' + (stage === 'billing' || stage === 'success' ? ' at-register' : '')} aria-label="Interactive supermarket">
      <canvas ref={canvas} key={retry} tabIndex={atDoor || paid ? -1 : 0} aria-label={atDoor ? 'SuperMarket entrance. Take a trolley to enter.' : stage === 'exiting' || stage === 'outside' ? 'SuperMarket exit' : stage === 'shopping' ? '3D supermarket. Hold the trolley handle and drag sideways to steer. Drag elsewhere to look, tap the floor to walk, tap a shelf product to add one, tap a trolley item to remove one. Use arrow keys or WASD to move.' : '3D express billing · ' + counter} />
      <button ref={handle} className="trolley-grip" type="button" hidden={stage !== 'shopping' || status !== 'ready'}
        aria-label="Hold to push" aria-pressed="false" aria-describedby="push-instructions">
        <span className="grip-guide" aria-hidden="true">
          <ChevronLeft className="turn-left" />
          <span className="push-idle"><ChevronsUp />Hold to push</span>
          <span className="push-active">Drag to steer</span>
          <span className="push-blocked">Steer to turn</span>
          <ChevronRight className="turn-right" />
        </span>
      </button>
      <span className="sr-only" id="push-instructions">Hold the green handle and slide left or right to steer. Release to stop. With the handle focused, hold Space and steer with the arrow keys.</span>
      <div ref={tooltip} hidden className="shelf-hint" aria-hidden="true" />
      {canUndo && <div className="trolley-message">
        <span role="status">Removed 1 × {productLabel(byId[removal.unit.id])}</span>
        <button onClick={() => { setMethod(null); setCart(removal.before); setRemoval(null) }}>Undo</button>
      </div>}
      {stage === 'shopping' && (shelfNotice || (showTapHint && count > 0)) && <div className="trolley-message hint" role="status">
        {shelfNotice?.message ?? 'Tap a trolley item to put it back'}
      </div>}
      {status === 'loading' && <div role="status" className="loading"><ShoppingBasket size={42} />Opening the store…</div>}
      {status === 'fallback' && stage === 'shopping' && <div className="loading">
        <ShoppingBasket size={42} />
        <h2>3D view unavailable</h2>
        <button className="primary" onClick={() => setPanel('search')}>Browse groceries</button>
        <button onClick={() => { setStatus('loading'); setRetry(n => n + 1) }}>Try 3D again</button>
      </div>}

      {stage === 'shopping' && product && status !== 'loading' && <article className={'product-card' + (atEntry && status === 'ready' ? ' initial' : '')}>
        <button className="dismiss" aria-label="Close product" onClick={() => { setSelected(null); view.current?.clearSelection() }}><X size={16} /></button>
        {!atEntry && <div className="shelf-nav">
          <button aria-label="Previous product" onClick={() => adjacent(-1)}><ChevronLeft size={17} /></button>
          <span>{product.category} · {neighbours.indexOf(product) + 1}/{neighbours.length}</span>
          <button aria-label="Next product" onClick={() => adjacent(1)}><ChevronRight size={17} /></button>
        </div>}
        <div className="product-info">
          <ProductImage product={product} />
          <div className="details">
            <h1>{product.name}</h1>
            <small>{product.unit} {product.original && <b className="offer">{offer(product)}</b>}</small>
            <Price product={product} />
          </div>
        </div>
        {quantity ? <div className="stepper">
          <button aria-label={'Decrease ' + product.name} onClick={() => updateQuantity(product.id, quantity - 1)}><Minus size={20} /></button>
          <span aria-live="polite">{quantity}{product.packSize ? (quantity === 1 ? ' pack' : ' packs') : ''} in trolley</span>
          <button aria-label={'Increase ' + product.name} disabled={quantity >= 99} onClick={() => add(product.id)}><Plus size={20} /></button>
        </div> : <button className="primary" onClick={() => add(product.id)}>{product.packSize ? 'Add 1 pack' : 'Add to trolley'} <Plus size={21} /></button>}
      </article>}
      {stage === 'entrance' ? status === 'ready' && <button className="journey-action" onClick={takeTrolley}>
        <ShoppingCart /> Take a trolley <ArrowRight strokeWidth={2.6} />
      </button> : crossing ? <>
        <div className="walk-status" role="status">{stage === 'entering' ? 'Entering the store…' : stage === 'returning' ? 'Returning to the aisle…' : 'Leaving the store…'}</div>
        <button className="checkout floating" onClick={() => view.current?.skipWalk()}>Skip walk <SkipForward /></button>
      </> : stage === 'outside' ? <div className="departure">
        <div role="status">
          <strong>Shopping complete</strong>
          {paid && <span>{paid.count} {paid.count === 1 ? 'item' : 'items'} · {formatPrice(paid.total)}</span>}
        </div>
        <button className="journey-action" onClick={restart}><ShoppingBasket /> Shop again <ArrowRight /></button>
      </div> : stage === 'shopping' ? <>
        <button className="aisles floating" onClick={() => setPanel('aisles')}><Map /> Aisles</button>
        <button className="checkout floating" disabled={status === 'loading'} onClick={checkout}>Checkout <ArrowRight strokeWidth={2.5} /></button>
      </> : <>
        {!paid && <button className="aisles floating return" disabled={!!pending} onClick={resume}><ArrowLeft /><span>Back to aisle</span></button>}
        {stage === 'walking' ? <>
          <div className="walk-status" role="status">Heading to {counter}…</div>
          <button className="checkout floating" onClick={() => view.current?.skipWalk()}>Skip walk <SkipForward /></button>
        </> : <>
          {!paid && <output className="sr-only" aria-live="polite">{counter}. {count} {count === 1 ? 'item' : 'items'}. Total {formatPrice(total)}. You save {formatPrice(bill.savings)}.</output>}
          {paid || count ? <PaymentCard bill={bill} method={method} processing={!!pending} paid={paid}
            onChoose={setMethod} onPay={pay} onExit={exitStore} onReview={() => setPanel('checkout')} onReceipt={() => setPanel('receipt')} />
            : !canUndo && <div className="walk-status" role="status">Your trolley is empty.</div>}
        </>}
      </>}
    </section>

    <dialog className={panel === 'receipt' ? 'receipt-dialog' : undefined} ref={dialog} aria-labelledby="panel-title" onCancel={event => { event.preventDefault(); closePanel() }}
      onClick={e => { if (e.target === e.currentTarget) closePanel() }}>
      {panel && <div className="drawer">
        <header><h2 id="panel-title">{panel === 'checkout' && market === 'in' ? 'MonBill · Your bill' : titles[panel]}</h2><button aria-label="Close panel" onClick={closePanel}><X /></button></header>
        {panel === 'receipt' && lastReceipt && <DigitalReceipt receipt={lastReceipt} onPrint={() => audio.print()} />}
        {panel === 'cart' && lastReceipt && <button className="previous-receipt" onClick={() => {
          dialog.current?.scrollTo(0, 0)
          setPanel('receipt')
        }}><ReceiptText size={18} /> Last receipt <ChevronRight size={17} /></button>}
        {panel === 'aisles' && <>
          <div className="destinations">
            {departments.map(([id, Icon]) =>
              <button key={id} onClick={() => visit(id)}><Icon />{byId[id].category}<ChevronRight size={19} /></button>
            )}
            <button onClick={() => visit('entrance')}><Navigation />Back to entrance<ChevronRight size={19} /></button>
          </div>
          <div className="instructions">
            <p><strong>Hold the green handle</strong> to push. Slide left or right to steer and release to stop.</p>
            <p>Swipe elsewhere to look around, or tap the floor to walk. Use the arrow keys or WASD on a keyboard.</p>
            <p>Tap a product to add it. Tap it in the trolley to return it. Each fruit or vegetable tray is one fixed-price pack.</p>
          </div>
        </>}
        {(panel === 'cart' || panel === 'checkout') && <BasketDrawer
          bill={bill} review={panel === 'checkout'} atCounter={stage === 'billing'} onClose={() => { setMethod(null); closePanel() }}
          onCheckout={stage === 'shopping' && status !== 'loading' ? checkout : undefined}
          onQuantity={updateQuantity} />}
        {(panel === 'search' || panel === 'deals') && <ProductBrowser store={store} query={search.q} category={search.category} deals={panel === 'deals'} basket={basket}
          onSearch={(q, category) => void navigate({ search: { q, category, market }, replace: true })}
          onSelect={choose} onAdd={add} />}
      </div>}
    </dialog>
  </main>
}
