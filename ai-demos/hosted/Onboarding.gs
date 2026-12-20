/**
 * HOSTED quoting agent: one "HQ" Google Sheet serves every client. Tradies need no Google account.
 *
 * The HQ project = Code.gs + QuotingAgent.gs (from ../quote-followup) + this file, bound to ONE new sheet
 * in Liam's Google account.
 *
 * Flow (payment comes first):
 *  1. Axel gets a yes. The client pays the Stripe link.
 *  2. Noah fills in the intake form once for that client (business, tradie, email, price list pasted as text).
 *  3. onIntake adds four tabs for the client ("CODE: Price list", "CODE: Quote settings", "CODE: Quotes",
 *     "CODE: Quote requests"), builds the client's phone form, emails the tradie the form link, and logs
 *     a row on the Clients tab.
 *  4. The tradie fills in their form after a job. The draft quote arrives by email with an Approve button.
 *     Approve sends the PDF to the customer. Customer replies come to the owner's inbox and are passed on
 *     to the tradie (forwardReplies). Follow-ups run daily (runFollowUps).
 *
 * One-time setup: create a new Google Sheet, Extensions > Apps Script, paste Code.gs, QuotingAgent.gs and this
 * file, add ANTHROPIC_API_KEY in Script Properties, run setUpHq once and allow the permissions.
 * Then Deploy > Manage deployments (or let setUpHq try it) so the Approve button has a web app URL.
 *
 * NOT tested live. The price-list, client and code helpers are mock-tested only.
 * Limits: Gmail allows about 100 recipients a day on a normal Google account (1,500 on Workspace).
 */

const ONB = {
  intakeTitle: 'New client: quoting agent intake',
  clientsTab: 'Clients',
  defaultProvider: 'gemini', // free Gemini (Liam, 2026-12-20). Key: GEMINI_API_KEY in Script Properties
  defaultTerms: 'Payment due on completion.',
  defaultRules: 'If the job is unclear, quote the most likely scope and list questions to check.'
};

// ---------- one-time setup ----------

function setUpHq() {
  const ss = SpreadsheetApp.getActive();

  const form = FormApp.create(ONB.intakeTitle);
  form.setDescription('Fill this in ONCE per client, AFTER they have paid on the Stripe link.');
  form.addMultipleChoiceItem().setTitle('Has the client paid on the Stripe link?').setChoiceValues(['Yes, paid']).setRequired(true);
  form.addTextItem().setTitle('Business name').setRequired(true);
  form.addTextItem().setTitle('Tradie name').setRequired(true);
  form.addTextItem().setTitle('Tradie email').setHelpText('Any email works (Gmail, Outlook, iCloud...). Draft quotes and customer replies go here.').setRequired(true);
  form.addTextItem().setTitle('ABN');
  form.addTextItem().setTitle('Licence number');
  form.addTextItem().setTitle('Phone');
  form.addMultipleChoiceItem().setTitle('Do their prices include GST?').setChoiceValues(['No', 'Yes']).setRequired(true);
  form.addTextItem().setTitle('Deposit % (0 if none)');
  form.addParagraphTextItem().setTitle('Payment terms').setHelpText('Leave blank for: ' + ONB.defaultTerms);
  form.addParagraphTextItem().setTitle('Rules for the AI').setHelpText('Optional. Example: Always add a call-out fee. Round labour up to the half hour.');
  form.addParagraphTextItem().setTitle('Price list')
    .setHelpText('One item per line: Item | Unit | Price ex GST | Notes. Example: Labour | hour | 110 | Round to half hour. A line with just Item | Price also works.')
    .setRequired(true);
  form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());

  let clients = ss.getSheetByName(ONB.clientsTab);
  if (!clients) {
    clients = ss.insertSheet(ONB.clientsTab);
    clients.getRange(1, 1, 1, 9).setValues([['Date', 'Code', 'Business', 'Tradie', 'Tradie email', 'Quote form', 'Status', 'Key / workspace notes', 'Notes']]).setFontWeight('bold');
    clients.setFrozenRows(1);
  }

  const mine = ['onQuoteRequest', 'onQuoteEdit', 'onIntake', 'runFollowUps', 'forwardReplies'];
  ScriptApp.getProjectTriggers().filter(t => mine.indexOf(t.getHandlerFunction()) !== -1).forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('onQuoteRequest').forSpreadsheet(ss).onFormSubmit().create();
  ScriptApp.newTrigger('onQuoteEdit').forSpreadsheet(ss).onEdit().create();
  ScriptApp.newTrigger('onIntake').forForm(form).onFormSubmit().create();
  ScriptApp.newTrigger('runFollowUps').timeBased().everyDays(1).atHour(9).create();
  ScriptApp.newTrigger('forwardReplies').timeBased().everyMinutes(10).create();

  const web = ensureWebApp_();
  MailApp.sendEmail(Session.getEffectiveUser().getEmail(), 'Quoting agent HQ is set up',
    'Intake form for Noah (once per client, after they pay):\n' + form.getPublishedUrl() +
    '\n\nEdit the form:\n' + form.getEditUrl() + '\n\nHQ sheet:\n' + ss.getUrl() +
    '\n\nApprove button: ' + (web.ok ? 'on (' + web.url + ')' : 'NOT on yet: ' + web.reason +
      '\nDeploy > New deployment > Web app (Execute as Me, Anyone), then add the URL as WEBAPP_URL in Script Properties.'));
}

