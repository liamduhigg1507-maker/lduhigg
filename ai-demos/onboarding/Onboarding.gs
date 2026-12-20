/**
 * Client onboarding for the quoting agent.
 *
 * Runs in its OWN Apps Script project, in Liam's Google account (not in a client's sheet).
 *
 * Flow (payment comes first):
 *  1. Axel gets a yes. The client pays the Stripe link.
 *  2. Noah fills in the intake form ONCE for that client (business, tradie, Google email,
 *     price list pasted as text).
 *  3. This script (onIntake) copies the TEMPLATE sheet, fills in Quote settings and the
 *     Price list, shares the copy with the tradie, emails the tradie 3 steps, and adds a
 *     row to the Clients tab (the tracker).
 *  4. The tradie opens the link, makes their OWN copy (so it lives in their Google account),
 *     then clicks Quoting agent > Set up everything and clicks Allow once. Quotes then go
 *     out from their own Google account.
 *
 * One-time setup: paste this file into a new Apps Script project, run createIntakeForm once
 * and allow the permissions. It emails Liam the intake form links.
 * NOT tested live yet. Mock-tested only (the price list and settings logic).
 */

const ONB = {
  templateId: '1JmNSSKPxaciPOi4Xvc_aCHcDYbeDf_FCXItDeQNWKhs', // TEMPLATE - Quoting agent (clean, do not edit)
  intakeTitle: 'New client: quoting agent intake',
  clientsTab: 'Clients',
  settingsTab: 'Quote settings',
  priceTab: 'Price list',
  defaultProvider: 'claude' // paying clients get the Claude key, not free Gemini
};

// ---------- one-time setup ----------

function createIntakeForm() {
  const form = FormApp.create(ONB.intakeTitle);
  form.setDescription('Fill this in ONCE per client, AFTER they have paid on the Stripe link.');
  form.addMultipleChoiceItem().setTitle('Has the client paid on the Stripe link?')
    .setChoiceValues(['Yes, paid']).setRequired(true);
  form.addTextItem().setTitle('Business name').setRequired(true);
  form.addTextItem().setTitle('Tradie name').setRequired(true);
  form.addTextItem().setTitle('Tradie Google email')
    .setHelpText('The Google account quotes will be sent from. Any email address works if it has a Google account. No Google account? Make a free Gmail first (2 minutes).')
    .setRequired(true);
  form.addTextItem().setTitle('ABN');
  form.addTextItem().setTitle('Licence number');
  form.addTextItem().setTitle('Phone');
  form.addMultipleChoiceItem().setTitle('Do their prices include GST?').setChoiceValues(['No', 'Yes']).setRequired(true);
  form.addTextItem().setTitle('Deposit % (0 if none)');
  form.addParagraphTextItem().setTitle('Payment terms').setHelpText('Leave blank for: Payment due on completion.');
  form.addParagraphTextItem().setTitle('Rules for the AI').setHelpText('Optional. Example: Always add a call-out fee. Round labour up to the half hour.');
  form.addParagraphTextItem().setTitle('Price list')
    .setHelpText('One item per line: Item | Unit | Price ex GST | Notes. Example: Labour | hour | 110 | Round to half hour. A line with just Item | Price also works.')
    .setRequired(true);

  const ss = SpreadsheetApp.create('Quoting agent: client intake (responses + Clients tracker)');
  form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());
  const clients = ss.insertSheet(ONB.clientsTab);
  clients.getRange(1, 1, 1, 10).setValues([clientsHeader_()]).setFontWeight('bold');
  clients.setFrozenRows(1);

  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'onIntake').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('onIntake').forForm(form).onFormSubmit().create();
  PropertiesService.getScriptProperties().setProperty('CLIENTS_SHEET_ID', ss.getId());

  MailApp.sendEmail(Session.getEffectiveUser().getEmail(), 'Quoting agent onboarding links',
    'Intake form for Noah (fill in once per client, after they pay):\n' + form.getPublishedUrl() +
    '\n\nEdit the form:\n' + form.getEditUrl() + '\n\nClients tracker:\n' + ss.getUrl());
}

function clientsHeader_() {
  return ['Date', 'Business', 'Tradie', 'Google email', 'Their sheet', 'Status', 'AI', 'Claude workspace', 'Key given', 'Notes'];
}

// ---------- on each intake ----------

function onIntake(e) {
  const answers = {};
  e.response.getItemResponses().forEach(r => { answers[r.getItem().getTitle()] = r.getResponse(); });
  try {
    const client = clientFromAnswers_(answers);
    const parsed = parsePriceList_(client.priceText);
    if (client.problems.length || parsed.rows.length === 0) {
      throw new Error((client.problems.concat(parsed.rows.length === 0 ? ['No usable price lines found.'] : [])).join(' '));
    }
    const sheet = provisionClient_(client, parsed.rows);
    logClient_(client, sheet.url, parsed.errors.length ? 'Sheet sent. Check price lines: ' + parsed.errors.join(' / ') : 'Sheet sent');
    if (parsed.errors.length) alertLiam_('Some price lines for ' + client.business + ' were skipped', parsed.errors.join('\n'));
  } catch (err) {
    alertLiam_('Onboarding failed for ' + (answers['Business name'] || 'a client'), String(err && err.message ? err.message : err) +
      '\n\nNothing was sent to the client. Fix the problem, then fill in the intake form again.');
  }
}

