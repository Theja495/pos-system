import { useEffect, useState } from 'react';
import { Pencil, Plus, RefreshCcw, Save, ShieldCheck, Trash2, X } from 'lucide-react';
import * as api from './api.js';

const blank = { name: '', email: '', password: '', role: 'cashier', is_active: true };

export default function Users({ currentUser }) {
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(null);
  const [draft, setDraft] = useState(blank);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = async () => {
    setBusy(true); setError('');
    try { const result = await api.list('/users'); setUsers(result); }
    catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };
  useEffect(() => { load(); }, []);

  const open = user => {
    setError(''); setNotice('');
    setDraft(user ? { name: user.name, email: user.email, password: '', role: user.role, is_active: user.is_active } : { ...blank });
    setForm(user || {});
  };
  const save = async event => {
    event.preventDefault(); setBusy(true); setError('');
    const body = { ...draft };
    if (!body.password) delete body.password;
    try {
      if (form.id) await api.update('/users', form.id, body);
      else await api.create('/users', body);
      setForm(null); setNotice(form.id ? 'User updated.' : 'User created.'); await load();
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };
  const remove = async user => {
    if (!window.confirm(`Delete user account for ${user.name}?`)) return;
    setError('');
    try { await api.remove('/users', user.id); setNotice('User deleted.'); await load(); }
    catch (e) { setError(e.message); }
  };
  const roles = currentUser.role === 'owner' ? ['owner', 'admin', 'manager', 'cashier'] : ['admin', 'manager', 'cashier'];

  return <div className="users-page">
    <div className="toolbar"><p>Create staff accounts and control access to POS modules.</p><div className="users-actions"><button className="action secondary" onClick={load}><RefreshCcw size={14}/> Refresh</button><button className="action primary" onClick={() => open(null)}><Plus size={15}/> Add user</button></div></div>
    {error && <div className="alert error">{error}</div>}{notice && <div className="alert success">{notice}</div>}
    <div className="users-summary"><ShieldCheck size={18}/><span>Signed in as <b>{currentUser.role}</b>. Passwords are never displayed.</span></div>
    <div className="table-wrap"><table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Actions</th></tr></thead><tbody>
      {users.map(user => <tr key={user.id}><td><b>{user.name}</b>{user.id === currentUser.id && <small className="muted">You</small>}</td><td>{user.email}</td><td><span className="role-pill">{user.role}</span></td><td><span className={user.is_active ? 'user-active' : 'user-disabled'}>{user.is_active ? 'Active' : 'Disabled'}</span></td><td><button className="icon-action" aria-label={`Edit ${user.name}`} onClick={() => open(user)}><Pencil size={15}/></button>{user.id !== currentUser.id && user.role !== 'owner' && <button className="icon-action danger" aria-label={`Delete ${user.name}`} onClick={() => remove(user)}><Trash2 size={15}/></button>}</td></tr>)}
    </tbody></table>{!users.length && <div className="no-data">{busy ? 'Loading users…' : 'No users found.'}</div>}</div>
    {form && <div className="modal-backdrop" onClick={() => setForm(null)}><form className="modal" onSubmit={save} onClick={e => e.stopPropagation()}><div className="modal-head"><h2>{form.id ? 'Edit user' : 'Create user'}</h2><button type="button" onClick={() => setForm(null)}><X size={18}/></button></div>
      <div className="form-grid"><label className="field">Full name<input required maxLength="150" value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })}/></label><label className="field">Email<input required type="email" value={draft.email} onChange={e => setDraft({ ...draft, email: e.target.value })}/></label><label className="field">Role<select value={draft.role} onChange={e => setDraft({ ...draft, role: e.target.value })}>{roles.map(role => <option key={role} value={role}>{role}</option>)}</select></label><label className="field">Password<input type="password" minLength="12" required={!form.id} autoComplete="new-password" placeholder={form.id ? 'Leave blank to keep current' : 'At least 12 characters'} value={draft.password} onChange={e => setDraft({ ...draft, password: e.target.value })}/></label></div>
      {form.id && <label className="user-toggle"><input type="checkbox" checked={draft.is_active} disabled={form.id === currentUser.id} onChange={e => setDraft({ ...draft, is_active: e.target.checked })}/> Account active</label>}
      <div className="modal-actions"><button type="button" className="action secondary" onClick={() => setForm(null)}>Cancel</button><button className="action primary" disabled={busy}><Save size={14}/> {busy ? 'Saving…' : 'Save user'}</button></div>
    </form></div>}
  </div>;
}
