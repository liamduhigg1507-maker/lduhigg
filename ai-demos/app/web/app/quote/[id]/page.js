'use client';
import { useEffect, useState, use } from 'react';
import Link from 'next/link';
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
  if (!d) return <main>{err ? <div className="err">{err}</div> : 'Loading...'}</main>;
  const q = d.quote;
  return (<main>
    <div className="nav"><Link href="/">Back to quotes</Link></div>
    <h1>{q.customer_name} <span className={'pill ' + q.status}>{q.status}</span></h1>
    <p><b>{q.title}</b><br />{q.scope}</p>
    <table><tbody>
      {q.lines.map((l, i) => (<tr key={i}><td>{l.item}{l.note && <><br /><small>{l.note}</small></>}</td><td>{l.qty} {l.unit}</td><td align="right">${money(l.amount)}</td></tr>))}
      {q.extras.map((x, i) => (<tr key={'e' + i} className="photo"><td>{x.description}<br /><small>Not on your price list: AI estimate, please check</small></td><td></td><td align="right">${money(x.estimate)}</td></tr>))}
    </tbody></table>
    <p align="right">Subtotal ${money(q.subtotal)} &middot; GST ${money(q.gst)}<br /><b style={{ fontSize: 20 }}>Total ${money(q.total)} inc GST</b>{q.deposit_pct > 0 && <><br /><small>Deposit {q.deposit_pct}%: ${money(q.deposit)}</small></>}</p>
    {q.questions.length > 0 && <><h2>Worth checking with the customer</h2><ul>{q.questions.map((x, i) => <li key={i}>{x}</li>)}</ul></>}
    <p className="mute">AI confidence: {q.confidence}</p>
    {q.status === 'draft' && (<>
      <label>Customer email (the quote goes here)</label><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <button disabled={busy || !email} onClick={approve}>{busy ? 'Sending...' : 'Approve and send'}</button></>)}
    {q.status !== 'draft' && (<><h2>Update status</h2><div className="row"><button className="alt" onClick={() => mark('replied')}>Replied</button><button className="alt" onClick={() => mark('won')}>Won</button><button className="alt" onClick={() => mark('lost')}>Lost</button></div></>)}
    {ok && <div className="ok">{ok}</div>}{err && <div className="err">{err}</div>}
  </main>);
}
