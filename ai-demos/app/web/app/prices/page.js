'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '../../lib/browser.js';

const toBase64 = (file) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(file); });

export default function Prices() {
  const [items, setItems] = useState([]); const [text, setText] = useState(''); const [msg, setMsg] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const load = () => api('/api/prices').then((r) => setItems(r.items)).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);
  const report = (r) => setMsg('Added ' + r.added + ', updated ' + r.updated + (r.unreadable.length ? '. Could not read: ' + r.unreadable.join('; ') : '') + '. Yellow rows came from a photo: check them.');
  async function addText() { setBusy(true); setErr(''); try { report(await api('/api/prices', { method: 'POST', body: JSON.stringify({ text }) })); setText(''); load(); } catch (x) { setErr(x.message); } setBusy(false); }
  async function addPhoto(e) {
    const file = e.target.files[0]; if (!file) return; setBusy(true); setErr('');
    try { report(await api('/api/prices', { method: 'POST', body: JSON.stringify({ photo: await toBase64(file), mime: file.type || 'image/jpeg' }) })); load(); } catch (x) { setErr(x.message); } setBusy(false);
  }
  async function del(id) { await api('/api/prices', { method: 'DELETE', body: JSON.stringify({ id }) }); load(); }
  return (<main><div className="nav"><Link href="/">Quotes</Link><Link href="/prices">Prices</Link></div><h1>Your prices</h1>
    <table><tbody>{items.map((i) => (<tr key={i.id} className={i.from_photo ? 'photo' : ''}><td>{i.item}<br /><small>per {i.unit}</small></td><td align="right">${Number(i.price).toFixed(2)}</td><td align="right"><a onClick={() => del(i.id)} style={{ color: '#8a1f1f' }}>remove</a></td></tr>))}</tbody></table>
    <h2>Add from a photo</h2><p className="mute">Take or choose a photo of your price list. We read it. Check the yellow rows.</p>
    <input type="file" accept="image/*,application/pdf" onChange={addPhoto} disabled={busy} />
    <h2>Add by typing</h2><textarea value={text} onChange={(e) => setText(e.target.value)} placeholder={'One per line:\nLabour | hour | 110\nCall-out fee | each | 90'} />
    <button disabled={busy || !text} onClick={addText}>Add these</button>
    {busy && <p className="mute">Working...</p>}{msg && <div className="ok">{msg}</div>}{err && <div className="err">{err}</div>}</main>);
}
