'use client';
import { Fragment, useEffect, useState } from 'react';
import { quoteSteps } from '../lib/ui.js';

// Follow-up progress: Draft > Sent > Day 2 > Day 7 > Day 14.
export function Steps({ q }) {
  const steps = quoteSteps(q);
  return (<div className="steps">{steps.map((s, i) => (<Fragment key={s.label}>
    {i > 0 && <div className={'bar' + (s.state === 'done' ? ' done' : '')} />}
    <div className={'step ' + s.state}><div className="ball">{s.state === 'done' ? '✓' : ''}</div><small>{s.label}</small></div>
  </Fragment>))}</div>);
}
export function MiniSteps({ q }) {
  return (<div className="mini-steps" title="Follow-up progress">{quoteSteps(q).map((s) => <i key={s.label} className={s.state} />)}</div>);
}

// A short burst of confetti. Shown when a quote is won.
export function Confetti({ on }) {
  const [bits, setBits] = useState([]);
  useEffect(() => {
    if (!on) return;
    const colours = ['#DE6941', '#2F8A5F', '#173C35', '#F2B84B', '#7A4FB0', '#EFE9DC'];
    setBits(Array.from({ length: 90 }, (_, i) => ({ left: Math.random() * 100, delay: Math.random() * 0.6, dur: 1.8 + Math.random() * 1.6, c: colours[i % colours.length] })));
    const t = setTimeout(() => setBits([]), 4200); return () => clearTimeout(t);
  }, [on]);
  if (!bits.length) return null;
  return (<div className="confetti">{bits.map((b, i) => <i key={i} style={{ left: b.left + '%', background: b.c, animationDelay: b.delay + 's', animationDuration: b.dur + 's' }} />)}</div>);
}
