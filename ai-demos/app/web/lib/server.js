import { createClient } from '@supabase/supabase-js';

export function db() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
}

// Checks the Bearer token from the browser. Returns { email } or null.
export async function userFrom(req) {
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token) return null;
  const { data, error } = await db().auth.getUser(token);
  if (error || !data || !data.user || !data.user.email) return null;
  return { email: data.user.email.toLowerCase() };
}

export const isAdmin = (email) => String(process.env.ADMIN_EMAILS || '').toLowerCase().split(/[,\s;]+/).filter(Boolean).includes(email);

// The signed-in tradie's client row (or null).
export async function clientFor(email) {
  const { data } = await db().from('clients').select('*').eq('email', email).maybeSingle();
  return data;
}

export const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
