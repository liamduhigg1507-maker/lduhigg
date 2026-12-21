import { db, json } from '../../../../lib/server.js';
import { dueFollowup, followupMessage } from '../../../../lib/followups.js';
import { sendEmail } from '../../../../lib/email.js';
export const maxDuration = 60;

// Runs every morning (see vercel.json). Vercel sends Authorization: Bearer CRON_SECRET.
export async function GET(req) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get('authorization') !== 'Bearer ' + secret) return json({ error: 'No' }, 401);
  const { data: quotes } = await db().from('quotes').select('*').eq('status', 'open').lt('followups_sent', 3).not('sent_at', 'is', null);
  const ids = [...new Set((quotes || []).map((q) => q.client_id))];
  const { data: clients } = ids.length ? await db().from('clients').select('*').in('id', ids) : { data: [] };
  const byId = {}; (clients || []).forEach((c) => { byId[c.id] = c; });
  let sent = 0; const problems = [];
  for (const q of quotes || []) {
    const step = dueFollowup(q); const client = byId[q.client_id];
    if (!step || !client) continue;
    try {
      const link = (process.env.APP_URL || '') + '/q/' + q.public_token;
      const m = followupMessage(step, client, q, link);
      const r = await sendEmail({ to: q.customer_email, fromName: client.tradie_name + ' - ' + client.business, replyTo: client.email, subject: m.subject, html: m.html, text: m.text });
      if (!r.sent) { problems.push(q.id + ': ' + r.reason); continue; }
      await db().from('quotes').update({ followups_sent: step }).eq('id', q.id);
      sent++;
    } catch (e) { problems.push(q.id + ': ' + e.message); }
  }
  return json({ checked: (quotes || []).length, sent, problems });
}
