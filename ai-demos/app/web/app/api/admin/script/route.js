import { userFrom, isAdmin, json } from '../../../../lib/server.js';
import { NOAH_SCRIPT } from '../../../../lib/noahScript.js';

// Admin only. Returns Noah's script so it never ships to non-admins.
export async function GET(req) {
  const user = await userFrom(req);
  if (!user || !isAdmin(user.email)) return json({ error: 'Admin only' }, 403);
  return json({ sections: NOAH_SCRIPT });
}
