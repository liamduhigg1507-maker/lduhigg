/**
 * Quote follow-up automation (Google Sheets + Apps Script).
 * Chases unanswered quotes by email (and optionally SMS via ClickSend)
 * on day 2, 7 and 14, from the tradie's own name. Stops when the customer
 * replies by email or the status is changed from "Open".
 *
 * Sheet columns (row 1 = headers, exactly in this order):
 * A Customer | B Phone | C Email | D Job | E Amount | F Quote sent (date)
 * G Status (Open / Won / Lost / Replied / Stop) | H Follow-up 1 | I Follow-up 2
 * J Follow-up 3 | K Notes
 */

// ---- Edit these for each client ----
const CONFIG = {
  tradieName: 'Your tradie',      // only used if the Quote settings tab is empty
  businessName: 'Your business', // only used if the Quote settings tab is empty
  sheetName: 'Quotes',
  runHour: 9,                 // daily run, in the spreadsheet's time zone
  steps: [
    { day: 2,  subject: 'Your quote from {business}',
      text: "Hi {first}, it's {name} from {business}. Just checking you got the quote for the {job}. Happy to answer any questions." },
    { day: 7,  subject: 'Still keen on the {job}?',
      text: "Hi {first}, {name} here. Still keen to get the {job} sorted? We can usually fit you in within the week. Just reply YES and I'll lock in a time." },
    { day: 14, subject: 'Last check-in about your quote',
      text: "Hi {first}, last one from me about the {job} quote. If now's not the right time, no worries at all. Just reply if you'd like to go ahead." }
  ],
  // SMS is optional. To turn it on, set useSms to true and add two Script
  // Properties (Project Settings > Script Properties): CLICKSEND_USER and
  // CLICKSEND_KEY. Never paste the key into this file.
  useSms: false,
  smsFrom: ''                 // optional sender name/number allowed by ClickSend
};
// ------------------------------------

const COL = { customer: 0, phone: 1, email: 2, job: 3, amount: 4, sent: 5, status: 6, fu1: 7, notes: 10 };

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Quote follow-ups')
    .addItem('Run now', 'runFollowUps')
    .addItem('Turn on daily run', 'turnOnDaily')
    .addItem('Turn off daily run', 'turnOffDaily')
    .addToUi();
  if (typeof addQuotingMenu === 'function') addQuotingMenu();   // QuotingAgent.gs
}

function turnOnDaily() {
  turnOffDaily();
  ScriptApp.newTrigger('runFollowUps').timeBased().everyDays(1).atHour(CONFIG.runHour).create();
  SpreadsheetApp.getActive().toast('Daily follow-ups are on (around ' + CONFIG.runHour + ':00).');
}

function turnOffDaily() {
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === 'runFollowUps')
    .forEach(t => ScriptApp.deleteTrigger(t));
}

function runFollowUps() {
  // Hosted sheet (QuotingAgent.gs): one pass per client. Normal sheet: one pass.
  const codes = (typeof hostedCodes_ === 'function') ? hostedCodes_() : [];
  if (codes.length) {
    try {
      codes.forEach(function (code) {
        useClient_(code);
        try { runFollowUps_(); } catch (err) { alertOwner_('Quote follow-ups for ' + code, err); }
      });
    } finally { useClient_(null); }
    return;
  }
  try {
    return runFollowUps_();
  } catch (err) {
    alertOwner_('Quote follow-ups (daily run)', err);
    throw err;
  }
}

