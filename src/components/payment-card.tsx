import { useEffect, useRef } from 'react'
import { ArrowLeft, Check, ChevronRight, CreditCard, LoaderCircle, Nfc, ReceiptText, Smartphone } from 'lucide-react'
import { formatPrice } from '@/lib/catalog'
import { methodName, type PaymentMethod, type Receipt } from '@/lib/receipt'

function UpiMark() {
  return <svg aria-hidden="true" className="upi-mark" viewBox="0 0 76 36">
    <path d="M7 6 2 25q-1 5 4 5h11q5 0 6-5l5-19h-5l-5 19H7l5-19zm25 0-6 24h5l2-8h13q4 0 5-4l2-8q1-4-4-4zm4 5h12l-2 6H34zm20-5-6 24h5l6-24z" fill="#494c52" />
    <path d="m67 2 9 16-17 16z" fill="#16874c" />
    <path d="m62 2 9 16-17 16z" fill="#e88123" />
  </svg>
}

type Props = {
  amount: number
  method: PaymentMethod | null
  processing: boolean
  paid: Receipt | null
  onChoose: (method: PaymentMethod | null) => void
  onReview: () => void
  onPay: () => void
  onReceipt: () => void
}

export function PaymentCard({ amount, method, processing, paid, onChoose, onReview, onPay, onReceipt }: Props) {
  const title = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    title.current?.focus({ preventScroll: true })
  }, [method, paid])

  const paymentTitle = method === 'UPI' ? 'UPI payment' : method === 'Card' ? 'Card payment' : 'Payment method'
  return <section aria-labelledby="payment-heading" className={'payment-card' + (paid ? ' complete' : '')}>
    {paid ? <>
      <div className="success-seal"><Check strokeWidth={3} /></div>
      <h2 id="payment-heading" tabIndex={-1} ref={title}>Payment successful</h2>
      <p className="payment-result">{formatPrice(paid.total)} · {methodName(paid.method)}</p>
      <p className="preview-copy">Demo complete. No money was charged.</p>
      <button className="primary" onClick={onReceipt}><ReceiptText size={19} /> View receipt</button>
    </> : <>
      <div className="payment-heading">
        {method && <button aria-label="Back to payment methods" className="method-back" disabled={processing} onClick={() => onChoose(null)}><ArrowLeft size={19} /></button>}
        <h2 id="payment-heading" ref={title} tabIndex={-1}>{paymentTitle}</h2>
        <span className="demo-flag">Demo</span>
      </div>
      {!method ? <>
        <button className="review-link" onClick={onReview}><ReceiptText size={17} /> Review bill <ChevronRight size={15} /></button>
        <div className="payment-choices">
          <button aria-label="Pay with UPI" onClick={() => onChoose('UPI')}>
            <span className="payment-logo"><UpiMark /></span>
            <span>UPI<small>Approve a demo request</small></span><ChevronRight />
          </button>
          <button aria-label="Pay by debit or credit card" onClick={() => onChoose('Card')}>
            <span className="payment-logo"><CreditCard size={30} /></span>
            <span>Debit or credit card<small>Tap a demo card</small></span><ChevronRight />
          </button>
        </div>
        <p className="preview-copy">No money will be charged.</p>
      </> : <>
        {method === 'UPI' ? <div className="upi-request">
          <div className="request-icon"><Smartphone size={25} /></div>
          <div><strong>SuperMarket</strong><small>Demo payment request</small></div>
          <UpiMark />
        </div> : <div className="demo-card" aria-label="Demo contactless card ending in 4242">
          <div><strong>Demo card</strong><Nfc size={22} /></div>
          <div><i className="card-chip" /><span>•••• 4242</span></div>
        </div>}
        <p className="preview-copy">No money will be charged.</p>
        <button className="primary" disabled={processing} onClick={onPay}>
          {processing ? <><LoaderCircle className="pay-spin" size={20} /> Processing…</>
            : <>{method === 'UPI' ? 'Approve' : 'Tap card to pay'} {formatPrice(amount)}</>}
        </button>
      </>}
    </>}
  </section>
}
