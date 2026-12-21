import { userFrom, clientFor, json } from '../../../lib/server.js';
import { sendEmail } from '../../../lib/email.js';
import { moduleById } from '../../../lib/modules.js';

// A client tapped "Tell me when it's ready" on a coming-soon tool. Emails the owner (EMAIL_FROM) so we know what to build first.
export async function POST(req) {
  const user = await userFrom(req); if (!user) return json({ error: 'Not signed in' }, 401);
  const b = await req.json().catch(() => ({}));
  const mod = moduleById(String(b.module || ''));
  if (!mod || mod.status !== 'soon') return json({ error: 'Unknown tool' }, 400);
  const client = await clientFor(user.email);
  const who = (client ? client.tradie_name + ' (' + client.business + ')' : user.email);
  try {
    await sendEmail({ to: process.env.EMAIL_FROM, subject: 'Interest: ' + mod.name, text: who + ' wants to hear when "' + mod.name + '" is ready. Reply to ' + user.email + '.', fromName: 'Halvyr' });
  } catch (e) { return json({ error: 'Could not send: ' + e.message }, 500); }
  return json({ ok: true });
}
