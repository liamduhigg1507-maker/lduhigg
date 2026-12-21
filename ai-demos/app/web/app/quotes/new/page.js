'use client';
import { useState } from 'react';
import { api } from '../../../lib/browser.js';
import Shell from '../../../components/Shell.js';

export default function NewQuote() {
  const [f, setF] = useState({ customer_name: '', customer_phone: '', customer_email: '', address: '', job: '', urgency: 'This week' });
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  async function go(e) {
    e.preventDefault(); setBusy(true); setErr('');
    try { const r = await api('/api/quotes', { method: 'POST', body: JSON.stringify(f) }); window.location.href = '/quote/' + r.id; }
    catch (x) { setErr(x.message); setBusy(false); }
  }
  return (<Shell module="quoting" title="New quote"><div className="card narrow">
    <form onSubmit={go}>
      <label>Customer name</label><input required value={f.customer_name} onChange={set('customer_name')} />
      <div className="two"><div><label>Customer email</label><input type="email" value={f.customer_email} onChange={set('customer_email')} /></div>
      <div><label>Customer phone</label><input type="tel" value={f.customer_phone} onChange={set('customer_phone')} /></div></div>
      <label>Job address / suburb</label><input value={f.address} onChange={set('address')} />
      <label>Describe the job</label><textarea required value={f.job} onChange={set('job')} placeholder="e.g. Replace leaking kitchen tap washer, about an hour" />
      <label>How urgent?</label><select value={f.urgency} onChange={set('urgency')}><option>Today</option><option>This week</option><option>This month</option><option>No rush</option></select>
      <button className="btn block" disabled={busy}>{busy ? 'Drafting... (up to 30 seconds)' : 'Draft the quote'}</button>
    </form>{err && <div className="err">{err}</div>}</div></Shell>);
}
