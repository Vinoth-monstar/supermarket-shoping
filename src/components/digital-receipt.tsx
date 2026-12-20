import { useState } from 'react'
import { Download, Printer, ShoppingBasket } from 'lucide-react'
import { stores } from '@/lib/catalog'
import { downloadReceipt, methodName, receiptDate, type Receipt } from '@/lib/receipt'

export function DigitalReceipt({ receipt, onPrint }: { receipt: Receipt, onPrint: () => void }) {
  const { formatPrice, receiptTitle } = stores[receipt.market]
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(false)
  async function save() {
    if (saving) return
    setSaving(true)
    setError(false)
    try {
      await downloadReceipt(receipt)
    } catch {
      setError(true)
    } finally {
      setSaving(false)
    }
  }
  return <>
    <article className="receipt-paper">
      <div className="receipt-brand"><ShoppingBasket strokeWidth={2.5} /> SuperMarket</div>
      <div className="receipt-subtitle">{receiptTitle}</div>
      <div className="receipt-meta">
        <p><span>Receipt</span><strong>{receipt.id}</strong></p>
        <p><span>Date</span><time dateTime={new Date(receipt.created).toISOString()}>{receiptDate(receipt)}</time></p>
        <p><span>Method</span><strong>{methodName(receipt.method)}</strong></p>
      </div>
      <h3>{receipt.count} {receipt.count === 1 ? 'item' : 'items'}<span>Amount</span></h3>
      <ul>{receipt.lines.map((item, index) => <li key={index}>
        <div><strong>{item.name}</strong><small>{item.unit} · {item.quantity} × {formatPrice(item.price)}</small></div>
        <div><strong>{formatPrice(item.price * item.quantity)}</strong>
          {item.regular > item.price && <small>Saved {formatPrice((item.regular - item.price) * item.quantity)}</small>}
        </div>
      </li>)}</ul>
      <div className="receipt-totals">
        <p>Before offers <span>{formatPrice(receipt.total + receipt.savings)}</span></p>
        <p>You saved <span>{formatPrice(receipt.savings)}</span></p>
        <p className="total">Demo total <strong>{formatPrice(receipt.total)}</strong></p>
      </div>
      <div className="receipt-notice"><strong>Payment successful · Preview only</strong><br />No money was charged. No order was placed.</div>
      <div className="receipt-credits">
        {receipt.market === 'in' && <a href="https://monbill.biz/" target="_blank" rel="noopener noreferrer">Explore MonBill</a>}
        <a href="https://monstarx.com/" target="_blank" rel="noopener noreferrer">Build a store with MonstarX</a>
      </div>
    </article>
    <div className="receipt-actions">
      {error && <p role="alert">The receipt couldn’t be saved. Try Print instead.</p>}
      <button className="primary" onClick={save} disabled={saving}><Download size={19} />{saving ? 'Saving…' : 'Download receipt'}</button>
      <button className="print-button" aria-label="Print receipt" title="Print receipt" onClick={() => { onPrint(); window.print() }}><Printer size={20} /></button>
    </div>
  </>
}
