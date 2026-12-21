'use client';
import Link from 'next/link';
import Shell from '../components/Shell.js';
import { MODULES } from '../lib/modules.js';

// Dashboard: every section of the app as a card. New sections are added in lib/modules.js.
export default function Dashboard() {
  return (
    <Shell title="Overview">
      <div className="grid">
        {MODULES.map((m) => {
          const body = (<>
            <div className="row" style={{ alignItems: 'flex-start' }}><div className="mod-icon">{m.name[0]}</div><span className={'status ' + m.status}><span className="dot" />{m.status === 'live' ? 'Live' : 'Coming soon'}</span></div>
            <h3>{m.name}</h3><div className="mute">{m.desc}</div></>);
          return m.status === 'live'
            ? <Link key={m.id} href={m.href} className="card mod">{body}</Link>
            : <div key={m.id} className="card mod soon">{body}</div>;
        })}
      </div>
    </Shell>
  );
}