function runFollowUps_() {
  const tabName = (typeof tab_ === 'function') ? tab_(CONFIG.sheetName) : CONFIG.sheetName;
  const sheet = SpreadsheetApp.getActive().getSheetByName(tabName);
  if (!sheet) throw new Error('No sheet called "' + tabName + '".');
  const last = sheet.getLastRow();
  if (last < 2) return;
  const range = sheet.getRange(2, 1, last - 1, 11);
  const rows = range.getValues();
  const today = startOfDay(new Date());
  let sent = 0;

  rows.forEach((r, i) => {
    const rowNum = i + 2;
    const status = String(r[COL.status] || '').trim().toLowerCase();
    if (status !== 'open') return;
    const sentDate = r[COL.sent] instanceof Date ? startOfDay(r[COL.sent]) : null;
    if (!sentDate) return;

    const email = String(r[COL.email] || '').trim();
    if (email && customerReplied(email, sentDate)) {
      sheet.getRange(rowNum, COL.status + 1).setValue('Replied');
      appendNote(sheet, rowNum, r[COL.notes], 'Customer replied by email ' + fmt(today) + '. Follow-ups stopped.');
      return;
    }

    const age = Math.round((today - sentDate) / 86400000);
    // Send only the next unsent step that is due (one message per run per customer).
    for (let s = 0; s < CONFIG.steps.length; s++) {
      const doneCell = r[COL.fu1 + s];
      if (doneCell) continue;
      const step = CONFIG.steps[s];
      if (age < step.day) break;
      const msg = fill(step.text, r);
      const channels = [];
      if (email) { GmailApp.sendEmail(email, fill(step.subject, r), msg, (typeof replyAddress_ === 'function' && replyAddress_()) ? { name: names_().tradie + ' at ' + names_().business, replyTo: replyAddress_() } : { name: names_().tradie + ' at ' + names_().business }); channels.push('email'); }
      if (CONFIG.useSms && r[COL.phone]) { if (sendSms(String(r[COL.phone]), msg)) channels.push('SMS'); }
      if (channels.length) {
        sheet.getRange(rowNum, COL.fu1 + s + 1).setValue(fmt(today) + ' (' + channels.join(' + ') + ')');
        sent++;
      } else {
        appendNote(sheet, rowNum, r[COL.notes], 'No email or phone to follow up.');
      }
      break;
    }
  });
  SpreadsheetApp.getActive().toast(sent + ' follow-up' + (sent === 1 ? '' : 's') + ' sent.');
}

function customerReplied(email, sinceDate) {
  const q = 'from:' + email + ' after:' + Utilities.formatDate(sinceDate, Session.getScriptTimeZone(), 'yyyy/MM/dd');
  return GmailApp.search(q, 0, 1).length > 0;
}

function sendSms(phone, body) {
  const props = PropertiesService.getScriptProperties();
  const user = props.getProperty('CLICKSEND_USER'), key = props.getProperty('CLICKSEND_KEY');
  if (!user || !key) return false;
  let to = phone.replace(/[^\d+]/g, '');
  if (to.startsWith('0')) to = '+61' + to.slice(1);   // Australian numbers
  const msg = { to: to, body: body, source: 'sheets' };
  if (CONFIG.smsFrom) msg.from = CONFIG.smsFrom;
  const res = UrlFetchApp.fetch('https://rest.clicksend.com/v3/sms/send', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: 'Basic ' + Utilities.base64Encode(user + ':' + key) },
    payload: JSON.stringify({ messages: [msg] })
  });
  return res.getResponseCode() === 200;
}

// Business and tradie name: read from the "Quote settings" tab when filled in, so a new client
// only edits that tab. Falls back to CONFIG above (used by the follow-up-only kit, which has no such tab).
function names_() {
  const out = { tradie: CONFIG.tradieName, business: CONFIG.businessName };
  try {
    const sh = SpreadsheetApp.getActive().getSheetByName((typeof tab_ === 'function') ? tab_('Quote settings') : 'Quote settings');
    if (sh) sh.getDataRange().getValues().forEach(function (r) {
      const key = String(r[0]).trim(), val = String(r[1] || '').trim();
      if (!val) return;
      if (key === 'Business name') out.business = val;
      if (key === 'Tradie name') out.tradie = val;
    });
  } catch (e) { /* keep CONFIG values */ }
  return out;
}

function fill(t, r) {
  const first = String(r[COL.customer] || '').trim().split(/\s+/)[0] || 'there';
  return t.replace(/\{first\}/g, first)
          .replace(/\{name\}/g, names_().tradie)
          .replace(/\{business\}/g, names_().business)
          .replace(/\{job\}/g, String(r[COL.job] || 'job').trim().toLowerCase());
}

function appendNote(sheet, rowNum, old, add) {
  sheet.getRange(rowNum, COL.notes + 1).setValue(old ? old + ' | ' + add : add);
}
function startOfDay(d) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
function fmt(d) { return Utilities.formatDate(d, Session.getScriptTimeZone(), 'yyyy-MM-dd'); }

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
