export const maxDuration = 60;
import { db, userFrom, clientFor, json } from '../../../lib/server.js';
import { buildPrompt, quoteSchema, callAi, cleanAi, priceUp, money, esc } from '../../../lib/quote.js';
import { sendEmail } from '../../../lib/email.js';

// GET: the signed-in tradie's quotes. POST: a new job -> AI draft -> saved as draft -> tradie gets an email.
export async function GET(req) {
  const user = await userFrom(req); if (!user) return json({ error: 'Not signed in' }, 401);
  const client = await clientFor(user.email); if (!client) return json({ error: 'No account for this email. Ask L Duhigg.' }, 403);
  const { data } = await db().from('quotes').select('id,created_at,customer_name,title,total,status,sent_at,followups_sent').eq('client_id', client.id).order('created_at', { ascending: false }).limit(100);
  return json({ business: client.business, quotes: data || [] });
}

export async function POST(req) {
  const user = await userFrom(req); if (!user) return json({ error: 'Not signed in' }, 401);
  const client = await clientFor(user.email); if (!client) return json({ error: 'No account for this email.' }, 403);
  const b = await req.json();
  if (!b.customer_name || !b.job) return json({ error: 'Customer name and job are needed.' }, 400);
  const { data: prices } = await db().from('price_items').select('*').eq('client_id', client.id);
  if (!prices || !prices.length) return json({ error: 'Your price list is empty. Add prices first.' }, 400);

  const { system, user: u } = buildPrompt(client, prices, { job: b.job, address: b.address, urgency: b.urgency });
  const text = await callAi(client.provider === 'claude' ? 'claude' : 'gemini', system, u, quoteSchema(prices.map((p) => p.item)));
  const ai = cleanAi(text, prices);
  const q = priceUp(ai, prices, client);

  const row = {
    client_id: client.id, customer_name: b.customer_name, customer_phone: b.customer_phone || '', customer_email: b.customer_email || '', address: b.address || '',
    job: b.job, urgency: b.urgency || '', title: ai.title, scope: ai.scope, lines: q.lines, extras: q.extras, assumptions: ai.assumptions, questions: ai.questions,
    confidence: ai.confidence, subtotal: q.subtotal, gst: q.gst, total: q.total, deposit: q.deposit, deposit_pct: q.depositPct, status: 'draft'
  };
  const { data: saved, error } = await db().from('quotes').insert(row).select('id').single();
  if (error) return json({ error: error.message }, 500);

  const link = (process.env.APP_URL || '') + '/quote/' + saved.id;
  try {
    await sendEmail({
      to: client.email, subject: 'Draft quote ready: ' + b.customer_name + ' - $' + money(q.total),
      text: 'Draft quote for ' + b.customer_name + ': $' + money(q.total) + ' inc GST. Check and approve: ' + link,
      html: '<p>New draft quote for <b>' + esc(b.customer_name) + '</b> (' + esc(ai.title) + ').</p><p><b>Total: $' + money(q.total) + ' inc GST</b></p><p><a href="' + link + '" style="background:#0d5c63;color:#fff;padding:12px 18px;border-radius:8px;text-decoration:none">Check and approve</a></p>'
    });
  } catch (e) { console.error(e); }
  return json({ id: saved.id });
}
