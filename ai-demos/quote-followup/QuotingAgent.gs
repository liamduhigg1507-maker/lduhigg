/**
 * Quoting agent (Google Sheets + Forms + Apps Script + Claude).
 *
 * Lives in the SAME Apps Script project as Code.gs (the follow-up script).
 *
 * How it works:
 *  1. The tradie fills in the "New quote request" form on their phone
 *     (customer details + a description of the job, in their own words).
 *  2. Claude reads the job against the client's own price list and rules and
 *     picks the line items and quantities. Prices always come from the price
 *     list sheet, never from the AI. Anything not on the list is flagged as
 *     an "extra" for the tradie to check.
 *  3. A branded Google Doc quote is created and a row is added to the
 *     Quotes sheet with Status "Draft". The tradie gets an email with the link.
 *  4. The tradie checks the doc, edits it if needed, then changes Status to
 *     "Approved". The quote goes to the customer as a PDF from the tradie's
 *     name, Status becomes "Open", and Code.gs starts the day 2/7/14 chase.
 *
 * One-time setup (laptop, about 5 minutes):
 *  - Paste this file into the sheet's Apps Script project next to Code.gs.
 *  - Project Settings > Script Properties > add the key for your provider:
 *      GEMINI_API_KEY    (FREE, from aistudio.google.com/api-keys) when provider is 'gemini'
 *      ANTHROPIC_API_KEY (paid, from console.anthropic.com) when provider is 'claude'
 *    Never paste a key into this file.
 *  - Run setupQuotingAgent once and allow the permissions.
 *  - Fill in the "Price list" and "Quote settings" tabs.
 */

const QA = {
  provider: 'gemini',          // 'gemini' = FREE (testing/demo). 'claude' = paid, best quality, use for paying clients
  geminiModels: ['gemini-3.8-flash', 'gemini-3.5-flash-lite'],  // tries the second if the first fails
  model: 'claude-opus-5-5',
  effort: 'low',               // 'medium' = more careful, but slower
  priceSheet: 'Price list',
  settingsSheet: 'Quote settings',
  requestSheet: 'Quote requests',
  quotesSheet: 'Quotes',       // same sheet Code.gs chases
  folderName: 'Quotes (PDF + Docs)'
};

// ---------- hosted mode (many clients in one sheet) ----------
// Normal sheet: CLIENT is null and every tab has its plain name ("Price list").
// Hosted "HQ" sheet: each client has tabs named "CODE: Price list", "CODE: Quote settings",
// "CODE: Quotes", "CODE: Quote requests". Every entry point calls useClient_(code) first.
let CLIENT = null;
function useClient_(code) { CLIENT = code ? { code: String(code) } : null; }
function tab_(base) { return CLIENT ? CLIENT.code + ': ' + base : base; }
function clientFromTabName_(name) {
  const m = String(name || '').match(/^([A-Z0-9]{2,12}): (.+)$/);
  return m ? { code: m[1], base: m[2] } : null;
}
function hostedCodes_() {
  const seen = {};
  SpreadsheetApp.getActive().getSheets().forEach(function (sh) {
    const c = clientFromTabName_(sh.getName());
    if (c && c.base === QA.quotesSheet) seen[c.code] = true;
  });
  return Object.keys(seen);
}
// Customers reply to a plus-address of the script owner's inbox (liam+CODE@gmail.com). forwardReplies_ passes
// each reply to the tradie. In a normal sheet there is no reply-to: replies go to the sender's own inbox.
function replyAddress_() {
  if (!CLIENT) return '';
  const me = Session.getEffectiveUser().getEmail(), at = me.indexOf('@');
  return me.slice(0, at) + '+' + CLIENT.code.toLowerCase() + me.slice(at);
}

// ---------- setup ----------

function addQuotingMenu() {
  SpreadsheetApp.getUi().createMenu('Quoting agent')
    .addItem('Draft quote from selected request', 'draftFromSelectedRequest')
    .addItem('Send approved quotes now', 'sendApprovedQuotes')
    .addSeparator()
    .addItem('Set up everything (one click)', 'setUpEverything')
    .addItem('Set up form only', 'setupQuotingAgent')
    .addToUi();
}

