import { db, userFrom, clientFor, json } from '../../../../../lib/server.js';
import { quoteHtml, money } from '../../../../../lib/quote.js';
import { sendEmail } from '../../../../../lib/email.js';

// Tradie taps Approve: the customer gets the quote by email, status becomes open (follow-ups chase it).
export async function POST(req, { params }) {
  const { id } = await params;
  const user = await userFrom(req); if (!user) return json({ error: 'Not signed in' }, 401);
  const client = await clientFor(user.email); if (!client) return json({ error: 'No account' }, 403);
  const { data: q } = await db().from('quotes').select('*').eq('id', id).eq('client_id', client.id).maybeSingle();
  if (!q) return json({ error: 'Not found' }, 404);
  if (q.status !== 'draft') return json({ error: 'This quote was already sent.' }, 400);
  if (!q.customer_email) return json({ error: 'Add the customer email first.' }, 400);
  const link = (process.env.APP_URL || '') + '/q/' + q.public_token;
  const result = await sendEmail({
    to: q.customer_email, fromName: client.tradie_name + ' - ' + client.business, replyTo: client.email,
    subject: 'Your quote from ' + client.business + ': ' + q.title,
    html: quoteHtml(client, q) + '<p style="font-size:13px;color:#52646b">View or print this quote: <a href="' + link + '">' + link + '</a></p>',
    text: 'Hi ' + q.customer_name + ', your quote for ' + q.title + ' is $' + money(q.total) + ' inc GST. View it: ' + link
  });
  if (!result.sent) return json({ error: result.reason }, 500);   // do not mark sent if it was not sent
  await db().from('quotes').update({ status: 'open', sent_at: new Date().toISOString() }).eq('id', id);
  return json({ ok: true });
}
