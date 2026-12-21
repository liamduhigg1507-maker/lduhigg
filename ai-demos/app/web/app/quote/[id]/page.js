'use client';
import { useEffect, useState, use } from 'react';
import Shell from '../../../components/Shell.js';
import { api } from '../../../lib/browser.js';
import { Steps, Confetti } from '../../../components/Bits.js';

const money = (n) => Number(n).toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function Quote({ params }) {
  const { id } = use(params);
  const [d, setD] = useState(null); const [err, setErr] = useState(''); const [ok, setOk] = useState(''); const [busy, setBusy] = useState(false); const [email, setEmail] = useState(''); const [ed, setEd] = useState(null); const [prices, setPrices] = useState([]); const [party, setParty] = useState(0);
  const load = () => api('/api/quotes/' + id).then((r) => { setD(r); setEmail(r.quote.customer_email || ''); }).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);
  async function approve() {
    setBusy(true); setErr(''); setOk('');
    try {
      if (email !== d.quote.customer_email) await api('/api/quotes/' + id, { method: 'PATCH', body: JSON.stringify({ customer_email: email }) });
      await api('/api/quotes/' + id + '/approve', { method: 'POST' }); setOk('Sent! 🎉 I\'ll chase them on day 2, 7 and 14.'); await load();
    } catch (x) { setErr(x.message); } setBusy(false);
  }
  async function startEdit() {
    const r = await api('/api/prices'); setPrices(r.items || []);
    setEd({ title: q.title || '', scope: q.scope || '', lines: q.lines.map((l) => ({ item: l.item, qty: l.qty, note: l.note || '' })), extras: q.extras.map((x) => ({ description: x.description, estimate: x.estimate })) });
  }
  async function saveEdit() {
    setBusy(true); setErr('');
    try { await api('/api/quotes/' + id, { method: 'PATCH', body: JSON.stringify({ edit: ed }) }); setEd(null); await load(); }
    catch (x) { setErr(x.message); } setBusy(false);
  }
  const upL = (i, k, v) => setEd({ ...ed, lines: ed.lines.map((l, j) => (j === i ? { ...l, [k]: v } : l)) });
  const upX = (i, k, v) => setEd({ ...ed, extras: ed.extras.map((l, j) => (j === i ? { ...l, [k]: v } : l)) });
  async function mark(status) { await api('/api/quotes/' + id, { method: 'PATCH', body: JSON.stringify({ status }) }); if (status === 'won') setParty(Date.now()); load(); }
  const q = d && d.quote;
  return (
    <Shell module="quoting" title={q ? q.customer_name : 'Quote'} actions={q && <span className={'status ' + q.status}>{q.status === 'open' ? 'sent' : q.status}</span>}>
      {!d && (err ? <div className="err">{err}</div> : <div className="mute">Loading...</div>)}
      <Confetti on={party} />
      {q && (<div className="narrow">
        <div className="card" style={{ marginBottom: 16, padding: '14px 18px' }}><Steps q={q} />
          <small>{q.status === 'draft' ? 'Check it, then approve and send.' : q.status === 'open' ? 'Sent. I chase the customer on day 2, 7 and 14 until you mark it.' : q.status === 'replied' ? 'They replied. Follow-ups stopped.' : q.status === 'won' ? 'Won. Follow-ups stopped.' : 'Lost. Follow-ups stopped.'}</small></div>
        {q.status === 'won' && <div className="card celebrate" style={{ marginBottom: 16 }}><div className="emoji">🏆</div><h2>Job won!</h2><div className="mute">${money(q.total)} in the bag. Nice work.</div></div>}
        {ed && (<div className="card">
          <label style={{ marginTop: 0 }}>Title</label><input value={ed.title} onChange={(e) => setEd({ ...ed, title: e.target.value })} />
          <label>Description for the customer</label><textarea value={ed.scope} onChange={(e) => setEd({ ...ed, scope: e.target.value })} />
          <label>Lines (from your price list)</label>
          {ed.lines.map((l, i) => (<div key={i} className="row" style={{ gap: 8, marginBottom: 8 }}>
            <select value={l.item} onChange={(e) => upL(i, 'item', e.target.value)} style={{ flex: 1 }}>{prices.map((p) => <option key={p.id} value={p.item}>{p.item} (${p.price}/{p.unit})</option>)}</select>
            <input type="number" min="0" step="any" value={l.qty} onChange={(e) => upL(i, 'qty', e.target.value)} style={{ width: 80 }} />
            <button className="btn ghost" onClick={() => setEd({ ...ed, lines: ed.lines.filter((_, j) => j !== i) })}>Remove</button></div>))}
          <button className="btn ghost" disabled={!prices.length} onClick={() => setEd({ ...ed, lines: [...ed.lines, { item: prices[0].item, qty: 1, note: '' }] })}>Add line</button>
          <label>Other items (not on your price list)</label>
          {ed.extras.map((x, i) => (<div key={i} className="row" style={{ gap: 8, marginBottom: 8 }}>
            <input value={x.description} onChange={(e) => upX(i, 'description', e.target.value)} style={{ flex: 1 }} placeholder="What" />
            <input type="number" min="0" step="any" value={x.estimate} onChange={(e) => upX(i, 'estimate', e.target.value)} style={{ width: 100 }} placeholder="$" />
            <button className="btn ghost" onClick={() => setEd({ ...ed, extras: ed.extras.filter((_, j) => j !== i) })}>Remove</button></div>))}
          <button className="btn ghost" onClick={() => setEd({ ...ed, extras: [...ed.extras, { description: '', estimate: 0 }] })}>Add other item</button>
          <div className="row" style={{ gap: 8, marginTop: 16 }}><button className="btn" disabled={busy} onClick={saveEdit}>{busy ? 'Saving...' : 'Save changes'}</button><button className="btn ghost" onClick={() => setEd(null)}>Cancel</button></div>
          <small className="mute">Totals and GST update when you save.</small>
        </div>)}
        {!ed && <div className="card">
          <div style={{ fontWeight: 600, fontSize: 16 }}>{q.title}</div><p className="mute" style={{ marginTop: 6 }}>{q.scope}</p>
          <table><tbody>
            {q.lines.map((l, i) => (<tr key={i}><td>{l.item}{l.note && <><br /><small>{l.note}</small></>}</td><td className="mute num">{l.qty} {l.unit}</td><td align="right" className="num">${money(l.amount)}</td></tr>))}
            {q.extras.map((x, i) => (<tr key={'e' + i} className="photo"><td>{x.description}<br /><small>Not on your price list. AI estimate, check it.</small></td><td></td><td align="right" className="num">${money(x.estimate)}</td></tr>))}
          </tbody></table>
          <div style={{ textAlign: 'right', marginTop: 16 }}>
            <div className="mute num">Subtotal ${money(q.subtotal)} · GST ${money(q.gst)}</div>
            <div className="total num">${money(q.total)}</div><small>inc GST{q.deposit_pct > 0 && <> · Deposit {q.deposit_pct}%: <span className="num">${money(q.deposit)}</span></>}</small>
          </div>
        </div>}
        {q.questions.length > 0 && <><h2>Worth checking with the customer</h2><ul className="mute">{q.questions.map((x, i) => <li key={i}>{x}</li>)}</ul></>}
        <p className="mute">AI confidence: {q.confidence}</p>
        {q.status === 'draft' && !ed && (<div className="card">
          <button className="btn ghost block" onClick={startEdit} style={{ marginBottom: 12 }}>Edit quote</button>
          <label style={{ marginTop: 0 }}>Customer email (the quote goes here)</label><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <button className="btn green block" disabled={busy || !email} onClick={approve}>{busy ? 'Sending...' : 'Approve and send'}</button></div>)}
        {q.status !== 'draft' && (<><h2>Update status</h2><div className="row" style={{ justifyContent: 'flex-start' }}>
          {[['replied', 'ghost', '💬 Replied'], ['won', 'green', '🏆 Won'], ['lost', 'ghost', 'Lost']].map(([s, c, t]) => <button key={s} className={'btn ' + c} onClick={() => mark(s)}>{t}</button>)}</div></>)}
        {ok && <div className="ok">{ok}</div>}{err && <div className="err">{err}</div>}
      </div>)}
    </Shell>
  );
}