function setupQuotingAgent() {
  const ss = SpreadsheetApp.getActive();

  let price = ss.getSheetByName(tab_(QA.priceSheet));
  if (!price) {
    price = ss.insertSheet(QA.priceSheet);
    price.getRange(1, 1, 1, 4).setValues([['Item', 'Unit', 'Price ex GST', 'Notes for the AI']]).setFontWeight('bold');
    price.getRange(2, 1, 12, 4).setValues([
      ['Call-out fee', 'each', 120, 'Every job that needs a visit'],
      ['Labour', 'hour', 110, 'Round to the nearest half hour'],
      ['Apprentice labour', 'hour', 65, 'Only on jobs over 4 hours'],
      ['Tap replacement (mixer)', 'each', 180, 'Labour included, tap supplied by customer'],
      ['Supply mixer tap (mid range)', 'each', 240, ''],
      ['Toilet cistern repair', 'each', 160, 'Includes inlet/outlet valve'],
      ['Toilet replacement (supply + install)', 'each', 890, 'Standard close-coupled suite'],
      ['Hot water system 250L electric (supply + install)', 'each', 2150, 'Includes removal of old unit'],
      ['Hot water system 26L gas continuous (supply + install)', 'each', 2650, 'Gas compliance cert included'],
      ['Blocked drain clear (jet)', 'each', 380, 'Up to 1 hour on site'],
      ['CCTV drain camera inspection', 'each', 290, ''],
      ['Materials and consumables', 'job', 45, 'Small jobs only']
    ]);
    price.setFrozenRows(1);
    price.autoResizeColumns(1, 4);
  }

  let set = ss.getSheetByName(tab_(QA.settingsSheet));
  if (!set) {
    set = ss.insertSheet(QA.settingsSheet);
    set.getRange(1, 1, 1, 2).setValues([['Setting', 'Value']]).setFontWeight('bold');
    set.getRange(2, 1, 12, 2).setValues([
      ['Business name', CONFIG.businessName],
      ['Tradie name', CONFIG.tradieName],
      ['ABN', ''],
      ['Licence number', ''],
      ['Phone', ''],
      ['Owner email (gets the drafts)', Session.getActiveUser().getEmail()],
      ['Prices include GST?', 'No'],
      ['Quote valid for (days)', 30],
      ['Deposit %', 0],
      ['Payment terms', 'Payment due on completion.'],
      ['AI provider', QA.provider],
      ['Rules for the AI', 'Always add a call-out fee. Round labour up to the nearest half hour. If the job is unclear, quote the most likely scope and list questions to check.']
    ]);
    set.setColumnWidth(1, 240); set.setColumnWidth(2, 520);
  }

  let quotes = ss.getSheetByName(tab_(QA.quotesSheet));
  if (!quotes) {
    quotes = ss.insertSheet(QA.quotesSheet);
    quotes.getRange(1, 1, 1, 11).setValues([['Customer', 'Phone', 'Email', 'Job', 'Amount', 'Quote sent',
      'Status', 'Follow-up 1', 'Follow-up 2', 'Follow-up 3', 'Notes']]).setFontWeight('bold');
    quotes.setFrozenRows(1);
  }

  // The tradie's phone form.
  const form = FormApp.create('New quote request: ' + setting_('Business name'));
  form.setDescription('Fill this in after a site visit or phone call. The quoting agent drafts the quote and emails you the link to check.');
  form.addTextItem().setTitle('Customer name').setRequired(true);
  form.addTextItem().setTitle('Customer email').setRequired(true);
  form.addTextItem().setTitle('Customer phone');
  form.addTextItem().setTitle('Job address / suburb');
  form.addParagraphTextItem().setTitle('Describe the job').setHelpText('Write it like you would tell a mate: what is broken, what you saw, sizes, access, anything unusual.').setRequired(true);
  form.addMultipleChoiceItem().setTitle('How urgent?').setChoiceValues(['Today', 'This week', 'No rush']);
  form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());
  SpreadsheetApp.flush();

  // Rename the new responses tab.
  const respSheet = ss.getSheets().find(s => {
    const url = s.getFormUrl && s.getFormUrl();
    return url && url.indexOf(form.getId()) !== -1;
  });
  if (respSheet && !ss.getSheetByName(QA.requestSheet)) respSheet.setName(QA.requestSheet);

  // Triggers (removes old copies first so it is safe to run twice).
  ScriptApp.getProjectTriggers()
    .filter(t => ['onQuoteRequest', 'onQuoteEdit'].indexOf(t.getHandlerFunction()) !== -1)
    .forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('onQuoteRequest').forSpreadsheet(ss).onFormSubmit().create();
  ScriptApp.newTrigger('onQuoteEdit').forSpreadsheet(ss).onEdit().create();

  const msg = 'Quoting agent is set up.\n\nForm for your phone (bookmark it):\n' + form.getPublishedUrl() +
    '\n\nEdit the form:\n' + form.getEditUrl() + '\n\nSheet:\n' + ss.getUrl() +
    '\n\nNext: fill in the Price list and Quote settings tabs, and add GEMINI_API_KEY (free) or ANTHROPIC_API_KEY in Script Properties.';
  Logger.log(msg);
  MailApp.sendEmail(setting_('Owner email (gets the drafts)') || Session.getActiveUser().getEmail(),
    'Quoting agent links', msg);
}


