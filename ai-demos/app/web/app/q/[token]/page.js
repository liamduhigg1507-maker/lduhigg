import { db } from '../../../lib/server.js';
import { quoteHtml } from '../../../lib/quote.js';

export const dynamic = 'force-dynamic';

// Public page the customer opens from the email. The long random token is the only key. Print or Save as PDF from the browser.
export default async function PublicQuote({ params }) {
  const { token } = await params;
  const { data: q } = await db().from('quotes').select('*').eq('public_token', token).maybeSingle();
  if (!q || q.status === 'draft') return <div className="center-screen"><p>This quote is not available.</p></div>;
  const { data: c } = await db().from('clients').select('*').eq('id', q.client_id).maybeSingle();
  return <div style={{ background: '#fff', minHeight: '100vh', padding: 24 }}><div style={{ maxWidth: 680, margin: '0 auto' }} dangerouslySetInnerHTML={{ __html: quoteHtml(c, q) }} /></div>;
}
