'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Shell from '../components/Shell.js';
import { MODULES } from '../lib/modules.js';
import { api } from '../lib/browser.js';
import { stats } from '../lib/ui.js';
import { FOLLOWUP_DAYS } from '../lib/followups.js';
import { MiniSteps } from '../components/Bits.js';

const ICONS = { quoting: '🧾', followups: '📬', consulting: '💡', knowledge: '📚', enquiries: '💬' };
const money2 = (n) => Number(n).toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const when = (d) => new Date(d).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' });
const DAY = 86400000;
// When the next automatic chase goes out for an open quote, as plain words.
function nextChase(q) {
  const day = FOLLOWUP_DAYS[Number(q.followups_sent) || 0];
  if (!day || !q.sent_at) return 'done chasing';
  const left = Math.ceil((new Date(q.sent_at).getTime() + day * DAY - Date.now()) / DAY);
  return left <= 0 ? 'chasing today' : 'chase in ' + left + ' day' + (left > 1 ? 's' : '');
}
const money0 = (n) => '$' + Math.round(Number(n)).toLocaleString('en-AU');

const openValue = (qs) => qs.filter((x) => x.status === 'open').reduce((t, x) => t + Number(x.total || 0), 0);

function nudge(s) {
  if (s.drafts > 0) return 'You have ' + s.drafts + ' draft' + (s.drafts > 1 ? 's' : '') + ' waiting. Check and send ' + (s.drafts > 1 ? 'them' : 'it') + '!';
  if (s.thisWeek === 0) return s.streak > 0 ? 'Keep your ' + s.streak + ' week streak alive. Send a quote this week!' : 'Start a streak. Send your first quote this week!';
  if (s.waiting > 0) return s.waiting + ' quote' + (s.waiting > 1 ? 's are' : ' is') + ' out. I\'m chasing them for you.';
  return 'Nice work this week. Keep it rolling!';
}

// Dashboard: the tradie's numbers up top, then every section of the app as a card.
export default function Dashboard() {
  const [me, setMe] = useState(null); const [s, setS] = useState(null); const [qs, setQs] = useState([]); const [wanted, setWanted] = useState({});
  useEffect(() => {
    api('/api/me').then((m) => { setMe(m); if (m.business) api('/api/quotes').then((r) => { setS(stats(r.quotes)); setQs(r.quotes); }).catch(() => {}); }).catch(() => {});
  }, []);
  useEffect(() => { try { setWanted(JSON.parse(localStorage.getItem('halvyr-wanted') || '{}')); } catch (e) {} }, []);
  async function want(id) {
    const next = { ...wanted, [id]: true }; setWanted(next);
    try { localStorage.setItem('halvyr-wanted', JSON.stringify(next)); await api('/api/interest', { method: 'POST', body: JSON.stringify({ module: id }) }); } catch (e) {}
  }
  const first = me && me.name ? String(me.name).split(' ')[0] : '';
  return (
    <Shell title={first ? 'G\'day, ' + first : 'Overview'} actions={me && me.business && <Link href="/quotes/new" className="btn">+ New quote</Link>}>
      {s && (<div className="hello"><div className="mascot">🦺</div><div className="bubble">{nudge(s)}</div></div>)}
      <div className="dash">
        <div>
          {s && (<div className="stats">
            <div className="stat fire"><div className="big">🔥 {s.streak}</div><div className="lab">Week streak</div></div>
            <div className="stat"><div className="big">{s.thisWeek}</div><div className="lab">Quotes this week</div></div>
            <div className="stat win"><div className="big">{money0(s.wonValue)}</div><div className="lab">Won ({s.wonCount})</div></div>
            <div className="stat"><div className="big">{s.winRate == null ? '-' : s.winRate + '%'}</div><div className="lab">Win rate</div></div>
          </div>)}
          {me && me.business && (<>
            <div className="sec-title"><h2>Recent quotes</h2><Link href="/quotes">See all</Link></div>
            {qs.length === 0 ? <div className="card mute">No quotes yet. Tap + New quote to make your first one!</div> : (
              <div className="list">{qs.slice(0, 6).map((x) => (
                <Link key={x.id} href={'/quote/' + x.id} className="item">
                  <div><div style={{ fontWeight: 900 }}>{x.customer_name}</div><small>{when(x.created_at)} · <span className="num">${money2(x.total)}</span></small></div>
                  <div className="mute hide-sm">{x.title}</div>
                  <div style={{ display: 'grid', justifyItems: 'end', gap: 6 }}><span className={'status ' + x.status}>{x.status === 'open' ? 'sent' : x.status}</span><MiniSteps q={x} /></div>
                  <div className="num hide-sm">${money2(x.total)}</div>
                </Link>))}</div>)}
          </>)}
          <div className="sec-title" style={{ marginTop: 30 }}><h2>Your tools</h2></div>
          <div className="grid">
            {MODULES.map((m) => {
              const body = (<>
                <div className="row" style={{ alignItems: 'flex-start' }}><div className="mod-icon">{ICONS[m.id] || m.name[0]}</div><span className={'status ' + m.status}>{m.status === 'live' ? 'Live' : 'Soon'}</span></div>
                <h3>{m.name}</h3><div className="mute">{m.desc}</div></>);
              return m.status === 'live'
                ? <Link key={m.id} href={m.href} className="card mod">{body}</Link>
                : <div key={m.id} className="card mod soon">{body}
                    <button type="button" className={'btn ghost' + (wanted[m.id] ? ' done' : '')} style={{ marginTop: 14, minHeight: 40 }} disabled={!!wanted[m.id]} onClick={() => want(m.id)}>{wanted[m.id] ? '✓ We\'ll tell you' : 'Tell me when it\'s ready'}</button></div>;
            })}
          </div>
        </div>
        {s && (<aside>
          <div className="panel"><h3>Out with customers</h3>
            <div className="bigmoney">{money0(openValue(qs))}</div>
            <div className="mute">{s.waiting} quote{s.waiting === 1 ? '' : 's'} waiting for a yes</div></div>
          <div className="panel"><h3>Next chases</h3>
            {qs.filter((x) => x.status === 'open').slice(0, 5).map((x) => (
              <Link key={x.id} href={'/quote/' + x.id} className="prow"><span><b>{x.customer_name}</b></span><small>{nextChase(x)}</small></Link>
            ))}
            {s.waiting === 0 && <div className="mute">Nothing out right now.</div>}</div>
          <div className="panel"><h3>To do</h3>
            <div className="prow"><span>Drafts to approve</span><b>{s.drafts}</b></div>
            <div className="prow"><span>Quotes made this week</span><b>{s.thisWeek}</b></div>
            <div className="prow"><span>Jobs won</span><b>{s.wonCount}</b></div></div>
        </aside>)}
      </div>
    </Shell>
  );
}