// ---------- one-click client setup ----------
// Menu: Quoting agent > Set up everything. Does steps 4, 5 and 6 of the client checklist:
// asks for the AI key (once), builds the form and triggers, and deploys the web app for the
// "Approve and send" button. If the web app step can't be done, the quote flow still works:
// the email just says "change Status to Approved" instead of showing the button.
//
// The web app step calls the Apps Script API as the person running it, so it needs:
//  - appsscript.json oauthScopes that include .../auth/script.deployments and .../auth/script.projects
//    (once oauthScopes is set it must list EVERY scope the project uses), and
//  - "Google Apps Script API" switched ON at script.google.com/home/usersettings.
// NOT tested live yet. Test on a second Google account before sending to a client.
function setUpEverything() {
  const ui = SpreadsheetApp.getUi();
  const props = PropertiesService.getScriptProperties();
  const keyName = provider_() === 'claude' ? 'ANTHROPIC_API_KEY' : 'GEMINI_API_KEY';

  if (!props.getProperty(keyName)) {
    const r = ui.prompt('Paste your ' + keyName + ' (kept private in this sheet\'s script settings):');
    if (r.getSelectedButton() !== ui.Button.OK || !r.getResponseText().trim()) {
      ui.alert('Stopped: no key added. Run Set up everything again when you have it.');
      return;
    }
    props.setProperty(keyName, r.getResponseText().trim());
  }

  setupQuotingAgent();

  const web = ensureWebApp_();
  ui.alert(web.ok
    ? 'All set. The form link was emailed to you. The Approve and send button is on.'
    : 'Form is set up and the form link was emailed to you.\n\nThe Approve and send button is NOT on yet: ' + web.reason +
      '\n\nQuotes still work: change Status to Approved in the Quotes tab to send one.');
}

function ensureWebApp_() {
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty('WEBAPP_URL')) return { ok: true, url: props.getProperty('WEBAPP_URL') };
  try {
    const base = 'https://script.googleapis.com/v1/projects/' + ScriptApp.getScriptId();
    const call = function (path, body) {
      const res = UrlFetchApp.fetch(base + path, {
        method: 'post', contentType: 'application/json', muteHttpExceptions: true,
        headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
        payload: JSON.stringify(body)
      });
      if (res.getResponseCode() >= 300) throw new Error(res.getContentText().slice(0, 300));
      return JSON.parse(res.getContentText());
    };
    const version = call('/versions', { description: 'Quoting agent setup' });
    const dep = call('/deployments', { versionNumber: version.versionNumber, manifestFileName: 'appsscript', description: 'Approve and send button' });
    const url = 'https://script.google.com/macros/s/' + dep.deploymentId + '/exec';
    props.setProperty('WEBAPP_URL', url);
    return { ok: true, url: url };
  } catch (err) {
    return { ok: false, reason: String(err && err.message ? err.message : err).slice(0, 300) };
  }
}

// ---------- triggers ----------

function onQuoteRequest(e) {
  if (!e || !e.range) return;
  const sheet = e.range.getSheet(), name = sheet.getName();
  const c = clientFromTabName_(name);
  if (c) {
    if (c.base !== QA.requestSheet) return;
    useClient_(c.code);
  } else {
    if (name !== QA.requestSheet) return;
    useClient_(null);
  }
  draftQuote_(requestFromRow_(sheet, e.range.getRow()));
}

function draftFromSelectedRequest() {
  const sheet = SpreadsheetApp.getActiveSheet();
  if (sheet.getName() !== QA.requestSheet) {
    SpreadsheetApp.getUi().alert('Click a row on the "' + QA.requestSheet + '" tab first.');
    return;
  }
  draftQuote_(requestFromRow_(sheet, sheet.getActiveRange().getRow()));
}

function onQuoteEdit(e) {
  if (!e || !e.range) return;
  const sheet = e.range.getSheet();
  const c = clientFromTabName_(sheet.getName());
  useClient_(c ? c.code : null);
  if (sheet.getName() !== tab_(QA.quotesSheet) || e.range.getColumn() !== 7 || e.range.getRow() < 2) return;
  if (String(e.value || '').trim().toLowerCase() === 'approved') sendQuote_(sheet, e.range.getRow());
}

function sendApprovedQuotes() {
  const sheet = SpreadsheetApp.getActive().getSheetByName(tab_(QA.quotesSheet));
  const last = sheet.getLastRow();
  if (last < 2) return;
  const statuses = sheet.getRange(2, 7, last - 1, 1).getValues();
  statuses.forEach((s, i) => {
    if (String(s[0]).trim().toLowerCase() === 'approved') sendQuote_(sheet, i + 2);
  });
}

// ---------- drafting ----------

function requestFromRow_(sheet, row) {
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const vals = sheet.getRange(row, 1, 1, headers.length).getValues()[0];
  const get = name => {
    const i = headers.indexOf(name);
    return i === -1 ? '' : String(vals[i] || '').trim();
  };
  return {
    name: get('Customer name'), email: get('Customer email'), phone: get('Customer phone'),
    address: get('Job address / suburb'), job: get('Describe the job'), urgency: get('How urgent?')
  };
}

