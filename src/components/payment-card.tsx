import { useEffect, useRef } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, ChevronRight, CreditCard, LoaderCircle, Nfc, QrCode, ReceiptText, ShoppingBasket, ScanLine } from 'lucide-react'
import monbill from '@/brand/monbill.svg'
import type { Bill } from '@/lib/cart'
import { stores } from '@/lib/catalog'
import { methodName, type PaymentMethod, type Receipt } from '@/lib/receipt'

function UpiMark() {
  return <svg aria-hidden="true" className="upi-mark" viewBox="0 0 76 36">
    <path d="M7 6 2 25q-1 5 4 5h11q5 0 6-5l5-19h-5l-5 19H7l5-19zm25 0-6 24h5l2-8h13q4 0 5-4l2-8q1-4-4-4zm4 5h12l-2 6H34zm20-5-6 24h5l6-24z" fill="#494c52" />
    <path d="m67 2 9 16-17 16z" fill="#16874c" />
    <path d="m62 2 9 16-17 16z" fill="#e88123" />
  </svg>
}

type Props = {
  bill: Bill
  method: PaymentMethod | null
  processing: boolean
  paid: Receipt | null
  onChoose: (method: PaymentMethod | null) => void
  onReview: () => void
  onPay: () => void
  onReceipt: () => void
  onExit: () => void
}

function CounterBill({ bill, onReview }: Pick<Props, 'bill' | 'onReview'>) {
  const { byId, formatPrice } = stores[bill.market]
  const lines = Object.entries(bill.basket)
  return <div className="counter-bill">
    <button className="review-link" onClick={onReview}>
      <ReceiptText size={17} /> Review bill · {bill.count} {bill.count === 1 ? 'item' : 'items'} <ChevronRight size={15} />
    </button>
    <ul>{lines.slice(0, 3).map(([id, qty]) => (
      <li key={id}>
        <span>{byId[id].name}</span><span>× {qty}{byId[id].packSize ? (qty === 1 ? ' pack' : ' packs') : ''}</span><strong>{formatPrice(byId[id].price * qty)}</strong>
      </li>
    ))}
    {lines.length > 3 && <li>+ {lines.length - 3} more {lines.length === 4 ? 'product' : 'products'}</li>}
    </ul>
    <div className="counter-total">Total to pay <strong>{formatPrice(bill.total)}</strong></div>
  </div>
}

export function PaymentCard({ bill, method, processing, paid, onChoose, onReview, onPay, onReceipt, onExit }: Props) {
  const title = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    title.current?.focus({ preventScroll: true })
  }, [method, paid])

  const { formatPrice, qrMethod } = stores[bill.market]
  const malaysia = bill.market === 'my'
  const qrMark = malaysia ? <QrCode className="duitnow-mark" size={30} /> : <UpiMark />
  const paymentTitle = method ? method + ' payment' : 'Payment method'
  return <section aria-labelledby="payment-heading" className={'payment-card' + (paid ? ' complete' : '')}>
    <div className="counter-brand">
      {malaysia ? <strong className="express-title"><ShoppingBasket size={23} /> Kaunter Ekspres</strong>
        : <img src={monbill} alt="MonBill" width="130" height="25" />}
      <span className="demo-flag">Demo</span>
    </div>
    {paid ? <>
      <div className="success-seal"><Check strokeWidth={3} /></div>
      <h2 id="payment-heading" tabIndex={-1} ref={title}>Payment successful</h2>
      <p className="payment-result">{formatPrice(paid.total)} · {methodName(paid.method)}</p>
      <p className="preview-copy">{malaysia ? 'Terima kasih!' : 'Demo complete.'} No money was charged.</p>
      <button className="primary" onClick={onExit}>Exit store <ArrowRight size={20} /></button>
      <button className="receipt-link" onClick={onReceipt}><ReceiptText size={17} /> View receipt</button>
      {!malaysia && <a className="explore-pos" href="https://monbill.biz/#checkout-demo" target="_blank" rel="noopener noreferrer">
        Explore MonBill POS <ArrowUpRight size={16} />
      </a>}
    </> : <>
      {!method && <CounterBill bill={bill} onReview={onReview} />}
      <div className="payment-heading">
        {method && <button aria-label="Back to payment methods" className="method-back" disabled={processing} onClick={() => onChoose(null)}><ArrowLeft size={19} /></button>}
        <h2 id="payment-heading" ref={title} tabIndex={-1}>{paymentTitle}</h2>
      </div>
      {!method ? <>
        <div className="payment-choices">
          <button aria-label={'Pay with ' + qrMethod} onClick={() => onChoose(qrMethod)}>
            <span className="payment-logo">{qrMark}</span>
            <span>{qrMethod}<small>{malaysia ? 'Preview the QR code' : 'Preview the UPI QR'}</small></span><ChevronRight />
          </button>
          <button aria-label="Pay by debit or credit card" onClick={() => onChoose('Card')}>
            <span className="payment-logo"><CreditCard size={30} /></span>
            <span>Debit or credit card<small>Tap a demo card</small></span><ChevronRight />
          </button>
        </div>
        <p className="preview-copy">No money will be charged.</p>
      </> : <>
        {method === qrMethod ? <div className="upi-request">
          <div className="request-icon"><ScanLine size={25} /></div>
          <div><strong>SuperMarket</strong><small>Demo only · No scan needed</small></div>
          {qrMark}
        </div> : <div className="demo-card" aria-label="Demo contactless card ending in 4242">
          <div><strong>Demo card</strong><Nfc size={22} /></div>
          <div><i className="card-chip" /><span>•••• 4242</span></div>
        </div>}
        <p className="preview-copy">No money will be charged.</p>
        <button className="primary" disabled={processing} onClick={onPay}>
          {processing ? <><LoaderCircle className="pay-spin" size={20} /> Processing…</>
            : <>{method === qrMethod ? 'Confirm demo payment' : 'Tap card to pay'} {formatPrice(bill.total)}</>}
        </button>
      </>}
    </>}
  </section>
}
