// Pure quoting logic, ported from QuotingAgent.gs. No network here except callAi (so tests can run offline).
export const round2 = (n) => Math.round(n * 100) / 100;
export const money = (n) => Number(n).toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// One item per line: "Item | Unit | Price | Notes", "Item | Price", or "Item - $180".
export function parsePriceList(text) {
  const rows = [], errors = [];
  String(text || '').split(/\r?\n/).forEach((raw, idx) => {
    const line = raw.replace(/^\s*[-*\u2022]\s*/, '').trim();
    if (!line) return;
    const num = (s) => parseFloat(String(s).replace(/[$,\s]/g, ''));
    let item, unit = 'each', price, notes = '';
    const parts = line.split(/\t|\|/).map((p) => p.trim());
    if (parts.length >= 3) { item = parts[0]; unit = parts[1] || 'each'; price = num(parts[2]); notes = parts.slice(3).join(' | '); }
    else if (parts.length === 2) { item = parts[0]; price = num(parts[1]); }
    else {
      const m = line.match(/^(.*?)[\s:,-]+\$?\s*([\d,]+(?:\.\d+)?)\s*(?:\/\s*([A-Za-z]+))?$/);
      if (m) { item = m[1].trim(); price = num(m[2]); if (m[3]) unit = m[3]; }
    }
    if (item && isNaN(price) && /item/i.test(item) && /price/i.test(line)) return;
    if (!item || isNaN(price) || price < 0) { errors.push('line ' + (idx + 1) + ': ' + line.slice(0, 60)); return; }
    rows.push({ item, unit, price, notes });
  });
  return { rows, errors };
}

export function quoteSchema(itemNames) {
  return {
    type: 'object', additionalProperties: false,
    required: ['title', 'scope', 'lines', 'extras', 'assumptions', 'questions', 'confidence'],
    properties: {
      title: { type: 'string', description: 'Short job title, e.g. "Hot water system replacement"' },
      scope: { type: 'string', description: '2-3 plain sentences for the customer describing the work' },
      lines: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['item', 'qty', 'note'],
        properties: { item: { type: 'string', enum: itemNames }, qty: { type: 'number' }, note: { type: 'string' } } } },
      extras: { type: 'array', description: 'Only things the job clearly needs that are NOT on the price list',
        items: { type: 'object', additionalProperties: false, required: ['description', 'estimate'],
          properties: { description: { type: 'string' }, estimate: { type: 'number' } } } },
      assumptions: { type: 'array', items: { type: 'string' } },
      questions: { type: 'array', items: { type: 'string' } },
      confidence: { type: 'string', enum: ['high', 'medium', 'low'] }
    }
  };
}

export function buildPrompt(client, prices, job) {
  const system = 'You draft quotes for ' + client.business + ', an Australian trades business. ' +
    'Pick line items ONLY from the price list and choose sensible quantities. Never invent prices for listed items. ' +
    'If the job clearly needs something not on the list, put it in extras with a conservative ex-GST estimate. ' +
    'Write in plain Australian English. The tradie checks every quote before it is sent.\n\n' +
    'Business rules:\n' + (client.rules || '(none)') + '\n\nPrice list (ex GST):\n' +
    prices.map((p) => '- ' + p.item + ' | per ' + p.unit + ' | $' + p.price + (p.notes ? ' | ' + p.notes : '')).join('\n');
  const user = 'Job from the tradie:\n' + job.job + (job.address ? '\nAddress/suburb: ' + job.address : '') + (job.urgency ? '\nUrgency: ' + job.urgency : '');
  return { system, user };
}

