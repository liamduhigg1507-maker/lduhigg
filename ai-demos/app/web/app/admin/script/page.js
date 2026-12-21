'use client';
import { useEffect, useState } from 'react';
import Shell from '../../../components/Shell.js';
import { api } from '../../../lib/browser.js';

export default function NoahScript() {
  const [data, setData] = useState(null); const [err, setErr] = useState(''); const [copied, setCopied] = useState('');
  useEffect(() => { api('/api/admin/script').then(setData).catch((e) => setErr(e.message)); }, []);
  async function copy(id, text) { try { await navigator.clipboard.writeText(text); setCopied(id); setTimeout(() => setCopied(''), 1800); } catch (e) {} }
  return (
    <Shell title="Noah script">
      {err && <div className="err">{err}</div>}
      <div className="narrow">
        <div className="ok" style={{ marginTop: 0 }}>Rule: no setup until the client has paid.</div>
        {data && data.sections.map((s) => (
          <div key={s.id} className="panel" style={{ marginTop: 18 }}>
            <h3>{s.title}</h3>
            {s.body && (<><div style={{ whiteSpace: 'pre-wrap' }}>{s.body}</div>
              <button type="button" className="btn ghost" style={{ marginTop: 14, minHeight: 40 }} onClick={() => copy(s.id, s.body)}>{copied === s.id ? '✓ Copied' : 'Copy text'}</button></>)}
            {s.items && <ol style={{ margin: 0, paddingLeft: 22, display: 'grid', gap: 8 }}>{s.items.map((t, i) => <li key={i}>{t}</li>)}</ol>}
            {s.qa && s.qa.map(([q, a], i) => (<div key={i} className="prow" style={{ display: 'block' }}><b>{q}</b><div className="mute">{a}</div></div>))}
          </div>
        ))}
      </div>
    </Shell>
  );
}
