'use client';
import { useEffect, useState } from 'react';
import Shell from '../../../components/Shell.js';
import { api } from '../../../lib/browser.js';

export default function Feedback() {
  const [data, setData] = useState(null); const [err, setErr] = useState(''); const [open, setOpen] = useState('');
  useEffect(() => { api('/api/practice/feedback').then(setData).catch((e) => setErr(e.message)); }, []);
  return (
    <Shell title="Practice feedback">
      {err && <div className="err">{err}</div>}
      <div className="narrow">
        {data && data.keyMissing && <div className="err">Feedback is off. Add ELEVENLABS_API_KEY in Vercel, then redeploy.</div>}
        {data && !data.keyMissing && data.calls.length === 0 && <div className="mute">No practice calls yet.</div>}
        {data && data.calls.map((c) => (
          <div key={c.id} className="panel" style={{ marginTop: 18 }}>
            <h3>Level {c.level}: {c.who}{c.score != null ? ' · score ' + c.score : ''}</h3>
            <div className="mute">{new Date(c.start * 1000).toLocaleString()} · {Math.round(c.secs / 60)} min</div>
            {c.summary && <p>{c.summary}</p>}
            {c.stepsMissed && <div className="prow" style={{ display: 'block' }}><b>Steps missed</b><div className="mute">{String(c.stepsMissed)}</div></div>}
            {c.best && <div className="prow" style={{ display: 'block' }}><b>Best moment</b><div className="mute">{String(c.best)}</div></div>}
            {c.better && <div className="prow" style={{ display: 'block' }}><b>Say it better</b><div className="mute">{String(c.better)}</div></div>}
            <button type="button" className="btn ghost" style={{ marginTop: 12, minHeight: 40 }} onClick={() => setOpen(open === c.id ? '' : c.id)}>{open === c.id ? 'Hide transcript' : 'Show transcript'}</button>
            {open === c.id && <div style={{ marginTop: 12, display: 'grid', gap: 6 }}>{c.transcript.map((t, i) => <div key={i}><b>{t.role === 'agent' ? 'Customer' : 'Noah'}:</b> {t.text}</div>)}</div>}
          </div>
        ))}
      </div>
    </Shell>
  );
}
