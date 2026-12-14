import { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';

const slug = value => String(value).trim().replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toUpperCase();

export default function VariantOptions({ options = [], variants = [], sku, price, cost, onChange }) {
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState([]);
  const [valueDrafts, setValueDrafts] = useState({});
  const [message, setMessage] = useState('');

  const openEditor = () => {
    setRows(options.length ? options.map(option => ({ name: option.name, values: [...option.values] })) : [{ name: 'Size', values: [] }]);
    setValueDrafts({}); setMessage(''); setOpen(true);
  };
  const changeRow = (index, patch) => setRows(current => current.map((row, i) => i === index ? { ...row, ...patch } : row));
  const addValue = (index, raw) => {
    const value = raw.trim();
    if (!value) return;
    const current = rows[index];
    if (!current.values.some(item => item.toLowerCase() === value.toLowerCase())) changeRow(index, { values: [...current.values, value] });
    setValueDrafts(currentDrafts => ({ ...currentDrafts, [index]: '' }));
  };

  const save = () => {
    const clean = rows.map(row => ({ name: row.name.trim(), values: row.values.map(value => value.trim()).filter(Boolean) })).filter(row => row.name);
    if (!clean.length || clean.some(row => !row.values.length) || new Set(clean.map(row => row.name.toLowerCase())).size !== clean.length) {
      setMessage('Each option needs a unique name and at least one value.'); return;
    }
    let combinations = [{}];
    clean.forEach(option => { combinations = combinations.flatMap(combination => option.values.map(value => ({ ...combination, [option.name]: value }))); });
    if (combinations.length > 100) { setMessage('Keep the total number of generated variants to 100 or fewer.'); return; }
    const previous = new Map(variants.map(variant => [JSON.stringify(variant.option_values), variant]));
    const generated = combinations.map(values => {
      const prior = previous.get(JSON.stringify(values));
      const suffix = Object.values(values).map(slug).filter(Boolean).join('-');
      return { ...(prior || {}), option_values: values, sku: prior?.sku || `${sku || 'ITEM'}-${suffix}`, selling_price: prior?.selling_price ?? Number(price || 0), cost_price: prior?.cost_price ?? Number(cost || 0), stock_quantity: prior?.stock_quantity ?? 0 };
    });
    onChange({ variant_options: clean, variants: generated });
    setOpen(false);
  };

  return <>
    <section className="catalog-card variant-card">
      <h3>Variants</h3>
      <p>Use variants when one product has different sizes, colors, or other options.</p>
      <button type="button" className="variant-add" onClick={openEditor}><Plus size={17}/> {options.length ? 'Edit variants' : 'Add variants'}</button>
      {variants.length > 0 && <div className="variant-table-wrap"><table className="variant-table"><thead><tr><th>Option</th><th>SKU</th><th>Price (LKR)</th><th>Cost (LKR)</th><th>Stock</th></tr></thead><tbody>{variants.map((variant, index) => <tr key={JSON.stringify(variant.option_values)}><td>{Object.entries(variant.option_values || {}).map(([name, value]) => `${name}: ${value}`).join(' · ')}</td><td><input value={variant.sku} onChange={e => onChange({ variants: variants.map((row, i) => i === index ? { ...row, sku: e.target.value } : row) })}/></td><td><input type="number" min="0" step="0.01" value={variant.selling_price} onChange={e => onChange({ variants: variants.map((row, i) => i === index ? { ...row, selling_price: Number(e.target.value) } : row) })}/></td><td><input type="number" min="0" step="0.01" value={variant.cost_price} onChange={e => onChange({ variants: variants.map((row, i) => i === index ? { ...row, cost_price: Number(e.target.value) } : row) })}/></td><td><input type="number" min="0" step="any" value={variant.stock_quantity ?? 0} onChange={e => onChange({ variants: variants.map((row, i) => i === index ? { ...row, stock_quantity: Number(e.target.value) } : row) })}/></td></tr>)}</tbody></table></div>}
    </section>
    {open && <div className="variant-dialog-backdrop" onClick={() => setOpen(false)}><div className="variant-dialog" role="dialog" aria-modal="true" aria-labelledby="variant-dialog-title" onClick={event => event.stopPropagation()}>
      <div className="variant-dialog-head"><h2 id="variant-dialog-title">Variant options</h2><button type="button" onClick={() => setOpen(false)} aria-label="Close"><X size={19}/></button></div>
      <div className="variant-dialog-body"><label className="field">Option template<select value="custom" onChange={event => { if (event.target.value !== 'custom') setRows(current => [...current, { name: event.target.value, values: [] }]); event.target.value = 'custom'; }}><option value="custom">Choose a template…</option><option value="Size">Size</option><option value="Color">Color</option><option value="Style">Style</option></select></label>
        <h3>Create options</h3>
        {rows.map((row, index) => <div className="variant-option-row" key={index}><div className="variant-option-name"><label className="field">Option name<input placeholder="e.g. Size" value={row.name} onChange={event => changeRow(index, { name: event.target.value })}/></label></div><div className="variant-option-values"><label className="field">Values<input placeholder="Type a value and press Enter" value={valueDrafts[index] || ''} onChange={event => setValueDrafts({ ...valueDrafts, [index]: event.target.value })} onKeyDown={event => { if (event.key === 'Enter' || event.key === ',') { event.preventDefault(); addValue(index, valueDrafts[index] || ''); } }}/></label><div className="variant-chips">{row.values.map(value => <span className="variant-chip" key={value}>{value}<button type="button" aria-label={`Remove ${value}`} onClick={() => changeRow(index, { values: row.values.filter(item => item !== value) })}><X size={13}/></button></span>)}</div></div><button type="button" className="variant-remove" aria-label="Remove option" onClick={() => setRows(rows.filter((_, i) => i !== index))}><Trash2 size={17}/></button></div>)}
        <button type="button" className="variant-add" onClick={() => setRows([...rows, { name: '', values: [] }])}><Plus size={17}/> Add option</button>{message && <p className="alert error">{message}</p>}
      </div><div className="variant-dialog-actions"><button type="button" onClick={() => setOpen(false)}>Cancel</button><button type="button" onClick={save}>Save options</button></div>
    </div></div>}
  </>;
}
