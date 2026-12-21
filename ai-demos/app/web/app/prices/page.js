'use client';
import { useEffect, useState } from 'react';
import Shell from '../../components/Shell.js';
import { api } from '../../lib/browser.js';

const toBase64 = (file) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(file); });

export default function Prices() {
  const [items, setItems] = useState([]); const [text, setText] = useState(''); const [msg, setMsg] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const load = () => api('/api/prices').then((r) => setItems(r.items)).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);
  const report = (r) => setMsg('Added ' + r.added + ', updated ' + r.updated + (r.unreadable.length ? '. Could not read: ' + r.unreadable.join('; ') : '') + '. Rows marked amber came from a photo: check them.');
  async function addText() { setBusy(true); setErr(''); try { report(await api('/api/prices', { method: 'POST', body: JSON.stringify({ text }) })); setText(''); load(); } catch (x) { setErr(x.message); } setBusy(false); }
  async function addPhoto(e) {
    const file = e.target.files[0]; if (!file) return; setBusy(true); setErr('');
    try { report(await api('/api/prices', { method: 'POST', body: JSON.stringify({ photo: await toBase64(file), mime: file.type || 'image/jpeg' }) })); load(); } catch (x) { setErr(x.message); } setBusy(false);
  }
  async function del(id) { await api('/api/prices', { method: 'DELETE', body: JSON.stringify({ id }) }); load(); }
  return (
    <Shell module="quoting" title="Prices">
      <div className="narrow">
        <div className="list"><table><tbody>
          {items.length === 0 && <tr><td className="mute">No prices yet. Add a photo or type them below.</td></tr>}
          {items.map((i) => (<tr key={i.id} className={i.from_photo ? 'photo' : ''}><td style={{ paddingLeft: 20 }}>{i.item}<br /><small>per {i.unit}</small></td><td align="right" className="num">${Number(i.price).toFixed(2)}</td><td align="right" style={{ paddingRight: 20 }}><a onClick={() => del(i.id)} className="mute" style={{ cursor: 'pointer' }}>Remove</a></td></tr>))}
        </tbody></table></div>
        <h2>Add from a photo</h2><p className="mute">Take or choose a photo of your price list. We read it. Check the amber rows.</p>
        <input type="file" accept="image/*,application/pdf" onChange={addPhoto} disabled={busy} />
        <h2>Add by typing</h2><textarea value={text} onChange={(e) => setText(e.target.value)} placeholder={'One per line:\nLabour | hour | 110\nCall-out fee | each | 90'} />
        <button className="btn block" disabled={busy || !text} onClick={addText}>Add these</button>
        {busy && <p className="mute">Working...</p>}{msg && <div className="ok">{msg}</div>}{err && <div className="err">{err}</div>}
      </div>
    </Shell>
  );
}
