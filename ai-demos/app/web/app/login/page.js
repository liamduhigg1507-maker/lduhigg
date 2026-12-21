'use client';
import { useEffect, useState } from 'react';
import { supabase } from '../../lib/browser.js';

export default function Login() {
  const [email, setEmail] = useState(''); const [msg, setMsg] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  // Arriving from the email link: Supabase reads the token from the address, then we go to the dashboard.
  useEffect(() => {
    const sb = supabase();
    sb.auth.getSession().then(({ data }) => { if (data && data.session) window.location.replace('/'); });
    const { data: sub } = sb.auth.onAuthStateChange((ev, session) => { if (session) window.location.replace('/'); });
    const h = new URLSearchParams(window.location.hash.slice(1));
    if (h.get('error_description')) setErr(h.get('error_description').replace(/\+/g, ' '));
    return () => sub.subscription.unsubscribe();
  }, []);
  async function go(e) {
    e.preventDefault(); setBusy(true); setErr(''); setMsg('');
    const { error } = await supabase().auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: window.location.origin + '/login' } });
    setBusy(false);
    if (error) setErr(error.message); else setMsg('Check your email (and junk). Open the link on THIS device: you get signed in where you tap it.');
  }
  return (
    <div className="center-screen"><div style={{ width: '100%', maxWidth: 380, textAlign: 'center' }}>
      <svg width="40" height="40" viewBox="0 0 24 24" style={{ marginBottom: 20 }}><path d="M12 3 22 20H2z" fill="currentColor" /></svg>
      <h1 style={{ marginBottom: 8 }}>Log in to Halvyr</h1><p className="mute">We email you a link. No password.</p>
      <form onSubmit={go} style={{ textAlign: 'left' }}><input type="email" required placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" style={{ marginTop: 20 }} />
        <button className="btn block" disabled={busy}>{busy ? 'Sending...' : 'Continue with Email'}</button></form>
      {msg && <div className="ok">{msg}</div>}{err && <div className="err">{err}</div>}
    </div></div>
  );
}
