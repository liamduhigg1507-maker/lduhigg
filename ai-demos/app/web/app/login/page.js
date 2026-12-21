'use client';
import { useState } from 'react';
import { supabase } from '../../lib/browser.js';

export default function Login() {
  const [email, setEmail] = useState(''); const [msg, setMsg] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  async function go(e) {
    e.preventDefault(); setBusy(true); setErr(''); setMsg('');
    const { error } = await supabase().auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: window.location.origin + '/' } });
    setBusy(false);
    if (error) setErr(error.message); else setMsg('Check your email (and junk). Tap the link to sign in.');
  }
  return (<main><h1>Sign in</h1><p className="mute">Use the email address you gave us. We email you a link. No password.</p>
    <form onSubmit={go}><label>Email</label><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
      <button disabled={busy}>{busy ? 'Sending...' : 'Email me a sign-in link'}</button></form>
    {msg && <div className="ok">{msg}</div>}{err && <div className="err">{err}</div>}</main>);
}
