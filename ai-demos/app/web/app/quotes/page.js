'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Shell from '../../components/Shell.js';
import { api } from '../../lib/browser.js';
import { MiniSteps } from '../../components/Bits.js';

const money = (n) => Number(n).toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const when = (d) => new Date(d).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' });

export default function Quotes() {
  const [data, setData] = useState(null); const [err, setErr] = useState(''); const [q, setQ] = useState('');
  useEffect(() => { api('/api/quotes').then(setData).catch((e) => setErr(e.message)); }, []);
  const rows = data ? data.quotes.filter((x) => (x.customer_name + ' ' + x.title).toLowerCase().includes(q.toLowerCase())) : [];
  return (
    <Shell module="quoting" title="Quotes" actions={<Link href="/quotes/new" className="btn">+ New quote</Link>}>
      <input placeholder="Search quotes..." value={q} onChange={(e) => setQ(e.target.value)} style={{ marginBottom: 16 }} />
      {err && <div className="err">{err}</div>}
      {data && rows.length === 0 && <div className="card mute">No quotes yet. Tap + New quote to make your first one!</div>}
      {rows.length > 0 && (<div className="list">{rows.map((x) => (
        <Link key={x.id} href={'/quote/' + x.id} className="item">
          <div><div style={{ fontWeight: 900 }}>{x.customer_name}</div><small>{when(x.created_at)} · <span className="num">${money(x.total)}</span></small></div>
          <div className="mute hide-sm">{x.title}</div>
          <div style={{ display: 'grid', justifyItems: 'end', gap: 6 }}><span className={'status ' + x.status}>{x.status === 'open' ? 'sent' : x.status}</span><MiniSteps q={x} /></div>
          <div className="num hide-sm">${money(x.total)}</div>
        </Link>))}</div>)}
    </Shell>
  );
}