// ---------- on each intake ----------

function onIntake(e) {
  const answers = {};
  e.response.getItemResponses().forEach(r => { answers[r.getItem().getTitle()] = r.getResponse(); });
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const client = clientFromAnswers_(answers);
    const parsed = parsePriceList_(client.priceText);
    const problems = client.problems.concat(parsed.rows.length === 0 ? ['No usable price lines found.'] : []);
    if (problems.length) throw new Error(problems.join(' '));
    provisionClient_(client, parsed);
  } catch (err) {
    alertOwner_('Onboarding failed for ' + (answers['Business name'] || 'a client'),
      String(err && err.message ? err.message : err) + '\n\nNothing was sent to the client. Fix the problem, then fill in the intake form again.');
  } finally {
    lock.releaseLock();
  }
}

function provisionClient_(client, parsed) {
  const ss = SpreadsheetApp.getActive();
  const code = makeClientCode_(client.business, ss.getSheets().map(s => s.getName()));
  client.code = code;

  const quotes = ss.insertSheet(code + ': ' + QA.quotesSheet);
  quotes.getRange(1, 1, 1, 11).setValues([['Customer', 'Phone', 'Email', 'Job', 'Amount', 'Quote sent',
    'Status', 'Follow-up 1', 'Follow-up 2', 'Follow-up 3', 'Notes']]).setFontWeight('bold');
  quotes.setFrozenRows(1);

  const price = ss.insertSheet(code + ': ' + QA.priceSheet);
  price.getRange(1, 1, 1, 4).setValues([['Item', 'Unit', 'Price ex GST', 'Notes for the AI']]).setFontWeight('bold');
  price.getRange(2, 1, parsed.rows.length, 4).setValues(parsed.rows);
  price.setFrozenRows(1);
  price.autoResizeColumns(1, 4);

  const settings = ss.insertSheet(code + ': ' + QA.settingsSheet);
  const srows = settingsRows_(client);
  settings.getRange(1, 1, 1, 2).setValues([['Setting', 'Value']]).setFontWeight('bold');
  settings.getRange(2, 1, srows.length, 2).setValues(srows);
  settings.setColumnWidth(1, 240); settings.setColumnWidth(2, 520);

  const formUrl = makeClientForm_(ss, code, client.business);
  SpreadsheetApp.flush();

  sendWelcome_(client, formUrl);
  const note = parsed.errors.length ? 'Skipped price lines: ' + parsed.errors.join(' / ') : '';
  ss.getSheetByName(ONB.clientsTab).appendRow([new Date(), code, client.business, client.tradie, client.email, formUrl, 'Live', '', note]);
  if (parsed.errors.length) alertOwner_('Some price lines were skipped for ' + client.business, parsed.errors.join('\n'));
}

function makeClientForm_(ss, code, business) {
  const form = FormApp.create('New quote request: ' + business);
  form.setDescription('Fill this in after a site visit or phone call. The quoting agent drafts the quote and emails you the link to check.');
  form.addTextItem().setTitle('Customer name').setRequired(true);
  form.addTextItem().setTitle('Customer email').setRequired(true);
  form.addTextItem().setTitle('Customer phone');
  form.addTextItem().setTitle('Job address / suburb');
  form.addParagraphTextItem().setTitle('Describe the job').setHelpText('Write it like you would tell a mate: what is broken, what you saw, sizes, access, anything unusual.').setRequired(true);
  form.addMultipleChoiceItem().setTitle('How urgent?').setChoiceValues(['Today', 'This week', 'No rush']);
  form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());
  SpreadsheetApp.flush();
  const resp = ss.getSheets().find(s => {
    const url = s.getFormUrl && s.getFormUrl();
    return url && url.indexOf(form.getId()) !== -1;
  });
  if (!resp) throw new Error('Could not find the responses tab for ' + business + '\'s form.');
  resp.setName(code + ': ' + QA.requestSheet);
  return form.getPublishedUrl();
}

