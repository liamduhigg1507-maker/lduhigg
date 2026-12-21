import { db, userFrom, clientFor, json } from '../../../../lib/server.js';
import { priceUp } from '../../../../lib/quote.js';

export async function GET(req, { params }) {
  const { id } = await params;
  const user = await userFrom(req); if (!user) return json({ error: 'Not signed in' }, 401);
  const client = await clientFor(user.email); if (!client) return json({ error: 'No account' }, 403);
  const { data } = await db().from('quotes').select('*').eq('id', id).eq('client_id', client.id).maybeSingle();
  if (!data) return json({ error: 'Not found' }, 404);
  return json({ quote: data, client: { business: client.business } });
}

// PATCH: change status (replied, won, lost) or fix the customer email on a draft.
export async function PATCH(req, { params }) {
  const { id } = await params;
  const user = await userFrom(req); if (!user) return json({ error: 'Not signed in' }, 401);
  const client = await clientFor(user.email); if (!client) return json({ error: 'No account' }, 403);
  const b = await req.json();
  const upd = {};
  // Edit a draft: { title, scope, lines:[{item,qty,note}], extras:[{description,estimate}] }. Prices come from the price list; totals are recalculated here.
  if (b.edit) {
    const { data: cur } = await db().from('quotes').select('status').eq('id', id).eq('client_id', client.id).maybeSingle();
    if (!cur) return json({ error: 'Not found' }, 404);
    if (cur.status !== 'draft') return json({ error: 'Only drafts can be edited.' }, 400);
    const { data: prices } = await db().from('price_items').select('*').eq('client_id', client.id);
    const names = new Set((prices || []).map((p) => p.item));
    const e = b.edit;
    const lines = (e.lines || []).filter((l) => Number(l.qty) > 0);
    for (const l of lines) if (!names.has(l.item)) return json({ error: 'Not on your price list: ' + l.item }, 400);
    const extras = (e.extras || []).filter((x) => String(x.description || '').trim());
    const t = priceUp({ lines, extras }, prices || [], client);
    upd.title = String(e.title || '').slice(0, 200); upd.scope = String(e.scope || '').slice(0, 2000);
    upd.lines = t.lines; upd.extras = t.extras; upd.subtotal = t.subtotal; upd.gst = t.gst; upd.total = t.total; upd.deposit = t.deposit; upd.deposit_pct = t.depositPct;
  }
  if (['open', 'replied', 'won', 'lost'].includes(b.status)) upd.status = b.status;
  if (typeof b.customer_email === 'string') upd.customer_email = b.customer_email.trim();
  const { error } = await db().from('quotes').update(upd).eq('id', id).eq('client_id', client.id);
  return error ? json({ error: error.message }, 500) : json({ ok: true });
}
