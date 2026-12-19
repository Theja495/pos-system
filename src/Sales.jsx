import { useMemo, useState } from 'react';
import { Minus, Plus, Search, ShoppingCart, Trash2 } from 'lucide-react';
import * as api from './api.js';

const money = value => `Rs. ${Number(value || 0).toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const optionLabel = values => Object.entries(values || {}).map(([name, value]) => `${name}: ${value}`).join(' · ');

export default function Sales({ products, customers, sales, onCompleted }) {
  const [query, setQuery] = useState('');
  const [cart, setCart] = useState([]);
  const [customerId, setCustomerId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [tendered, setTendered] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState('');
  const [customerForm, setCustomerForm] = useState(false);
  const [customerDraft, setCustomerDraft] = useState({ name: '', phone: '', email: '' });
  const total = useMemo(() => cart.reduce((sum, line) => sum + Number(line.price) * Number(line.quantity), 0), [cart]);
  const filtered = useMemo(() => products.filter(product => product.is_active && [product.name, product.sku, product.barcode].join(' ').toLowerCase().includes(query.toLowerCase())), [products, query]);

  const add = (product, variant = null) => {
    const key = `${product.id}:${variant?.id || 0}`;
    setCart(current => {
      const existing = current.find(line => line.key === key);
      if (existing) return current.map(line => line.key === key ? { ...line, quantity: Math.round((line.quantity + 1) * 1000) / 1000 } : line);
      return [...current, {
        key, product_id: product.id, variant_id: variant?.id || null,
        name: product.name, sku: variant?.sku || product.sku,
        options: variant?.option_values || null,
        price: variant?.selling_price ?? product.selling_price,
        quantity: 1,
        tracked: product.track_stock,
        stock: variant?.stock_quantity ?? product.stock_quantity,
      }];
    });
    setError('');
    setReceipt('');
  };

  const changeQuantity = (key, amount) => setCart(current => current
    .map(line => line.key === key ? { ...line, quantity: Math.max(0, Math.round((line.quantity + amount) * 1000) / 1000) } : line)
    .filter(line => line.quantity > 0));

  const saveCustomer = async event => { event.preventDefault(); setSaving(true); setError(''); try { const customer = await api.create('/customers', customerDraft); setCustomerId(String(customer.id)); setCustomerDraft({ name: '', phone: '', email: '' }); setCustomerForm(false); await onCompleted(); } catch (exception) { setError(exception.message); } finally { setSaving(false); } };\n\n  const checkout = async event => {
    event.preventDefault();
    if (!cart.length) return;
    setSaving(true); setError(''); setReceipt('');
    try {
      const sale = await api.create('/sales', {
        customer_id: customerId ? Number(customerId) : null,
        payment_method: paymentMethod,
        amount_tendered: paymentMethod === 'cash' && tendered !== '' ? Number(tendered) : undefined,
        items: cart.map(line => ({ product_id: line.product_id, variant_id: line.variant_id, quantity: line.quantity })),
      });
      setReceipt(`Sale complete · ${sale.receipt_number} · ${money(sale.change_due)} change`);
      setCart([]); setCustomerId(''); setTendered('');
      await onCompleted();
    } catch (exception) { setError(exception.message); }
    finally { setSaving(false); }
  };

  return <div className="sales-page">
    {error && <div className="alert error">{error}</div>}
    {receipt && <div className="alert success">{receipt}</div>}
    <div className="sales-layout">
      <section className="panel sales-products">
        <div className="panel-title"><div><h3>Products</h3><small>Add items to the current sale.</small></div><label className="sales-search"><Search size={15}/><input placeholder="Search products or SKU" value={query} onChange={event => setQuery(event.target.value)}/></label></div>
        <div className="sales-product-list">
          {filtered.map(product => <article className="sales-product" key={product.id}>
            <div className="sales-product-heading"><div><b>{product.name}</b><small>{product.is_variant ? 'Choose a variant below' : `SKU ${product.sku} · ${money(product.selling_price)}`}</small></div>{product.track_stock && <span className="stock-note">Stock {product.is_variant ? product.variants.reduce((sum, variant) => sum + Number(variant.stock_quantity || 0), 0) : product.stock_quantity}</span>}</div>
            {product.is_variant ? <div className="variant-picks">{product.variants.filter(variant => variant.is_active).map(variant => <button type="button" className="variant-pick" key={variant.id} onClick={() => add(product, variant)} disabled={product.track_stock && Number(variant.stock_quantity) <= 0}><span>{optionLabel(variant.option_values) || variant.sku}</span><b>{money(variant.selling_price)}</b></button>)}</div> : <button type="button" className="add-product" onClick={() => add(product)}><Plus size={15}/> Add to sale</button>}
          </article>)}
          {!filtered.length && <div className="no-data">No active products found.</div>}
        </div>
      </section>

      <form className="panel checkout-panel" onSubmit={checkout}>
        <h3><ShoppingCart size={16}/> Current sale <span>{cart.length} lines</span></h3>
        <div className="cart-lines">
          {cart.map(line => <div className="checkout-line" key={line.key}>
            <div className="checkout-line-title"><b>{line.name}</b><small>{line.sku}{line.options ? ` · ${optionLabel(line.options)}` : ''}</small></div>
            <div className="checkout-line-controls"><b>{money(Number(line.price) * line.quantity)}</b><div><button type="button" aria-label="Decrease quantity" onClick={() => changeQuantity(line.key, -1)}><Minus size={13}/></button><span>{line.quantity}</span><button type="button" aria-label="Increase quantity" onClick={() => changeQuantity(line.key, 1)}><Plus size={13}/></button><button type="button" className="remove-line" aria-label="Remove item" onClick={() => setCart(current => current.filter(item => item.key !== line.key))}><Trash2 size={13}/></button></div></div>
          </div>)}
          {!cart.length && <div className="cart-empty">Choose products to start a sale.</div>}
        </div>
        <div className="customer-select-row"><label className="field">Customer (optional)<select value={customerId} onChange={event => setCustomerId(event.target.value)}><option value="">Walk-in customer</option>{customers.map(customer => <option key={customer.id} value={customer.id}>{customer.name}{customer.phone ? ' · ' + customer.phone : ''}</option>)}</select></label><button type="button" className="action secondary" onClick={() => setCustomerForm(true)}><Plus size={14}/> New customer</button></div>
        <label className="field">Payment method<select value={paymentMethod} onChange={event => setPaymentMethod(event.target.value)}><option value="cash">Cash</option><option value="card">Card</option><option value="transfer">Bank transfer</option></select></label>
        {paymentMethod === 'cash' && <label className="field">Cash received (LKR)<input type="number" min={total.toFixed(2)} step="0.01" value={tendered} onChange={event => setTendered(event.target.value)} placeholder={total.toFixed(2)}/></label>}
        <div className="checkout-total"><span>Total</span><b>{money(total)}</b></div>
        <button className="action primary checkout-button" disabled={!cart.length || saving}>{saving ? 'Completing sale…' : 'Complete sale'}</button>
      </form>
    </div>

    <section className="panel sales-history">
      <div className="panel-title"><div><h3>Recent sales</h3><small>Latest transactions recorded by the POS API.</small></div></div>
      <div className="table-wrap"><table><thead><tr><th>Receipt</th><th>Date</th><th>Customer</th><th>Cashier</th><th>Payment</th><th>Total</th></tr></thead><tbody>{sales.map(sale => <tr key={sale.id}><td><b>{sale.receipt_number}</b><small className="muted">{sale.items_count ?? 0} items</small></td><td>{new Date(sale.created_at).toLocaleString()}</td><td>{sale.customer?.name || 'Walk-in'}</td><td>{sale.cashier?.name || '—'}</td><td>{sale.payment_method}</td><td>{money(sale.total)}</td></tr>)}</tbody></table>{!sales.length && <div className="no-data">No sales recorded yet.</div>}</div>
    </section>
    {customerForm && <div className="modal-backdrop" onClick={() => setCustomerForm(false)}><form className="modal" onSubmit={saveCustomer} onClick={event => event.stopPropagation()}><div className="modal-head"><h2>New customer</h2><button type="button" onClick={() => setCustomerForm(false)}>×</button></div><label className="field">Customer name<input required maxLength="180" value={customerDraft.name} onChange={event => setCustomerDraft({ ...customerDraft, name: event.target.value })}/></label><label className="field">Phone<input maxLength="40" value={customerDraft.phone} onChange={event => setCustomerDraft({ ...customerDraft, phone: event.target.value })}/></label><label className="field">Email<input type="email" maxLength="180" value={customerDraft.email} onChange={event => setCustomerDraft({ ...customerDraft, email: event.target.value })}/></label><div className="modal-actions"><button type="button" className="action secondary" onClick={() => setCustomerForm(false)}>Cancel</button><button className="action primary" disabled={saving}>{saving ? 'Saving…' : 'Save customer'}</button></div></form></div>}
  </div>;
}
