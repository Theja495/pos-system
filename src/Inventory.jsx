import { useMemo, useState } from 'react';
import { ArrowDownUp, RefreshCcw } from 'lucide-react';
import * as api from './api.js';

const optionLabel = values => Object.entries(values || {}).map(([name, value]) => `${name}: ${value}`).join(' · ');

export default function Inventory({ products, movements, canAdjust, onUpdated }) {
  const [productId, setProductId] = useState('');
  const [variantId, setVariantId] = useState('');
  const [direction, setDirection] = useState('add');
  const [quantity, setQuantity] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const selected = products.find(product => String(product.id) === productId);
  const trackedProducts = useMemo(() => products.filter(product => product.track_stock), [products]);

  const submit = async event => {
    event.preventDefault();
    setBusy(true); setError(''); setNotice('');
    try {
      const delta = Number(quantity) * (direction === 'add' ? 1 : -1);
      await api.create('/inventory/adjustments', {
        product_id: Number(productId),
        variant_id: selected?.is_variant ? Number(variantId) : null,
        quantity_delta: delta,
        reason,
      });
      setNotice('Stock adjustment saved.'); setQuantity(''); setReason('');
      await onUpdated();
    } catch (exception) { setError(exception.message); }
    finally { setBusy(false); }
  };

  return <div className="inventory-page">
    {error && <div className="alert error">{error}</div>}{notice && <div className="alert success">{notice}</div>}
    <div className="inventory-summary"><div><b>{trackedProducts.length}</b><small>Products with stock control</small></div><div><b>{movements.length}</b><small>Recent stock movements</small></div><button className="action secondary" onClick={onUpdated}><RefreshCcw size={14}/> Refresh</button></div>
    <div className="inventory-layout">
      <section className="panel"><div className="panel-title"><div><h3>Adjust stock</h3><small>Record received or corrected stock with a reason.</small></div><ArrowDownUp size={18}/></div>
        {canAdjust ? <form onSubmit={submit} className="inventory-form">
          <label className="field">Product<select required value={productId} onChange={event => { setProductId(event.target.value); setVariantId(''); }}><option value="">Select a stock controlled product</option>{trackedProducts.map(product => <option key={product.id} value={product.id}>{product.name} · {product.sku}</option>)}</select></label>
          {selected?.is_variant && <label className="field">Variant<select required value={variantId} onChange={event => setVariantId(event.target.value)}><option value="">Select a variant</option>{selected.variants.map(variant => <option key={variant.id} value={variant.id}>{optionLabel(variant.option_values)} · {variant.sku} · current {variant.stock_quantity}</option>)}</select></label>}
          <div className="inventory-adjust-grid"><label className="field">Adjustment<select value={direction} onChange={event => setDirection(event.target.value)}><option value="add">Receive stock (+)</option><option value="remove">Remove stock (−)</option></select></label><label className="field">Quantity<input type="number" min="0.001" step="0.001" required value={quantity} onChange={event => setQuantity(event.target.value)}/></label></div>
          <label className="field">Reason<input required maxLength="500" value={reason} onChange={event => setReason(event.target.value)} placeholder="e.g. Supplier delivery or stock count correction"/></label>
          <button className="action primary" disabled={busy || !trackedProducts.length}>{busy ? 'Saving…' : 'Save adjustment'}</button>
          {!trackedProducts.length && <small className="muted">Turn on Stock control in a product to manage its quantity here.</small>}
        </form> : <div className="no-data">Stock adjustments are available to owners, admins and managers.</div>}
      </section>
      <section className="panel inventory-history"><div className="panel-title"><div><h3>Stock movement history</h3><small>Sales deductions and manual adjustments.</small></div></div>
        <div className="table-wrap"><table><thead><tr><th>Time</th><th>Product</th><th>Change</th><th>Balance</th><th>Reason</th><th>By</th></tr></thead><tbody>{movements.map(movement => <tr key={movement.id}><td>{new Date(movement.created_at).toLocaleString()}</td><td><b>{movement.product?.name || 'Deleted product'}</b><small className="muted">{movement.variant ? `${optionLabel(movement.variant.option_values)} · ${movement.variant.sku}` : movement.product?.sku}</small></td><td className={Number(movement.quantity_delta) < 0 ? 'quantity-negative' : 'quantity-positive'}>{Number(movement.quantity_delta) > 0 ? '+' : ''}{movement.quantity_delta}</td><td>{movement.quantity_before} → {movement.quantity_after}</td><td>{movement.sale?.receipt_number || movement.reason}</td><td>{movement.cashier?.name || '—'}</td></tr>)}</tbody></table>{!movements.length && <div className="no-data">No stock movements recorded yet.</div>}</div>
      </section>
    </div>
  </div>;
}
