'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { api, supabase } from '../lib/browser.js';
import { moduleById } from '../lib/modules.js';

// Vercel-style frame: top bar (logo / business / section, avatar), then a tab row, then the page.
export default function Shell({ module: modId, title, actions, children }) {
  const [me, setMe] = useState(null);
  const [menu, setMenu] = useState(false);
  const path = usePathname();
  const mod = modId ? moduleById(modId) : null;
  useEffect(() => { api('/api/me').then(setMe).catch(() => {}); }, []);
  const tabs = mod ? mod.tabs : [{ label: 'Overview', href: '/' }].concat(me && me.admin ? [{ label: 'Admin', href: '/admin' }] : []);
  async function out() { await supabase().auth.signOut(); window.location.href = '/login'; }
  return (
    <div>
      <header className="top">
        <div className="top-row">
          <Link href="/" className="logo" aria-label="Home"><svg width="22" height="22" viewBox="0 0 24 24"><path d="M12 3 22 20H2z" fill="currentColor" /></svg></Link>
          <span className="slash">/</span>
          <Link href="/" className="crumb">{me && me.business ? me.business : 'Halvyr'}</Link>
          {mod && <><span className="slash">/</span><Link href={mod.href} className="crumb">{mod.name}</Link></>}
          <div className="grow" />
          <button className="avatar" onClick={() => setMenu(!menu)} aria-label="Account">{me ? me.email[0].toUpperCase() : ''}</button>
          {menu && (<div className="menu"><div className="menu-email">{me && me.email}</div>
            {me && me.admin && <Link href="/admin">Admin</Link>}<Link href="/">Dashboard</Link><a onClick={out}>Sign out</a></div>)}
        </div>
        <nav className="tabs">{tabs.map((t) => (<Link key={t.href} href={t.href} className={path === t.href ? 'tab on' : 'tab'}>{t.label}</Link>))}</nav>
      </header>
      <div className="page-head"><div className="wrap row"><h1>{title}</h1>{actions}</div></div>
      <main className="wrap">{children}</main>
    </div>
  );
}
