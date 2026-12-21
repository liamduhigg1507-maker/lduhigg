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