// Cleans the AI's answer: only listed items, positive quantities.
export function cleanAi(text, prices) {
  let out;
  try { out = JSON.parse(String(text).replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')); } catch { throw new Error('Could not read the AI answer.'); }
  if (!out || typeof out !== 'object') throw new Error('Could not read the AI answer.');
  const names = prices.map((p) => p.item);
  out.lines = (out.lines || []).filter((l) => names.includes(l.item) && Number(l.qty) > 0);
  out.extras = out.extras || []; out.assumptions = out.assumptions || []; out.questions = out.questions || [];
  out.title = out.title || 'Quote'; out.scope = out.scope || ''; out.confidence = out.confidence || 'medium';
  return out;
}

// Prices and totals come from the price list, never from the AI.
export function priceUp(ai, prices, client) {
  const byName = {};
  prices.forEach((p) => { byName[p.item] = p; });
  const incGst = !!client.prices_include_gst;
  const lines = ai.lines.map((l) => {
    const p = byName[l.item];
    return { item: l.item, unit: p.unit, qty: Number(l.qty), price: Number(p.price), note: l.note || '', amount: round2(Number(p.price) * Number(l.qty)) };
  });
  const extras = ai.extras.map((x) => ({ description: x.description, estimate: round2(Number(x.estimate) || 0) }));
  let subtotal = lines.reduce((s, l) => s + l.amount, 0) + extras.reduce((s, x) => s + x.estimate, 0);
  let gst, total;
  if (incGst) { total = subtotal; gst = total / 11; subtotal = total - gst; } else { gst = subtotal * 0.1; total = subtotal + gst; }
  const depositPct = Number(client.deposit_pct) || 0;
  return { lines, extras, subtotal: round2(subtotal), gst: round2(gst), total: round2(total), deposit: round2(total * depositPct / 100), depositPct };
}

export async function callAi(provider, system, user, schema) {
  if (provider === 'claude') {
    const key = process.env.ANTHROPIC_API_KEY;
    if (!key) throw new Error('ANTHROPIC_API_KEY is not set.');
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model: 'claude-opus-5-5', max_tokens: 4000, system: system + '\n\nReply with ONLY a JSON object matching this JSON schema:\n' + JSON.stringify(schema), messages: [{ role: 'user', content: user }] })
    });
    const data = await res.json();
    if (!res.ok) throw new Error('Claude failed: ' + ((data.error && data.error.message) || res.status));
    return (data.content || []).map((c) => c.text || '').join('').trim();
  }
  const key = process.env.GEMINI_API_KEY || process.env.Gemini_API_Key;
  if (!key) throw new Error('GEMINI_API_KEY is not set.');
  const prompt = system + '\n\nReply with ONLY a JSON object (no markdown) matching this JSON schema:\n' + JSON.stringify(schema) + '\n\n' + user;
  const errors = [];
  for (const model of ['gemini-3.8-flash', 'gemini-3.5-flash-lite']) {
    let res;
    try {
      res = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent', {
        method: 'POST', headers: { 'x-goog-api-key': key, 'content-type': 'application/json' }, signal: AbortSignal.timeout(25000),
        body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 8000 } })
      });
    } catch (e) { errors.push(model + ': too slow, tried the next model'); continue; }
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      const parts = (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [];
      const text = parts.map((p) => p.text || '').join('').trim();
      if (text) return text;
      errors.push(model + ': empty answer');
    } else {
      errors.push(model + ' ' + res.status + ': ' + ((data.error && data.error.message) || '').slice(0, 200));
      if ([400, 401, 403].includes(res.status)) break;
    }
  }
  throw new Error('Gemini failed. ' + errors.join(' | '));
}