function sendWelcome_(client, formUrl) {
  const me = Session.getEffectiveUser().getEmail();
  const body =
    'Hi ' + client.tradie + ',\n\n' +
    'Your quoting agent for ' + client.business + ' is live. You do not need to install or sign in to anything.\n\n' +
    'YOUR QUOTE FORM (save it to your phone home screen):\n' + formUrl + '\n\n' +
    'How it works:\n' +
    '1. After a job visit, fill in the form. Describe the job like you would tell a mate.\n' +
    '2. A draft quote lands in this email inbox within a minute or two.\n' +
    '3. Check it. Tap "Approve and send". The customer gets a PDF quote.\n' +
    '4. If the customer replies, we pass the reply to you by email. If they stay quiet, we follow up on day 2, 7 and 14.\n\n' +
    'Want to change your prices or details? Reply to this email.\n\n' +
    'Cheers,\nL Duhigg';
  MailApp.sendEmail({ to: client.email, cc: me, replyTo: me, name: 'L Duhigg',
    subject: 'Your quoting agent is live', body: body });
}

// ---------- pure helpers (no Google services, mock-tested) ----------

function clientFromAnswers_(a) {
  const problems = [];
  const email = String(a['Tradie email'] || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) problems.push('The tradie email looks wrong.');
  if (String(a['Has the client paid on the Stripe link?'] || '') !== 'Yes, paid') problems.push('The client has not paid yet.');
  const dep = String(a['Deposit % (0 if none)'] || '0').replace(/[%\s]/g, '');
  const deposit = dep === '' ? 0 : Number(dep);
  if (isNaN(deposit) || deposit < 0 || deposit > 100) problems.push('Deposit % must be a number from 0 to 100.');
  const business = String(a['Business name'] || '').trim();
  if (!business) problems.push('Business name is missing.');
  return {
    business: business,
    tradie: String(a['Tradie name'] || '').trim(),
    email: email,
    abn: String(a['ABN'] || '').trim(),
    licence: String(a['Licence number'] || '').trim(),
    phone: String(a['Phone'] || '').trim(),
    gst: String(a['Do their prices include GST?'] || 'No') === 'Yes' ? 'Yes' : 'No',
    deposit: isNaN(deposit) ? 0 : deposit,
    terms: String(a['Payment terms'] || '').trim() || ONB.defaultTerms,
    rules: String(a['Rules for the AI'] || '').trim() || ONB.defaultRules,
    priceText: String(a['Price list'] || ''),
    provider: ONB.defaultProvider,
    problems: problems
  };
}

function settingsRows_(c) {
  return [
    ['Business name', c.business], ['Tradie name', c.tradie], ['ABN', c.abn], ['Licence number', c.licence],
    ['Phone', c.phone], ['Owner email (gets the drafts)', c.email], ['Prices include GST?', c.gst],
    ['Quote valid for (days)', 30], ['Deposit %', c.deposit], ['Payment terms', c.terms],
    ['AI provider', c.provider], ['Rules for the AI', c.rules]
  ];
}

// Short upper-case code for the tab names, unique among the existing tab names. 2 to 12 letters or digits.
function makeClientCode_(business, existingTabNames) {
  const taken = {};
  existingTabNames.forEach(function (n) { const m = String(n).match(/^([A-Z0-9]{2,12}): /); if (m) taken[m[1]] = true; });
  let base = String(business || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  if (base.length < 2) base = (base + 'CL').slice(0, 2);
  let code = base, n = 2;
  while (taken[code]) { code = base.slice(0, 12 - String(n).length) + n; n++; }
  return code;
}

// One item per line. "Item | Unit | Price | Notes", "Item | Price", or "Item - $180".
function parsePriceList_(text) {
  const rows = [], errors = [];
  String(text || '').split(/\r?\n/).forEach(function (raw, idx) {
    const line = raw.replace(/^\s*[-*\u2022]\s*/, '').trim();
    if (!line) return;
    const num = function (s) { return parseFloat(String(s).replace(/[$,\s]/g, '')); };
    let item, unit = 'each', price, notes = '';
    const parts = line.split(/\t|\|/).map(function (p) { return p.trim(); });
    if (parts.length >= 3) {
      item = parts[0]; unit = parts[1] || 'each'; price = num(parts[2]); notes = parts.slice(3).join(' | ');
    } else if (parts.length === 2) {
      item = parts[0]; price = num(parts[1]);
    } else {
      const m = line.match(/^(.*?)[\s:,-]+\$?\s*([\d,]+(?:\.\d+)?)\s*(?:\/\s*([A-Za-z]+))?$/);
      if (m) { item = m[1].trim(); price = num(m[2]); if (m[3]) unit = m[3]; }
    }
    if (item && isNaN(price) && /item/i.test(item) && /price/i.test(line)) return; // header line
    if (!item || isNaN(price) || price < 0) { errors.push('line ' + (idx + 1) + ': ' + line.slice(0, 60)); return; }
    rows.push([item, unit, price, notes]);
  });
  return { rows: rows, errors: errors };
}
