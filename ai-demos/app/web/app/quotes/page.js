'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Shell from '../../components/Shell.js';
import { api } from '../../lib/browser.js';

const money = (n) => Number(n).toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const when = (d) => new Date(d).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' });

export default function Quotes() {
  const [data, setData] = useState(null); const [err, setErr] = useState(''); const [q, setQ] = useState('');
  useEffect(() => { api('/api/quotes').then(setData).catch((e) => setErr(e.message)); }, []);
  const rows = data ? data.quotes.filter((x) => (x.customer_name + ' ' + x.title).toLowerCase().includes(q.toLowerCase())) : [];
  return (
    <Shell module="quoting" title="Quotes" actions={<Link href="/quotes/new" className="btn">New quote</Link>}>
      <input placeholder="Search quotes..." value={q} onChange={(e) => setQ(e.target.value)} style={{ marginBottom: 16 }} />
      {err && <div className="err">{err}</div>}
      {data && rows.length === 0 && <div className="card mute">No quotes yet. Tap New quote.</div>}
      {rows.length > 0 && (<div className="list">{rows.map((x) => (
        <Link key={x.id} href={'/quote/' + x.id} className="item">
          <div><div style={{ fontWeight: 500 }}>{x.customer_name}</div><small>{when(x.created_at)}</small></div>
          <div className="mute hide-sm">{x.title}</div>
          <span className={'status ' + x.status}><span className="dot" />{x.status}</span>
          <div className="num">${money(x.total)}</div>
        </Link>))}</div>)}
    </Shell>
  );
}