function draftQuote_(req) {
  const owner = setting_('Owner email (gets the drafts)');
  try {
    const prices = priceList_();
    if (!prices.length) throw new Error('The Price list tab is empty.');
    const ai = askClaudeForQuote_(req, prices);
    const q = priceUp_(ai, prices);
    const doc = buildQuoteDoc_(req, ai, q);

    const quotes = SpreadsheetApp.getActive().getSheetByName(tab_(QA.quotesSheet));
    quotes.appendRow([req.name, req.phone, req.email, ai.title, round2_(q.total), '', 'Draft', '', '', '',
      'Quote doc: ' + doc.getUrl() + (q.extras.length ? ' | CHECK EXTRAS' : '')]);

    const lines = q.lines.map(l => '- ' + l.qty + ' x ' + l.item + ' = $' + money_(l.amount)).join('\n');
    const extras = q.extras.map(x => '- ' + x.description + ' (AI estimate $' + money_(x.estimate) + ', please check)').join('\n');
    const approveUrl = approveLink_(doc.getId());
    const how = approveUrl
      ? 'Happy with it? Tap "Approve and send" and it goes to the customer as a PDF:\n' + approveUrl
      : 'Happy with it? In the Quotes tab change Status to Approved and it goes to the customer as a PDF.';
    const text = 'New draft quote for ' + req.name + ' (' + ai.title + ').\n\n' + lines +
      (extras ? '\n\nNot on your price list:\n' + extras : '') +
      '\n\nTotal: $' + money_(q.total) + ' inc GST\nConfidence: ' + ai.confidence +
      (ai.questions.length ? '\n\nWorth checking with the customer:\n- ' + ai.questions.join('\n- ') : '') +
      '\n\nCheck or edit the quote here:\n' + doc.getUrl() + '\n\n' + how;
    const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const btn = (href, label, bg) => '<a href="' + href + '" style="display:inline-block;padding:14px 22px;margin:6px 8px 6px 0;' +
      'background:' + bg + ';color:#fff;text-decoration:none;border-radius:8px;font:600 16px Arial,sans-serif">' + label + '</a>';
    const html = '<div style="font:15px/1.5 Arial,sans-serif;color:#102027">' +
      '<p>New draft quote for <b>' + esc(req.name) + '</b> (' + esc(ai.title) + ').</p>' +
      '<p>' + esc(lines).replace(/\n/g, '<br>') + '</p>' +
      (extras ? '<p><b>Not on your price list:</b><br>' + esc(extras).replace(/\n/g, '<br>') + '</p>' : '') +
      '<p style="font-size:18px"><b>Total: $' + money_(q.total) + ' inc GST</b></p>' +
      (ai.questions.length ? '<p><b>Worth checking with the customer:</b><br>- ' + ai.questions.map(esc).join('<br>- ') + '</p>' : '') +
      '<p>' + (approveUrl ? btn(approveUrl, 'Approve and send', '#0d5c63') : '') + btn(doc.getUrl(), 'Check or edit the quote', '#52646b') + '</p>' +
      (approveUrl ? '' : '<p>Happy with it? In the Quotes tab change Status to Approved and it goes to the customer as a PDF.</p>') +
      '</div>';
    MailApp.sendEmail(owner, 'Draft quote ready: ' + req.name + ' - $' + money_(q.total), text, { htmlBody: html });
  } catch (err) {
    MailApp.sendEmail(owner, 'Quote could not be drafted: ' + (req.name || 'new request'),
      'The quoting agent hit a problem: ' + err.message + '\n\nJob: ' + req.job +
      '\n\nYou can try again from the sheet: Quoting agent > Draft quote from selected request.');
    throw err;
  }
}

function askClaudeForQuote_(req, prices) {
  const itemNames = prices.map(p => p.item);
  const schema = {
    type: 'object',
    additionalProperties: false,
    required: ['title', 'scope', 'lines', 'extras', 'assumptions', 'questions', 'confidence'],
    properties: {
      title: { type: 'string', description: 'Short job title, e.g. "Hot water system replacement"' },
      scope: { type: 'string', description: '2-3 plain sentences for the customer describing the work' },
      lines: {
        type: 'array',
        items: {
          type: 'object', additionalProperties: false, required: ['item', 'qty', 'note'],
          properties: {
            item: { type: 'string', enum: itemNames },
            qty: { type: 'number' },
            note: { type: 'string' }
          }
        }
      },
      extras: {
        type: 'array',
        description: 'Only things the job clearly needs that are NOT on the price list',
        items: {
          type: 'object', additionalProperties: false, required: ['description', 'estimate'],
          properties: { description: { type: 'string' }, estimate: { type: 'number' } }
        }
      },
      assumptions: { type: 'array', items: { type: 'string' } },
      questions: { type: 'array', items: { type: 'string' } },
      confidence: { type: 'string', enum: ['high', 'medium', 'low'] }
    }
  };

  const system = 'You draft quotes for ' + setting_('Business name') + ', an Australian trades business. ' +
    'Pick line items ONLY from the price list and choose sensible quantities. Never invent prices for listed items. ' +
    'If the job clearly needs something not on the list, put it in extras with a conservative ex-GST estimate. ' +
    'Write in plain Australian English. The tradie checks every quote before it is sent.\n\n' +
    'Business rules:\n' + setting_('Rules for the AI') + '\n\nPrice list (ex GST):\n' +
    prices.map(p => '- ' + p.item + ' | per ' + p.unit + ' | $' + p.price + (p.notes ? ' | ' + p.notes : '')).join('\n');

  const user = 'Job from the tradie:\n' + req.job +
    (req.address ? '\nAddress/suburb: ' + req.address : '') +
    (req.urgency ? '\nUrgency: ' + req.urgency : '');

  const text = provider_() === 'gemini' ? callGemini_(system, user, schema) : callClaude_(system, user, schema);
  let out;
  try { out = JSON.parse(text); } catch (e) { throw new Error('Could not read the AI answer.'); }
  if (!out || typeof out !== 'object') throw new Error('Could not read the AI answer.');
  out.lines = (out.lines || []).filter(l => itemNames.indexOf(l.item) !== -1 && Number(l.qty) > 0);
  out.extras = out.extras || []; out.assumptions = out.assumptions || []; out.questions = out.questions || [];
  return out;
}

