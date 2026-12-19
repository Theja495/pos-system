import { useEffect, useMemo, useState } from 'react';
import { MapPin, Pencil, Plus, RefreshCcw, Save, Store, X } from 'lucide-react';
import * as api from './api.js';

const blank = { name: '', code: '', phone: '', email: '', address: '', is_active: true };

export default function Shops() {
  const [shops, setShops] = useState([]);
  const [draft, setDraft] = useState({ ...blank });
  const [editing, setEditing] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = async () => {
    setBusy(true); setError('');
    try { setShops(await api.list('/shops')); }
    catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };
  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => shops.filter(shop =>
    [shop.name, shop.code, shop.phone, shop.email, shop.address].join(' ').toLowerCase().includes(search.toLowerCase())
  ), [shops, search]);

  const open = shop => {
    setError(''); setNotice(''); setEditing(shop || null); setFormOpen(true);
    setDraft(shop ? { name: shop.name, code: shop.code, phone: shop.phone || '', email: shop.email || '', address: shop.address || '', is_active: shop.is_active } : { ...blank });
  };
  const close = () => { setFormOpen(false); setEditing(null); setDraft({ ...blank }); };
  const save = async event => {
    event.preventDefault(); setBusy(true); setError(''); setNotice('');
    const payload = { ...draft, name: draft.name.trim(), code: draft.code.trim().toUpperCase() };
    try {
      if (editing) await api.update('/shops', editing.id, payload);
      else await api.create('/shops', payload);
      close(); setNotice(editing ? 'Shop updated successfully.' : 'Shop created successfully.');
      await load();
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };
  const deactivate = async shop => {
    if (!window.confirm('Deactivate ' + shop.name + '? Its record will be kept.')) return;
    setBusy(true); setError(''); setNotice('');
    try { await api.remove('/shops', shop.id); setNotice('Shop deactivated.'); await load(); }
    catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };

  return <div className="shops-page">
    <div className="toolbar"><p>Create and maintain your business locations.</p><div className="users-actions">
      <button className="action secondary" onClick={load} disabled={busy}><RefreshCcw size={14}/> Refresh</button>
      <button className="action primary" onClick={() => open(null)}><Plus size={15}/> Add shop</button>
    </div></div>
    {error && <div className="alert error">{error}</div>}{notice && <div className="alert success">{notice}</div>}
    <div className="inventory-summary">
      <div><b>{shops.length}</b><small>Total shops</small></div>
      <div><b>{shops.filter(shop => shop.is_active).length}</b><small>Active shops</small></div>
      <div><b>{shops.filter(shop => !shop.is_active).length}</b><small>Inactive shops</small></div>
    </div>
    <label className="searchbox"><Store size={16}/><input placeholder="Search shops…" value={search} onChange={e => setSearch(e.target.value)}/></label>
    <div className="table-wrap"><table><thead><tr><th>Shop</th><th>Code</th><th>Contact</th><th>Status</th><th>Actions</th></tr></thead><tbody>
      {filtered.map(shop => <tr key={shop.id}>
        <td><b>{shop.name}</b>{shop.address && <small className="shop-address"><MapPin size={11} style={{display:'inline',verticalAlign:'middle'}}/> {shop.address}</small>}</td>
        <td><span className="shop-code">{shop.code}</span></td>
        <td>{shop.phone || '—'}<small className="muted">{shop.email || ''}</small></td>
        <td><span className={shop.is_active ? 'shop-status active' : 'shop-status inactive'}>{shop.is_active ? 'Active' : 'Inactive'}</span></td>
        <td><button className="icon-action" aria-label={'Edit ' + shop.name} onClick={() => open(shop)}><Pencil size={15}/></button>{shop.is_active && <button className="icon-action danger" onClick={() => deactivate(shop)} disabled={busy} aria-label={'Deactivate ' + shop.name}>×</button>}</td>
      </tr>)}
    </tbody></table>{!filtered.length && <div className="no-data">{busy ? 'Loading shops…' : 'No shops found. Add your first shop to get started.'}</div>}</div>
    {formOpen && <div className="modal-backdrop" onClick={close}><form className="modal shop-form" onSubmit={save} onClick={e => e.stopPropagation()}>
      <div className="modal-head"><h2>{editing ? 'Edit shop' : 'Add shop'}</h2><button type="button" onClick={close}><X size={18}/></button></div>
      <div className="shop-form-grid">
        <label className="field">Shop name<input required maxLength="150" value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })}/></label>
        <label className="field">Shop code<input required maxLength="30" pattern="[A-Za-z0-9_-]+" placeholder="e.g. MAIN-01" value={draft.code} onChange={e => setDraft({ ...draft, code: e.target.value.toUpperCase() })}/></label>
        <label className="field">Phone number<input maxLength="40" value={draft.phone} onChange={e => setDraft({ ...draft, phone: e.target.value })}/></label>
        <label className="field">Email address<input type="email" maxLength="180" value={draft.email} onChange={e => setDraft({ ...draft, email: e.target.value })}/></label>
        <label className="field wide">Address<textarea rows="3" maxLength="1000" value={draft.address} onChange={e => setDraft({ ...draft, address: e.target.value })}/></label>
      </div>
      {editing && <label className="user-toggle"><input type="checkbox" checked={draft.is_active} onChange={e => setDraft({ ...draft, is_active: e.target.checked })}/> Shop active</label>}
      <div className="modal-actions"><button type="button" className="action secondary" onClick={close}>Cancel</button><button className="action primary" disabled={busy}><Save size={14}/>{busy ? ' Saving…' : ' Save shop'}</button></div>
    </form></div>}
  </div>;
}
