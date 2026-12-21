'use client';
import { useEffect, useState, use } from 'react';
import Shell from '../../../components/Shell.js';
import { api } from '../../../lib/browser.js';

const money = (n) => Number(n).toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function Quote({ params }) {
  const { id } = use(params);
  const [d, setD] = useState(null); const [err, setErr] = useState(''); const [ok, setOk] = useState(''); const [busy, setBusy] = useState(false); const [email, setEmail] = useState('');
  const load = () => api('/api/quotes/' + id).then((r) => { setD(r); setEmail(r.quote.customer_email || ''); }).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);
  async function approve() {
    setBusy(true); setErr(''); setOk('');
    try {
      if (email !== d.quote.customer_email) await api('/api/quotes/' + id, { method: 'PATCH', body: JSON.stringify({ customer_email: email }) });
      await api('/api/quotes/' + id + '/approve', { method: 'POST' }); setOk('Sent to the customer.'); await load();
    } catch (x) { setErr(x.message); } setBusy(false);
  }
  async function mark(status) { await api('/api/quotes/' + id, { method: 'PATCH', body: JSON.stringify({ status }) }); load(); }
  const q = d && d.quote;
  return (
    <Shell module="quoting" title={q ? q.customer_name : 'Quote'} actions={q && <span className={'status ' + q.status}><span className="dot" />{q.status}</span>}>
      {!d && (err ? <div className="err">{err}</div> : <div className="mute">Loading...</div>)}
      {q && (<div className="narrow">
        <div className="card">
          <div style={{ fontWeight: 600, fontSize: 16 }}>{q.title}</div><p className="mute" style={{ marginTop: 6 }}>{q.scope}</p>
          <table><tbody>
            {q.lines.map((l, i) => (<tr key={i}><td>{l.item}{l.note && <><br /><small>{l.note}</small></>}</td><td className="mute num">{l.qty} {l.unit}</td><td align="right" className="num">${money(l.amount)}</td></tr>))}
            {q.extras.map((x, i) => (<tr key={'e' + i} className="photo"><td>{x.description}<br /><small>Not on your price list. AI estimate, check it.</small></td><td></td><td align="right" className="num">${money(x.estimate)}</td></tr>))}
          </tbody></table>
          <div style={{ textAlign: 'right', marginTop: 16 }}>
            <div className="mute num">Subtotal ${money(q.subtotal)} · GST ${money(q.gst)}</div>
            <div className="total num">${money(q.total)}</div><small>inc GST{q.deposit_pct > 0 && <> · Deposit {q.deposit_pct}%: <span className="num">${money(q.deposit)}</span></>}</small>
          </div>
        </div>
        {q.questions.length > 0 && <><h2>Worth checking with the customer</h2><ul className="mute">{q.questions.map((x, i) => <li key={i}>{x}</li>)}</ul></>}
        <p className="mute">AI confidence: {q.confidence}</p>
        {q.status === 'draft' && (<div className="card">
          <label style={{ marginTop: 0 }}>Customer email (the quote goes here)</label><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <button className="btn block" disabled={busy || !email} onClick={approve}>{busy ? 'Sending...' : 'Approve and send'}</button></div>)}
        {q.status !== 'draft' && (<><h2>Update status</h2><div className="row" style={{ justifyContent: 'flex-start' }}>
          {['replied', 'won', 'lost'].map((s) => <button key={s} className="btn ghost" onClick={() => mark(s)} style={{ textTransform: 'capitalize' }}>{s}</button>)}</div></>)}
        {ok && <div className="ok">{ok}</div>}{err && <div className="err">{err}</div>}
      </div>)}
    </Shell>
  );
}