function callClaude_(system, user, schema) {
  const key = PropertiesService.getScriptProperties().getProperty('ANTHROPIC_API_KEY');
  if (!key) throw new Error('Add ANTHROPIC_API_KEY in Project Settings > Script Properties.');
  const body = {
    model: QA.model,
    max_tokens: 8000,
    system: system,
    fallbacks: 'default',
    output_config: { effort: QA.effort, format: { type: 'json_schema', schema: schema } },
    messages: [{ role: 'user', content: user }]
  };
  const res = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
    method: 'post',
    contentType: 'application/json',
    headers: {
      'x-api-key': key,
      'anthropic-version': '2026-10-21',
      'anthropic-beta': 'server-side-fallback-2026-07-01'
    },
    payload: JSON.stringify(body),
    muteHttpExceptions: true
  });
  const code = res.getResponseCode();
  const data = JSON.parse(res.getContentText() || '{}');
  if (code !== 200) throw new Error('Claude API error ' + code + ': ' + ((data.error && data.error.message) || res.getContentText()));
  if (data.stop_reason === 'refusal') throw new Error('Claude declined this request.');
  if (data.stop_reason === 'max_tokens') throw new Error('The answer was cut off. Try a shorter job description.');
  return (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
}

// FREE option. Google Gemini free tier: fine for testing and demos. Google may use free-tier
// prompts to improve its products, so use Claude (paid) for real customer jobs.
// Not yet tested against the live Gemini API: if it errors, the error email says why.
function callGemini_(system, user, schema) {
  const key = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
  if (!key) throw new Error('Add GEMINI_API_KEY in Project Settings > Script Properties (free key: aistudio.google.com/api-keys).');
  // Keep the schema in the prompt so the shape is right even if the API ignores a schema field.
  const prompt = system + '\n\nReply with ONLY a JSON object (no markdown) matching this JSON schema:\n' +
    JSON.stringify(schema) + '\n\n' + user;
  const body = {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 8000 }
  };
  const errors = [];
  for (let i = 0; i < QA.geminiModels.length; i++) {
    const model = QA.geminiModels[i];
    const res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent', {
      method: 'post',
      contentType: 'application/json',
      headers: { 'x-goog-api-key': key },
      payload: JSON.stringify(body),
      muteHttpExceptions: true
    });
    const code = res.getResponseCode();
    let data = {};
    try { data = JSON.parse(res.getContentText() || '{}'); } catch (e) { /* keep {} */ }
    if (code === 200) {
      const cand = (data.candidates || [])[0];
      const parts = (cand && cand.content && cand.content.parts) || [];
      const text = parts.map(p => p.text || '').join('').trim()
        .replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
      if (text) return text;
      errors.push(model + ': empty answer' + (cand && cand.finishReason ? ' (' + cand.finishReason + ')' : ''));
    } else {
      errors.push(model + ' ' + code + ': ' + ((data.error && data.error.message) || res.getContentText()).slice(0, 200));
      if (code === 400 || code === 401 || code === 403) break;  // bad request or key: backup model won't help
    }
  }
  throw new Error('Gemini failed. ' + errors.join(' | '));
}

// Prices and totals are worked out here, from the sheet, not by the AI.
function priceUp_(ai, prices) {
  const byName = {};
  prices.forEach(p => { byName[p.item] = p; });
  const incGst = /^y/i.test(String(setting_('Prices include GST?')));
  const lines = ai.lines.map(l => {
    const p = byName[l.item];
    return { item: l.item, unit: p.unit, qty: Number(l.qty), price: p.price, note: l.note, amount: round2_(p.price * Number(l.qty)) };
  });
  const extras = ai.extras.map(x => ({ description: x.description, estimate: round2_(Number(x.estimate) || 0) }));
  let subtotal = lines.reduce((s, l) => s + l.amount, 0) + extras.reduce((s, x) => s + x.estimate, 0);
  let gst, total;
  if (incGst) { total = subtotal; gst = total / 11; subtotal = total - gst; }
  else { gst = subtotal * 0.1; total = subtotal + gst; }
  const depositPct = Number(setting_('Deposit %')) || 0;
  return { lines, extras, subtotal: round2_(subtotal), gst: round2_(gst), total: round2_(total),
    deposit: round2_(total * depositPct / 100), depositPct };
}

