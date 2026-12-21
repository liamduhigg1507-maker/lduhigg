'use client';
import Shell from '../../components/Shell.js';
import { LEVELS, STEPS, talkUrl } from '../../lib/practice.js';

export default function Practice() {
  return (
    <Shell title="Practice">
      <div className="narrow">
        <div className="ok" style={{ marginTop: 0 }}>Pick a level. Tap Talk. Say "end practice" for coaching.</div>
        {LEVELS.map((l) => (
          <div key={l.id} className="panel" style={{ marginTop: 18 }}>
            <h3>Level {l.level}: {l.name}</h3>
            <div className="mute">{l.role}</div>
            <div style={{ margin: '8px 0 14px' }}>{l.blurb}</div>
            <a className="btn" href={talkUrl(l.agent)} target="_blank" rel="noreferrer">Talk to {l.name}</a>
          </div>
        ))}
        <div className="panel" style={{ marginTop: 18 }}>
          <h3>The 8 steps</h3>
          <ol style={{ margin: 0, paddingLeft: 22, display: 'grid', gap: 8 }}>{STEPS.map((s) => <li key={s}>{s}</li>)}</ol>
        </div>
      </div>
    </Shell>
  );
}