// Reads a photo or PDF of a price list with Gemini vision. base64 = file bytes.
export async function readPricePhoto(base64, mime) {
  const key = process.env.GEMINI_API_KEY || process.env.Gemini_API_Key;
  if (!key) throw new Error('GEMINI_API_KEY is not set.');
  const prompt = 'This is a photo or PDF of a tradesperson\'s price list. Read every item and price. Reply with ONLY a JSON object (no markdown): ' +
    '{"items":[{"item":"name","unit":"each|hour|m2|m|day|job","price":number,"notes":"short or empty"}],"unreadable":["anything you could not read with confidence"]}. ' +
    'Price is a plain number with no $ sign, exactly as written. Do not guess. If a price is unclear, put the item in unreadable instead.';
  for (const model of ['gemini-3.8-flash', 'gemini-3.5-flash-lite']) {
    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent', {
      method: 'POST', headers: { 'x-goog-api-key': key, 'content-type': 'application/json' },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }, { inline_data: { mime_type: mime, data: base64 } }] }], generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 8000 } })
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      const parts = (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [];
      const text = parts.map((p) => p.text || '').join('').trim();
      if (text) return parsePhotoItems(text);
    } else if ([400, 401, 403].includes(res.status)) break;
  }
  throw new Error('Could not read the photo.');
}

export function parsePhotoItems(text) {
  let data = {};
  try { data = JSON.parse(String(text || '{}').replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')); } catch { data = {}; }
  const items = [], unreadable = [];
  (Array.isArray(data.items) ? data.items : []).forEach((r) => {
    const item = String((r && r.item) || '').trim().slice(0, 120);
    const price = parseFloat(String(r && r.price !== undefined ? r.price : '').replace(/[$,\s]/g, ''));
    if (!item || isNaN(price) || price < 0 || price > 1000000) { if (item) unreadable.push(item); return; }
    items.push({ item, unit: String((r && r.unit) || 'each').trim().slice(0, 30) || 'each', price, notes: String((r && r.notes) || '').trim().slice(0, 200) });
  });
  (Array.isArray(data.unreadable) ? data.unreadable : []).forEach((u) => { if (u) unreadable.push(String(u).slice(0, 120)); });
  return { items, unreadable };
}

export const esc = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// HTML of the quote the customer sees (used in the email and on the public page).
export function quoteHtml(client, quote) {
  const rows = (quote.lines || []).map((l) => '<tr><td>' + esc(l.item) + (l.note ? '<br><small>' + esc(l.note) + '</small>' : '') + '</td><td style="text-align:right">' + esc(l.qty) + ' ' + esc(l.unit) + '</td><td style="text-align:right">$' + money(l.amount) + '</td></tr>').join('') +
    (quote.extras || []).map((x) => '<tr><td>' + esc(x.description) + '</td><td></td><td style="text-align:right">$' + money(x.estimate) + '</td></tr>').join('');
  const id = [client.abn ? 'ABN ' + esc(client.abn) : '', client.licence ? 'Licence ' + esc(client.licence) : '', client.phone ? esc(client.phone) : ''].filter(Boolean).join(' &middot; ');
  return '<div style="font:15px/1.5 Arial,sans-serif;color:#102027;max-width:640px">' +
    '<h2 style="margin:0">' + esc(client.business) + '</h2><div style="color:#52646b">' + id + '</div><hr>' +
    '<p>Hi ' + esc(quote.customer_name) + ',<br>Thanks for having us out. Here is your quote.</p>' +
    '<h3>' + esc(quote.title) + '</h3><p>' + esc(quote.scope) + '</p>' +
    '<table style="width:100%;border-collapse:collapse" cellpadding="6">' + rows + '</table><hr>' +
    '<p style="text-align:right">Subtotal $' + money(quote.subtotal) + '<br>GST $' + money(quote.gst) + '<br><b style="font-size:18px">Total $' + money(quote.total) + ' inc GST</b></p>' +
    (quote.deposit_pct > 0 ? '<p>Deposit to start: $' + money(quote.deposit) + ' (' + esc(quote.deposit_pct) + '%)</p>' : '') +
    (quote.assumptions && quote.assumptions.length ? '<p><b>Assumptions</b><br>- ' + quote.assumptions.map(esc).join('<br>- ') + '</p>' : '') +
    '<p>' + esc(client.terms || 'Payment due on completion.') + ' Valid for ' + esc(client.valid_days || 30) + ' days.</p>' +
    '<p>Just reply to this email to accept or ask a question.</p></div>';
}
