'use client';
import { createClient } from '@supabase/supabase-js';

let sb;
export function supabase() {
  if (!sb) sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  return sb;
}

// Calls our own API with the signed-in user's token. Sends the user to /login if there is no session.
export async function api(path, opts = {}) {
  const { data } = await supabase().auth.getSession();
  const token = data && data.session && data.session.access_token;
  if (!token) { window.location.href = '/login' + window.location.hash; throw new Error('Not signed in'); }
  const res = await fetch(path, { ...opts, headers: { ...(opts.headers || {}), Authorization: 'Bearer ' + token, 'content-type': 'application/json' } });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || 'Something went wrong (' + res.status + ')');
  return body;
}