function provisionClient_(client, priceRows) {
  const copy = DriveApp.getFileById(ONB.templateId).makeCopy('Quoting agent: ' + client.business);
  const ss = SpreadsheetApp.openById(copy.getId());

  const settings = ss.getSheetByName(ONB.settingsTab);
  const last = Math.max(settings.getLastRow(), 1);
  const labels = settings.getRange(1, 1, last, 1).getValues().map(r => String(r[0]).trim());
  const plan = settingsPlan_(labels, settingsWanted_(client));
  plan.updates.forEach(u => settings.getRange(u.row, 2).setValue(u.value));
  plan.appends.forEach(a => settings.appendRow([a.label, a.value]));

  const price = ss.getSheetByName(ONB.priceTab);
  if (price.getLastRow() > 1) price.getRange(2, 1, price.getLastRow() - 1, 4).clearContent();
  price.getRange(2, 1, priceRows.length, 4).setValues(priceRows);
  price.autoResizeColumns(1, 4);
  SpreadsheetApp.flush();

  copy.addEditor(client.email);
  sendWelcome_(client, copy.getId());
  return { id: copy.getId(), url: ss.getUrl() };
}

function sendWelcome_(client, sheetId) {
  const copyLink = 'https://docs.google.com/spreadsheets/d/' + sheetId + '/copy';
  const body =
    'Hi ' + client.tradie + ',\n\n' +
    'Your quoting agent is ready to switch on. It takes about 3 minutes.\n\n' +
    '1. Click this link and choose "Make a copy":\n' + copyLink + '\n' +
    '   (This puts your own copy in your Google account.)\n\n' +
    '2. In your copy, open the menu "Quoting agent" and choose "Set up everything (one click)".\n' +
    '   Google will ask you to Allow. Click Advanced, then "Go to ... (unsafe)", then Allow. This is normal for a private tool.\n\n' +
    '3. When it asks for the AI key, paste the key we sent you. Then check your email for the link to your quote form. Bookmark it on your phone.\n\n' +
    'Test it: fill in the form with a pretend job. A draft quote will land in your email. Tap Approve and send.\n\n' +
    'Stuck? Reply to this email or call Liam.\n\nL Duhigg';
  MailApp.sendEmail({
    to: client.email,
    cc: Session.getEffectiveUser().getEmail(),
    replyTo: Session.getEffectiveUser().getEmail(),
    name: 'L Duhigg',
    subject: 'Your quoting agent: 3 quick steps',
    body: body
  });
}

function logClient_(client, url, status) {
  const id = PropertiesService.getScriptProperties().getProperty('CLIENTS_SHEET_ID');
  if (!id) return;
  const sh = SpreadsheetApp.openById(id).getSheetByName(ONB.clientsTab);
  sh.appendRow([new Date(), client.business, client.tradie, client.email, url, status, client.provider, '', '', '']);
}

function alertLiam_(subject, text) {
  MailApp.sendEmail(Session.getEffectiveUser().getEmail(), 'PROBLEM: ' + subject, text);
}

// ---------- pure helpers (no Google services, mock-tested) ----------

function clientFromAnswers_(a) {
  const problems = [];
  const email = String(a['Tradie Google email'] || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) problems.push('The tradie Google email looks wrong.');
  if (String(a['Has the client paid on the Stripe link?'] || '') !== 'Yes, paid') problems.push('The client has not paid yet.');
  const dep = String(a['Deposit % (0 if none)'] || '0').replace(/[%\s]/g, '');
  const deposit = dep === '' ? 0 : Number(dep);
  if (isNaN(deposit) || deposit < 0 || deposit > 100) problems.push('Deposit % must be a number from 0 to 100.');
  return {
    business: String(a['Business name'] || '').trim(),
    tradie: String(a['Tradie name'] || '').trim(),
    email: email,
    abn: String(a['ABN'] || '').trim(),
    licence: String(a['Licence number'] || '').trim(),
    phone: String(a['Phone'] || '').trim(),
    gst: String(a['Do their prices include GST?'] || 'No') === 'Yes' ? 'Yes' : 'No',
    deposit: isNaN(deposit) ? 0 : deposit,
    terms: String(a['Payment terms'] || '').trim(),
    rules: String(a['Rules for the AI'] || '').trim(),
    priceText: String(a['Price list'] || ''),
    provider: ONB.defaultProvider,
    problems: problems
  };
}

function settingsWanted_(c) {
  const w = [
    ['Business name', c.business], ['Tradie name', c.tradie], ['ABN', c.abn], ['Licence number', c.licence],
    ['Phone', c.phone], ['Owner email (gets the drafts)', c.email], ['Prices include GST?', c.gst],
    ['Deposit %', c.deposit], ['AI provider', c.provider]
  ];
  if (c.terms) w.push(['Payment terms', c.terms]);
  if (c.rules) w.push(['Rules for the AI', c.rules]);
  return w;
}

// existingLabels: the labels in column A, row 1 first. Returns what to overwrite and what to add.
function settingsPlan_(existingLabels, wanted) {
  const updates = [], appends = [];
  wanted.forEach(function (pair) {
    const i = existingLabels.indexOf(pair[0]);
    if (i >= 0) updates.push({ row: i + 1, value: pair[1] });
    else appends.push({ label: pair[0], value: pair[1] });
  });
  return { updates: updates, appends: appends };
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
