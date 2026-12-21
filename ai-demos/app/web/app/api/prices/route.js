export const maxDuration = 60;
import { db, userFrom, clientFor, json } from '../../../lib/server.js';
import { parsePriceList, readPricePhoto } from '../../../lib/quote.js';

export async function GET(req) {
  const user = await userFrom(req); if (!user) return json({ error: 'Not signed in' }, 401);
  const client = await clientFor(user.email); if (!client) return json({ error: 'No account' }, 403);
  const { data } = await db().from('price_items').select('*').eq('client_id', client.id).order('item');
  return json({ items: data || [] });
}

// POST { text } adds lines from pasted text. POST { photo (base64), mime } reads a photo with Gemini and adds yellow "check me" rows.
// DELETE { id } removes one item. Items with the same name are updated.
export async function POST(req) {
  const user = await userFrom(req); if (!user) return json({ error: 'Not signed in' }, 401);
  const client = await clientFor(user.email); if (!client) return json({ error: 'No account' }, 403);
  const b = await req.json();
  let items = [], unreadable = [], fromPhoto = false;
  if (b.photo) {
    const out = await readPricePhoto(b.photo, b.mime || 'image/jpeg');
    items = out.items; unreadable = out.unreadable; fromPhoto = true;
  } else {
    const out = parsePriceList(b.text); items = out.rows; unreadable = out.errors;
  }
  const { data: have } = await db().from('price_items').select('id,item').eq('client_id', client.id);
  const byName = {}; (have || []).forEach((h) => { byName[h.item.toLowerCase()] = h.id; });
  let added = 0, updated = 0;
  for (const it of items) {
    const row = { client_id: client.id, item: it.item, unit: it.unit, price: it.price, notes: it.notes || '', from_photo: fromPhoto };
    const existing = byName[it.item.toLowerCase()];
    if (existing) { await db().from('price_items').update(row).eq('id', existing); updated++; }
    else { await db().from('price_items').insert(row); added++; }
  }
  return json({ added, updated, unreadable });
}

export async function DELETE(req) {
  const user = await userFrom(req); if (!user) return json({ error: 'Not signed in' }, 401);
  const client = await clientFor(user.email); if (!client) return json({ error: 'No account' }, 403);
  const b = await req.json();
  await db().from('price_items').delete().eq('id', b.id).eq('client_id', client.id);
  return json({ ok: true });
}
