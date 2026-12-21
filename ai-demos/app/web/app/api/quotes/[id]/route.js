import { db, userFrom, clientFor, json } from '../../../../lib/server.js';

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
  if (['open', 'replied', 'won', 'lost'].includes(b.status)) upd.status = b.status;
  if (typeof b.customer_email === 'string') upd.customer_email = b.customer_email.trim();
  const { error } = await db().from('quotes').update(upd).eq('id', id).eq('client_id', client.id);
  return error ? json({ error: error.message }, 500) : json({ ok: true });
}