function buildQuoteDoc_(req, ai, q) {
  const biz = setting_('Business name');
  const today = new Date();
  const validDays = Number(setting_('Quote valid for (days)')) || 30;
  const valid = new Date(today.getTime() + validDays * 86400000);
  const tz = Session.getScriptTimeZone();
  const d = dt => Utilities.formatDate(dt, tz, 'd MMM yyyy');

  const doc = DocumentApp.create('Quote - ' + req.name + ' - ' + ai.title);
  const b = doc.getBody();
  b.appendParagraph(biz).setHeading(DocumentApp.ParagraphHeading.TITLE);
  const contact = [setting_('Phone'), setting_('ABN') && 'ABN ' + setting_('ABN'),
    setting_('Licence number') && 'Lic. ' + setting_('Licence number')].filter(String).join('  |  ');
  if (contact) b.appendParagraph(contact);
  b.appendParagraph('QUOTE').setHeading(DocumentApp.ParagraphHeading.HEADING1);
  b.appendParagraph('For: ' + req.name + (req.address ? ', ' + req.address : ''));
  b.appendParagraph('Date: ' + d(today) + '    Valid until: ' + d(valid));
  b.appendParagraph(ai.title).setHeading(DocumentApp.ParagraphHeading.HEADING2);
  b.appendParagraph(ai.scope);

  const rows = [['Item', 'Qty', 'Price', 'Amount']];
  q.lines.forEach(l => rows.push([l.item + (l.note ? ' (' + l.note + ')' : ''), String(l.qty) + ' ' + l.unit, '$' + money_(l.price), '$' + money_(l.amount)]));
  q.extras.forEach(x => rows.push([x.description, '1', '$' + money_(x.estimate), '$' + money_(x.estimate)]));
  rows.push(['', '', 'Subtotal', '$' + money_(q.subtotal)]);
  rows.push(['', '', 'GST', '$' + money_(q.gst)]);
  rows.push(['', '', 'Total inc GST', '$' + money_(q.total)]);
  const table = b.appendTable(rows);
  table.getRow(0).editAsText().setBold(true);
  table.getRow(rows.length - 1).editAsText().setBold(true);

  if (q.deposit > 0) b.appendParagraph('Deposit to book: $' + money_(q.deposit) + ' (' + q.depositPct + '%)');
  if (ai.assumptions.length) {
    b.appendParagraph('This quote assumes').setHeading(DocumentApp.ParagraphHeading.HEADING3);
    ai.assumptions.forEach(a => b.appendListItem(a));
  }
  b.appendParagraph(setting_('Payment terms'));
  b.appendParagraph('To go ahead, just reply to the email this came with. Thanks, ' + setting_('Tradie name') + '.');
  doc.saveAndClose();

  const file = DriveApp.getFileById(doc.getId());
  folder_().addFile(file);
  DriveApp.getRootFolder().removeFile(file);
  // Hosted mode: the tradie may have no Google account, so anyone with the (unguessable) link can open and edit it.
  if (CLIENT) file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.EDIT);
  return doc;
}

// ---------- sending ----------

function sendQuote_(sheet, row) {
  try {
    return sendQuoteInner_(sheet, row);
  } catch (err) {
    alertOwner_('Sending an approved quote', err);
    sheet.getRange(row, 7).setValue('Approved');
    sheet.getRange(row, 11).setValue(String(sheet.getRange(row, 11).getValue()) + ' | SEND FAILED: ' + err.message);
    throw err;
  }
}

