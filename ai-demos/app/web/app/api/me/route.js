import { userFrom, clientFor, isAdmin, json } from '../../../lib/server.js';

// Who is signed in: email, business (if a client), admin or not.
export async function GET(req) {
  const user = await userFrom(req); if (!user) return json({ error: 'Not signed in' }, 401);
  const client = await clientFor(user.email);
  return json({ email: user.email, business: client ? client.business : null, name: client ? client.tradie_name : null, admin: isAdmin(user.email) });
}
