import assert from 'node:assert/strict';
import { parsePriceList, priceUp, cleanAi, parsePhotoItems, quoteHtml } from '../lib/quote.js';

const p = parsePriceList('Labour | hour | 110\nCall-out fee | each | 90\nTap washer | each | 45');
assert.equal(p.rows.length, 3); assert.equal(p.errors.length, 0);
assert.equal(parsePriceList('100$').rows.length, 0); assert.equal(parsePriceList('100$').errors.length, 1);
assert.equal(parsePriceList('Item | Price\nPaint - $180').rows.length, 1);

const prices = p.rows;
const ai = cleanAi('```json\n{"title":"Tap","scope":"x","lines":[{"item":"Labour","qty":1,"note":""},{"item":"Call-out fee","qty":1,"note":""},{"item":"Tap washer","qty":1,"note":""},{"item":"Made up","qty":2,"note":""}],"extras":[]}\n```', prices);
assert.equal(ai.lines.length, 3);
const q = priceUp(ai, prices, { prices_include_gst: false, deposit_pct: 20 });
assert.equal(q.total, 269.5); assert.equal(q.gst, 24.5); assert.equal(q.deposit, 53.9);
const q2 = priceUp(ai, prices, { prices_include_gst: true, deposit_pct: 0 });
assert.equal(q2.total, 245); assert.equal(q2.gst, 22.27);
const ph = parsePhotoItems('{"items":[{"item":"A","price":"$5"},{"item":"B","price":"x"}],"unreadable":["z"]}');
assert.equal(ph.items.length, 1); assert.equal(ph.unreadable.length, 2);
const html = quoteHtml({ business: 'Banjo <b>', abn: '1' }, { customer_name: 'Ken', title: 'Tap', scope: 's', lines: q.lines, extras: [], subtotal: q.subtotal, gst: q.gst, total: q.total, deposit: q.deposit, deposit_pct: 20 });
assert.ok(html.includes('&lt;b&gt;') && html.includes('269.50'));
console.log('quote logic: all tests passed');
{
  const t = priceUp({ lines: [{ item: 'Labour', qty: 2, note: '' }], extras: [{ description: 'Part', estimate: 10 }] }, [{ item: 'Labour', unit: 'hour', price: 110 }], { prices_include_gst: false, deposit_pct: 0 });
  assert.equal(t.total, 253); assert.equal(t.gst, 23);
  console.log('edit totals ok');
}
{
  const { dueFollowup, followupMessage } = await import('../lib/followups.js');
  const base = { status: 'open', customer_email: 'a@b.c', followups_sent: 0, sent_at: '2026-12-01T00:00:00Z' };
  const at = (d) => new Date(new Date(base.sent_at).getTime() + d * 86400000);
  assert.equal(dueFollowup(base, at(1)), 0); assert.equal(dueFollowup(base, at(2)), 1);
  assert.equal(dueFollowup({ ...base, followups_sent: 1 }, at(6)), 0); assert.equal(dueFollowup({ ...base, followups_sent: 1 }, at(7)), 2);
  assert.equal(dueFollowup({ ...base, followups_sent: 2 }, at(14)), 3); assert.equal(dueFollowup({ ...base, followups_sent: 3 }, at(30)), 0);
  assert.equal(dueFollowup({ ...base, status: 'won' }, at(10)), 0); assert.equal(dueFollowup({ ...base, status: 'replied' }, at(10)), 0);
  const m = followupMessage(1, { tradie_name: 'Dave', business: 'Test Plumbing', phone: '0400' }, { customer_name: 'Sam Test', title: 'Tap job', total: 319 }, 'https://x/q/1');
  assert.ok(m.text.includes('Hi Sam,') && m.subject.includes('Test Plumbing'));
  console.log('followup logic ok');
}
{
  const { quoteSteps, stats, weekStreak } = await import('../lib/ui.js');
  assert.deepEqual(quoteSteps({ status: 'draft' }).map((s) => s.state), ['done', 'next', 'todo', 'todo', 'todo']);
  assert.deepEqual(quoteSteps({ status: 'open', sent_at: 'x', followups_sent: 1 }).map((s) => s.state), ['done', 'done', 'done', 'next', 'todo']);
  assert.deepEqual(quoteSteps({ status: 'won', sent_at: 'x', followups_sent: 0 }).map((s) => s.state), ['done', 'done', 'todo', 'todo', 'todo']);
  const now = new Date('2026-12-21T10:00:00'); // a Monday
  const qs = [{ created_at: '2026-12-21T09:00:00', status: 'won', total: 100 }, { created_at: '2026-12-15T09:00:00', status: 'lost', total: 50 }, { created_at: '2026-12-08T09:00:00', status: 'open', total: 10 }, { created_at: '2026-11-20T09:00:00', status: 'draft', total: 1 }];
  assert.equal(weekStreak(qs, now), 3);
  const s = stats(qs, now); assert.equal(s.thisWeek, 1); assert.equal(s.winRate, 50); assert.equal(s.wonValue, 100); assert.equal(s.waiting, 1);
  assert.equal(weekStreak([], now), 0);
  console.log('ui helpers ok');
}
