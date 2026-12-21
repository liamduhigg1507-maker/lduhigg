'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, supabase } from '../lib/browser.js';

export default function Home() {
  const [data, setData] = useState(null); const [err, setErr] = useState('');
  useEffect(() => { api('/api/quotes').then(setData).catch((e) => setErr(e.message)); }, []);
  async function out() { await supabase().auth.signOut(); window.location.href = '/login'; }
  return (<main>
    <div className="nav"><Link href="/">Quotes</Link><Link href="/prices">Prices</Link><Link href="/admin">Admin</Link></div>
    <h1>{data ? data.business : 'Quotes'}</h1>
    <Link href="/new" className="btn">+ New quote</Link>
    {err && <div className="err">{err}</div>}
    {data && data.quotes.length === 0 && <p className="mute">No quotes yet. Tap New quote.</p>}
    {data && data.quotes.map((q) => (
      <Link key={q.id} href={'/quote/' + q.id} className="card"><div className="row"><b>{q.customer_name}</b><span className={'pill ' + q.status}>{q.status}</span></div>
        <div className="row mute"><span>{q.title}</span><span>${Number(q.total).toFixed(2)}</span></div></Link>))}
    <button className="alt" onClick={out}>Sign out</button>
  </main>);
}
