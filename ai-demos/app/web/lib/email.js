// Sends email through Resend or Brevo (set EMAIL_PROVIDER, EMAIL_API_KEY, EMAIL_FROM). With none set, it only logs.
export async function sendEmail({ to, subject, html, text, replyTo, fromName }) {
  const provider = (process.env.EMAIL_PROVIDER || '').toLowerCase();
  const from = process.env.EMAIL_FROM || '';
  if (!provider || !process.env.EMAIL_API_KEY || !from) {
    console.log('[email not configured] would send to', to, '|', subject);
    return { sent: false, reason: 'Email is not set up yet (EMAIL_PROVIDER, EMAIL_API_KEY, EMAIL_FROM).' };
  }
  if (provider === 'resend') {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST', headers: { Authorization: 'Bearer ' + process.env.EMAIL_API_KEY, 'content-type': 'application/json' },
      body: JSON.stringify({ from: fromName ? fromName + ' <' + from + '>' : from, to: [to], subject, html, text, reply_to: replyTo })
    });
    if (!res.ok) throw new Error('Email failed: ' + (await res.text()).slice(0, 200));
    return { sent: true };
  }
  if (provider === 'brevo') {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST', headers: { 'api-key': process.env.EMAIL_API_KEY, 'content-type': 'application/json' },
      body: JSON.stringify({ sender: { email: from, name: fromName || undefined }, to: [{ email: to }], subject, htmlContent: html, textContent: text, replyTo: replyTo ? { email: replyTo } : undefined })
    });
    if (!res.ok) throw new Error('Email failed: ' + (await res.text()).slice(0, 200));
    return { sent: true };
  }
  throw new Error('Unknown EMAIL_PROVIDER: ' + provider);
}
