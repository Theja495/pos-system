import { useCallback, useEffect, useMemo, useState } from 'react';
import { LayoutDashboard, Package, Tags, Users, ShieldCheck, Search, Plus, Pencil, Trash2, X, Save, LogOut, RefreshCcw } from 'lucide-react';
import * as api from './api.js';

const nav = [['Dashboard', LayoutDashboard], ['Products', Package], ['Categories', Tags], ['Customers', Users]];
const emptyDraft = { name: '', sku: '', barcode: '', category_id: '', selling_price: '', cost_price: '', stock_quantity: '0', low_stock_level: '0', unit: 'pcs', phone: '', email: '' };
const money = value => `Rs. ${Number(value || 0).toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function App() {
  const [user, setUser] = useState(null), [authReady, setAuthReady] = useState(false), [email, setEmail] = useState(''), [password, setPassword] = useState('');
  const [active, setActive] = useState('Dashboard'), [products, setProducts] = useState([]), [categories, setCategories] = useState([]), [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState(''), [query, setQuery] = useState(''), [form, setForm] = useState(null), [draft, setDraft] = useState(emptyDraft), [saving, setSaving] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const [p, c, u] = await Promise.all([api.list('/products'), api.list('/categories'), api.list('/customers')]);
      setProducts(p); setCategories(c); setCustomers(u);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { api.currentUser().then(setUser).catch(() => setUser(null)).finally(() => setAuthReady(true)); }, []);
  useEffect(() => { const reset = () => setUser(null); window.addEventListener('pos:unauthorized', reset); return () => window.removeEventListener('pos:unauthorized', reset); }, []);
  useEffect(() => { if (user) refresh(); }, [user, refresh]);

  const doLogin = async e => { e.preventDefault(); setError(''); setLoading(true); try { setUser(await api.login(email, password)); setPassword(''); } catch (e) { setError(e.message); } finally { setLoading(false); } };
  const doLogout = async () => { try { await api.logout(); } catch { api.setToken(null); } setUser(null); setProducts([]); setCategories([]); setCustomers([]); };
  const openForm = (type, item = null) => { setError(''); setNotice(''); setForm({ type, item }); setDraft(item ? { ...emptyDraft, ...item, category_id: item.category_id ?? '' } : { ...emptyDraft, category_id: categories[0]?.id ?? '' }); };
  const closeForm = () => setForm(null);
  const pathFor = type => `/${type === 'category' ? 'categories' : `${type}s`}`;
  const saveForm = async e => {
    e.preventDefault(); setSaving(true); setError('');
    const type = form.type; const body = { ...draft };
    if (type === 'product') { body.category_id = body.category_id || null; body.selling_price = Number(body.selling_price); body.cost_price = Number(body.cost_price || 0); body.stock_quantity = Number(body.stock_quantity || 0); body.low_stock_level = Number(body.low_stock_level || 0); }
    try { if (form.item) await api.update(pathFor(type), form.item.id, body); else await api.create(pathFor(type), body); closeForm(); setNotice(`${type[0].toUpperCase()}${type.slice(1)} saved.`); await refresh(); }
    catch (e) { setError(e.message); }
    finally { setSaving(false); }
  };
  const deleteRow = async (type, row) => { if (!window.confirm(`Delete ${row.name}?`)) return; setError(''); try { await api.remove(pathFor(type), row.id); setNotice(`${type[0].toUpperCase()}${type.slice(1)} deleted.`); await refresh(); } catch (e) { setError(e.message); } };

  const filteredProducts = useMemo(() => products.filter(p => [p.name, p.sku, p.barcode].join(' ').toLowerCase().includes(query.toLowerCase())), [products, query]);
  const filteredCustomers = useMemo(() => customers.filter(c => [c.name, c.phone, c.email].join(' ').toLowerCase().includes(query.toLowerCase())), [customers, query]);
  const input = (label, key, type = 'text', required = false) => <label className="field" key={key}>{label}<input type={type} required={required} min={type === 'number' ? '0' : undefined} step={type === 'number' ? 'any' : undefined} value={draft[key] ?? ''} onChange={e => setDraft({ ...draft, [key]: e.target.value })} /></label>;
  const table = (headers, rows) => <div className="table-wrap"><table><thead><tr>{headers.map(h => <th key={h}>{h}</th>)}</tr></thead><tbody>{rows}</tbody></table>{!rows.length && <div className="no-data">No records found.</div>}</div>;

  if (!authReady) return <div className="auth-screen"><div className="auth-card">Checking your session…</div></div>;
  if (!user) return <div className="auth-screen"><form className="auth-card" onSubmit={doLogin}><div className="brand"><div className="mark">P</div><div><b>POS System</b><small>BACK OFFICE</small></div></div><h1>Sign in</h1><p>Use your POS owner or staff account.</p>{error && <div className="alert error">{error}</div>}<label className="field">Email address<input type="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} /></label><label className="field">Password<input type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} /></label><button className="action primary full" disabled={loading}>{loading ? 'Signing in…' : 'Sign in'}</button><small className="api-address">API: {api.API_BASE_URL}</small></form></div>;

  const action = (type, row) => <><button className="icon-action" aria-label={`Edit ${row.name}`} onClick={() => openForm(type, row)}><Pencil size={15}/></button><button className="icon-action danger" aria-label={`Delete ${row.name}`} onClick={() => deleteRow(type, row)}><Trash2 size={15}/></button></>;
  const canManage = ['owner', 'admin'].includes(user.role);
  const render = () => {
    if (active === 'Dashboard') return <><div className="hero"><div><small>WELCOME TO YOUR WORKSPACE</small><h2>Your business, at a glance.</h2><p>Live data from your POS API.</p></div><div className="hero-art"><div className="glass"><LayoutDashboard size={28}/><b>POS</b></div></div></div><div className="stats"><div><small>Products</small><b>{products.length}</b></div><div><small>Categories</small><b>{categories.length}</b></div><div><small>Customers</small><b>{customers.length}</b></div><div><small>Signed in as</small><b>{user.role}</b></div></div></>;
    if (active === 'Products') return <><div className="toolbar"><p>Manage the product catalogue stored by the POS API.</p>{canManage && <button className="action primary" onClick={() => openForm('product')}><Plus size={15}/> Add product</button>}</div><SearchField query={query} setQuery={setQuery}/>{table(['Product','SKU / Barcode','Category','Price','Stock','Actions'], filteredProducts.map(p => <tr key={p.id}><td><b>{p.name}</b></td><td>{p.sku}<small className="muted">{p.barcode || 'No barcode'}</small></td><td>{p.category?.name || '—'}</td><td>{money(p.selling_price)}</td><td>{p.stock_quantity}</td><td>{canManage && action('product', p)}</td></tr>))}</>;
    if (active === 'Categories') return <><div className="toolbar"><p>Organize products into categories.</p>{canManage && <button className="action primary" onClick={() => openForm('category')}><Plus size={15}/> Add category</button>}</div>{table(['Category','Products','Actions'], categories.map(c => <tr key={c.id}><td><b>{c.name}</b></td><td>{c.products_count ?? '—'}</td><td>{canManage && action('category', c)}</td></tr>))}</>;
    return <><div className="toolbar"><p>Maintain customer contact records.</p>{canManage && <button className="action primary" onClick={() => openForm('customer')}><Plus size={15}/> Add customer</button>}</div><SearchField query={query} setQuery={setQuery}/>{table(['Customer','Phone','Email','Actions'], filteredCustomers.map(c => <tr key={c.id}><td><b>{c.name}</b></td><td>{c.phone || '—'}</td><td>{c.email || '—'}</td><td>{canManage && action('customer', c)}</td></tr>))}</>;
  };
  return <div className="shell"><aside className="sidebar"><div className="brand"><div className="mark">P</div><div><b>POS System</b><small>BACK OFFICE</small></div></div><div className="workspace"><i/> Main Workspace</div><nav>{nav.map(([label, Icon]) => <button key={label} className={active === label ? 'nav active' : 'nav'} onClick={() => { setActive(label); setQuery(''); setNotice(''); }}><Icon size={18}/>{label}</button>)}</nav><div className="help"><ShieldCheck size={17}/> {user.role}</div></aside><main className="main"><header className="top"><div className="crumb">Workspace <span>/</span> <b>{active}</b></div><div className="right"><b>{user.name}</b><button className="icon-action" title="Refresh data" onClick={refresh}><RefreshCcw size={16}/></button><button className="action secondary" onClick={doLogout}><LogOut size={15}/> Sign out</button></div></header><section className="content"><div className="heading"><div><small>WORKSPACE OVERVIEW</small><h1>{active}</h1><p>Manage your POS operations from one place.</p></div><span className="chip">Connected to API</span></div>{error && <div className="alert error">{error}</div>}{notice && <div className="alert success">{notice}</div>}{loading && <div className="loading">Loading data…</div>}{render()}</section></main>{form && <div className="modal-backdrop" onClick={closeForm}><form className="modal" onSubmit={saveForm} onClick={e => e.stopPropagation()}><div className="modal-head"><h2>{form.item ? 'Edit' : 'Add'} {form.type}</h2><button type="button" onClick={closeForm}><X/></button></div>{form.type === 'product' ? <div className="form-grid">{input('Product name','name','text',true)}{input('SKU (unique code)','sku','text',true)}{input('Barcode','barcode')}<label className="field">Category<select value={draft.category_id} onChange={e => setDraft({...draft, category_id:e.target.value})}><option value="">Uncategorized</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>{input('Selling price (Rs.)','selling_price','number',true)}{input('Cost price (Rs.)','cost_price','number')}{input('Stock quantity','stock_quantity','number')}{input('Low stock level','low_stock_level','number')}</div> : form.type === 'category' ? input('Category name','name','text',true) : <div className="form-grid">{input('Customer name','name','text',true)}{input('Phone','phone')}{input('Email','email','email')}</div>}<div className="modal-actions"><button type="button" className="action secondary" onClick={closeForm}>Cancel</button><button className="action primary" disabled={saving}><Save size={15}/> {saving ? 'Saving…' : 'Save'}</button></div></form></div>}</div>;
}

function SearchField({ query, setQuery }) { return <label className="searchbox"><Search size={16}/><input placeholder="Search…" value={query} onChange={e => setQuery(e.target.value)}/></label>; }