function sendQuoteInner_(sheet, row) {
  const r = sheet.getRange(row, 1, 1, 11).getValues()[0];
  const name = String(r[0]), email = String(r[2]).trim(), job = String(r[3]), notes = String(r[10] || '');
  // Google gives doc links as .../document/d/ID/... or .../open?id=ID
  const m = notes.match(/(?:document\/d\/|[?&]id=)([a-zA-Z0-9_-]{20,})/);
  if (!email || !m) {
    sheet.getRange(row, 11).setValue(notes + ' | Not sent: missing customer email or quote doc link.');
    throw new Error('Not sent: missing customer email or quote doc link in the Quotes tab.');
  }
  const pdf = DriveApp.getFileById(m[1]).getAs('application/pdf').setName('Quote - ' + name + '.pdf');
  const first = name.split(' ')[0];
  const tradie = setting_('Tradie name'), biz = setting_('Business name');
  GmailApp.sendEmail(email, 'Your quote from ' + biz + ': ' + job,
    'Hi ' + first + ',\n\nThanks for having us out. Your quote for the ' + job.toLowerCase() +
    ' is attached.\n\nIf you are happy to go ahead, just reply to this email and we will lock in a time.\n\nCheers,\n' +
    tradie + '\n' + biz + (setting_('Phone') ? '\n' + setting_('Phone') : ''),
    Object.assign({ attachments: [pdf], name: tradie + ' - ' + biz }, replyAddress_() ? { replyTo: replyAddress_() } : {}));

  sheet.getRange(row, 6).setValue(new Date());
  sheet.getRange(row, 7).setValue('Open');   // Code.gs now chases it on day 2, 7 and 14
  sheet.getRange(row, 11).setValue(notes + ' | Sent ' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd'));
}

// ---------- "Approve and send" button ----------
// The draft email has a button. It opens a small page (this script, deployed as a web app)
// with one more tap to confirm, so email link-checkers can't send a quote by accident.
// One-time setup: Deploy > New deployment > Web app, Execute as: Me, Who has access: Anyone.
// Each link has its own random code and works once.

function approveLink_(docId) {
  // WEBAPP_URL (Script Properties) wins if set: Deploy > Manage deployments > copy the Web app URL.
  let base = PropertiesService.getScriptProperties().getProperty('WEBAPP_URL') || '';
  if (!base) {
    try { base = ScriptApp.getService().getUrl() || ''; } catch (e) { base = ''; }
  }
  // getUrl() can hand back the editor-only "/dev" link, which gives "unable to open the file".
  base = base.trim().replace(/\/dev$/, '/exec');
  if (!base) return '';  // not deployed yet: the email falls back to "change Status to Approved"
  const token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  PropertiesService.getScriptProperties().setProperty('approve_' + token, docId);
  if (CLIENT) PropertiesService.getScriptProperties().setProperty('approveClient_' + token, CLIENT.code);
  return base + '?t=' + token;
}

function findQuoteRowByDoc_(sheet, docId) {
  const last = sheet.getLastRow();
  if (last < 2) return 0;
  const notes = sheet.getRange(2, 11, last - 1, 1).getValues();
  for (let i = 0; i < notes.length; i++) if (String(notes[i][0]).indexOf(docId) !== -1) return i + 2;
  return 0;
}

function approvePage_(title, body, token) {
  const confirm = token
    ? '<button id="go" onclick="send()" style="padding:16px 26px;font:600 18px Arial;background:#0d5c63;color:#fff;border:0;border-radius:10px">Yes, send it</button>' +
      '<p id="msg"></p><script>function send(){var b=document.getElementById("go");b.disabled=true;b.textContent="Sending...";' +
      'google.script.run.withSuccessHandler(function(m){b.style.display="none";document.getElementById("msg").innerHTML=m;})' +
      '.withFailureHandler(function(err){b.disabled=false;b.textContent="Yes, send it";document.getElementById("msg").textContent="Not sent: "+err.message;})' +
      '.approveQuote(' + JSON.stringify(token) + ');}</script>'
    : '';
  return HtmlService.createHtmlOutput(
    '<div style="font:17px/1.5 Arial,sans-serif;max-width:520px;margin:40px auto;padding:0 20px;color:#102027">' +
    '<h2>' + title + '</h2><p>' + body + '</p>' + confirm + '</div>')
    .setTitle('Quote')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function quoteForToken_(token) {
  const props = PropertiesService.getScriptProperties();
  const docId = token ? props.getProperty('approve_' + token) : null;
  if (!docId) return { error: 'This link has already been used, or it is not valid.' };
  useClient_(props.getProperty('approveClient_' + token));
  const sheet = SpreadsheetApp.getActive().getSheetByName(tab_(QA.quotesSheet));
  const row = findQuoteRowByDoc_(sheet, docId);
  if (!row) return { error: 'Could not find this quote in the Quotes tab.' };
  const r = sheet.getRange(row, 1, 1, 11).getValues()[0];
  return { sheet: sheet, row: row, name: String(r[0]), email: String(r[2]), job: String(r[3]),
    total: r[4], status: String(r[6]).trim().toLowerCase() };
}

// Opening the link only shows the quote and a confirm button. Nothing is sent yet.
function doGet(e) {
  const token = String((e && e.parameter && e.parameter.t) || '');
  const q = quoteForToken_(token);
  if (q.error) return approvePage_('Link not valid', q.error);
  if (q.status !== 'draft' && q.status !== 'approved') return approvePage_('Already sent', 'This quote has already gone to ' + q.name + '.');
  return approvePage_('Send this quote?',
    '<b>' + q.name + '</b><br>' + q.job + '<br>$' + money_(q.total) + ' inc GST<br>To: ' + q.email, token);
}

// The "Yes, send it" button on that page calls this.
function approveQuote(token) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const q = quoteForToken_(String(token || ''));
    if (q.error) return q.error;
    if (q.status !== 'draft' && q.status !== 'approved') return 'Already sent to ' + q.name + '.';
    sendQuote_(q.sheet, q.row);   // throws if it can't send, so the link still works for a retry
    PropertiesService.getScriptProperties().deleteProperty('approve_' + token);
    PropertiesService.getScriptProperties().deleteProperty('approveClient_' + token);
    return '<b>Sent.</b> The quote is on its way to ' + q.name + '. Follow-ups start automatically.';
  } finally {
    lock.releaseLock();
  }
}

