'use client';
import { useState } from 'react';
import Shell from '../../components/Shell.js';
import { api } from '../../lib/browser.js';

const blank = { paid: false, business: '', tradie_name: '', email: '', abn: '', licence: '', phone: '', prices_include_gst: false, deposit_pct: '0', terms: '', rules: '', prices: '', provider: 'gemini' };
export default function Admin() {
  const [f, setF] = useState(blank); const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [ok, setOk] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  async function go(e) {
    e.preventDefault(); setBusy(true); setErr(''); setOk('');
    try {
      const r = await api('/api/admin/clients', { method: 'POST', body: JSON.stringify(f) });
      setOk('Client created. ' + r.prices_added + ' prices added.' + (r.price_errors.length ? ' Skipped: ' + r.price_errors.join(' / ') : '') + (r.email_note ? ' Email not sent: ' + r.email_note : ' Welcome email sent.')); setF(blank);
    } catch (x) { setErr(x.message); } setBusy(false);
  }
  return (
    <Shell title="New client">
      <form onSubmit={go} className="card narrow">
        <label style={{ marginTop: 0, color: 'var(--text)' }}><input type="checkbox" checked={f.paid} onChange={set('paid')} />The client has paid on the Stripe link</label>
        <div className="two"><div><label>Business name</label><input required value={f.business} onChange={set('business')} /></div>
          <div><label>Tradie name</label><input required value={f.tradie_name} onChange={set('tradie_name')} /></div></div>
        <label>Tradie email (their login, any provider)</label><input type="email" required value={f.email} onChange={set('email')} />
        <div className="two"><div><label>ABN</label><input value={f.abn} onChange={set('abn')} /></div><div><label>Licence number</label><input value={f.licence} onChange={set('licence')} /></div>
          <div><label>Phone</label><input type="tel" value={f.phone} onChange={set('phone')} /></div><div><label>Deposit % (0 if none)</label><input value={f.deposit_pct} onChange={set('deposit_pct')} /></div></div>
        <label style={{ color: 'var(--text)' }}><input type="checkbox" checked={f.prices_include_gst} onChange={set('prices_include_gst')} />Their prices already include GST</label>
        <label>Payment terms</label><input value={f.terms} onChange={set('terms')} placeholder="Payment due on completion." />
        <label>Rules for the AI (optional)</label><textarea value={f.rules} onChange={set('rules')} placeholder="Always add a call-out fee. Round labour up to the half hour." />
        <label>Price list (optional: the tradie can add a photo later)</label><textarea value={f.prices} onChange={set('prices')} placeholder={'Labour | hour | 110\nCall-out fee | each | 90'} />
        <label>AI</label><select value={f.provider} onChange={set('provider')}><option value="gemini">Gemini (free)</option><option value="claude">Claude (paid)</option></select>
        <button className="btn block" disabled={busy}>{busy ? 'Creating...' : 'Create client'}</button>
        {ok && <div className="ok">{ok}</div>}{err && <div className="err">{err}</div>}
      </form>
    </Shell>
  );
}
