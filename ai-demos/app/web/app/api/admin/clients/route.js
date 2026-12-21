import { db, userFrom, isAdmin, json } from '../../../../lib/server.js';
import { parsePriceList } from '../../../../lib/quote.js';
import { sendEmail } from '../../../../lib/email.js';

// Admin only (ADMIN_EMAILS). Creates a client + their price list, and emails the tradie the app link.
export async function POST(req) {
  const user = await userFrom(req);
  if (!user || !isAdmin(user.email)) return json({ error: 'Admin only' }, 403);
  const b = await req.json();
  if (!b.paid) return json({ error: 'Tick that the client has paid first.' }, 400);
  if (!b.business || !b.tradie_name || !b.email) return json({ error: 'Business, tradie name and email are needed.' }, 400);
  const parsed = parsePriceList(b.prices || '');
  const { data: c, error } = await db().from('clients').insert({
    business: b.business, tradie_name: b.tradie_name, email: String(b.email).trim().toLowerCase(), abn: b.abn || '', licence: b.licence || '', phone: b.phone || '',
    prices_include_gst: !!b.prices_include_gst, deposit_pct: parseFloat(String(b.deposit_pct || '0').replace('%', '')) || 0,
    terms: b.terms || 'Payment due on completion.', rules: b.rules || '', provider: b.provider === 'claude' ? 'claude' : 'gemini'
  }).select('id').single();
  if (error) return json({ error: error.message }, 400);
  if (parsed.rows.length) await db().from('price_items').insert(parsed.rows.map((r) => ({ client_id: c.id, item: r.item, unit: r.unit, price: r.price, notes: r.notes })));
  const link = process.env.APP_URL || '';
  let emailNote = '';
  try {
    const r = await sendEmail({ to: String(b.email).trim(), subject: 'Your quoting agent is live', text: 'Hi ' + b.tradie_name + ', open ' + link + ' and sign in with this email address.',
      html: '<p>Hi ' + b.tradie_name + ',</p><p>Your quoting agent is ready. Open it on your phone and sign in with this email address (we email you a link, no password).</p><p><a href="' + link + '">' + link + '</a></p>' });
    if (!r.sent) emailNote = r.reason;
  } catch (e) { emailNote = e.message; }
  return json({ id: c.id, prices_added: parsed.rows.length, price_errors: parsed.errors, email_note: emailNote });
}