// ---------- helpers ----------

function priceList_() {
  const sh = SpreadsheetApp.getActive().getSheetByName(tab_(QA.priceSheet));
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, 4).getValues()
    .filter(r => String(r[0]).trim() && r[2] !== '' && !isNaN(Number(r[2])))
    .map(r => ({ item: String(r[0]).trim(), unit: String(r[1] || 'each').trim(), price: Number(r[2]), notes: String(r[3] || '').trim() }));
}

function setting_(name) {
  const sh = SpreadsheetApp.getActive().getSheetByName(tab_(QA.settingsSheet));
  if (!sh) return '';
  const rows = sh.getRange(1, 1, sh.getLastRow(), 2).getValues();
  const hit = rows.find(r => String(r[0]).trim() === name);
  return hit ? hit[1] : '';
}

// 'AI provider' on the Quote settings tab (gemini or claude) wins; blank or missing falls back to QA.provider.
function provider_() {
  const v = String(setting_('AI provider') || '').trim().toLowerCase();
  return (v === 'claude' || v === 'gemini') ? v : QA.provider;
}

function folder_() {
  const nm = CLIENT ? QA.folderName + ' - ' + CLIENT.code : QA.folderName;
  const it = DriveApp.getFoldersByName(nm);
  return it.hasNext() ? it.next() : DriveApp.createFolder(nm);
}

function round2_(n) { return Math.round(n * 100) / 100; }
function money_(n) { return Number(n).toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }

// ---------- error alerts ----------
// If something fails, email the owner of this script (at most once an hour per problem).
function alertOwner_(where, err) {
  try {
    const props = PropertiesService.getScriptProperties();
    const key = 'lastAlert_' + where;
    const last = Number(props.getProperty(key) || 0);
    if (Date.now() - last < 3600 * 1000) return;
    props.setProperty(key, String(Date.now()));
    MailApp.sendEmail(Session.getEffectiveUser().getEmail(),
      'PROBLEM: ' + where + ' failed',
      'Something went wrong in "' + where + '".\n\nError: ' + (err && err.message ? err.message : err) +
      '\n\nWhat to try:\n- Open the Apps Script project > Executions to see the details.\n' +
      '- If it says authorization, run the function once by hand and click Allow.\n' +
      '- If it mentions the API key or credit, check console.anthropic.com.\n' +
      '- Otherwise screenshot this email and send it to Claude.');
  } catch (e) { /* never let the alert itself crash */ }
}


// ---------- hosted mode: pass customer replies to the tradie ----------
// Runs every 10 minutes (installed by setUpHq). For each open quote, looks for a reply from the customer
// in the owner's inbox. When one arrives it emails the tradie the message (Reply goes straight to the
// customer) and sets the quote to Replied, so the follow-ups stop.
function forwardReplies() {
  try {
    hostedCodes_().forEach(function (code) {
      useClient_(code);
      try { forwardRepliesForClient_(); } catch (err) { alertOwner_('Replies for ' + code, err); }
    });
  } finally { useClient_(null); }
}

function forwardRepliesForClient_() {
  const sheet = SpreadsheetApp.getActive().getSheetByName(tab_(QA.quotesSheet));
  if (!sheet || sheet.getLastRow() < 2) return;
  const props = PropertiesService.getScriptProperties();
  const tradieEmail = String(setting_('Owner email (gets the drafts)') || '').trim();
  const tz = Session.getScriptTimeZone();
  const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 11).getValues();
  rows.forEach(function (r, i) {
    const status = String(r[6]).trim().toLowerCase(), email = String(r[2]).trim();
    if (status !== 'open' || !email || !(r[5] instanceof Date)) return;
    const threads = GmailApp.search('from:' + email + ' after:' + Utilities.formatDate(r[5], tz, 'yyyy/MM/dd'), 0, 3);
    for (let t = 0; t < threads.length; t++) {
      const msgs = threads[t].getMessages();
      const msg = msgs[msgs.length - 1];
      if (String(msg.getFrom()).toLowerCase().indexOf(email.toLowerCase()) === -1) continue;
      const key = 'fwd_' + msg.getId();
      if (props.getProperty(key)) continue;
      if (tradieEmail) {
        MailApp.sendEmail(tradieEmail, 'Reply from ' + r[0] + ' about the ' + r[3],
          r[0] + ' replied to your quote:\n\n' + msg.getPlainBody().slice(0, 3000) +
          '\n\nPhone: ' + (r[1] || 'not given') + '\nEmail: ' + email + '\n\nHit Reply to answer them directly.',
          { replyTo: email, name: 'Quoting agent' });
      }
      props.setProperty(key, '1');
      sheet.getRange(i + 2, 7).setValue('Replied');
      sheet.getRange(i + 2, 11).setValue(String(r[10] || '') + ' | Customer replied ' + Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd') + ', passed to the tradie.');
      return;
    }
  });
}
