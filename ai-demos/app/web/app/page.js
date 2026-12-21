'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Shell from '../components/Shell.js';
import { MODULES } from '../lib/modules.js';
import { api } from '../lib/browser.js';
import { stats } from '../lib/ui.js';

const ICONS = { quoting: '🧾', followups: '📬', consulting: '💡', knowledge: '📚', enquiries: '💬' };
const money0 = (n) => '$' + Math.round(Number(n)).toLocaleString('en-AU');

function nudge(s) {
  if (s.drafts > 0) return 'You have ' + s.drafts + ' draft' + (s.drafts > 1 ? 's' : '') + ' waiting. Check and send ' + (s.drafts > 1 ? 'them' : 'it') + '!';
  if (s.thisWeek === 0) return s.streak > 0 ? 'Keep your ' + s.streak + ' week streak alive. Send a quote this week!' : 'Start a streak. Send your first quote this week!';
  if (s.waiting > 0) return s.waiting + ' quote' + (s.waiting > 1 ? 's are' : ' is') + ' out. I\'m chasing them for you.';
  return 'Nice work this week. Keep it rolling!';
}

// Dashboard: the tradie's numbers up top, then every section of the app as a card.
export default function Dashboard() {
  const [me, setMe] = useState(null); const [s, setS] = useState(null);
  useEffect(() => {
    api('/api/me').then((m) => { setMe(m); if (m.business) api('/api/quotes').then((r) => setS(stats(r.quotes))).catch(() => {}); }).catch(() => {});
  }, []);
  const first = me && me.name ? String(me.name).split(' ')[0] : '';
  return (
    <Shell title={first ? 'G\'day, ' + first : 'Overview'} actions={me && me.business && <Link href="/quotes/new" className="btn">+ New quote</Link>}>
      {s && (<>
        <div className="hello"><div className="mascot">🦺</div><div className="bubble">{nudge(s)}</div></div>
        <div className="stats">
          <div className="stat fire"><div className="big">🔥 {s.streak}</div><div className="lab">Week streak</div></div>
          <div className="stat"><div className="big">{s.thisWeek}</div><div className="lab">Quotes this week</div></div>
          <div className="stat win"><div className="big">{money0(s.wonValue)}</div><div className="lab">Won ({s.wonCount})</div></div>
          <div className="stat"><div className="big">{s.winRate == null ? '-' : s.winRate + '%'}</div><div className="lab">Win rate</div></div>
        </div>
      </>)}
      <div className="grid">
        {MODULES.map((m) => {
          const body = (<>
            <div className="row" style={{ alignItems: 'flex-start' }}><div className="mod-icon">{ICONS[m.id] || m.name[0]}</div><span className={'status ' + m.status}>{m.status === 'live' ? 'Live' : 'Soon'}</span></div>
            <h3>{m.name}</h3><div className="mute">{m.desc}</div></>);
          return m.status === 'live'
            ? <Link key={m.id} href={m.href} className="card mod">{body}</Link>
            : <div key={m.id} className="card mod soon">{body}</div>;
        })}
      </div>
    </Shell>
  );
}
