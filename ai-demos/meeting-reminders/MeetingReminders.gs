/**
 * Meeting reminders for L Duhigg sales meetings.
 *
 * Watches a Google Calendar for meetings Jensen books (title starts with
 * "15 min:") and reminds the client by email (and text, if turned on):
 *   1 day before, 3 hours before, 1 hour before, 10 minutes before.
 *
 * Setup (laptop, 5 minutes):
 *  1. script.google.com > New project. Paste this file. Save.
 *  2. Check CONFIG below (calendar, team emails, names).
 *  3. Left side: Services (+) > Google Calendar API > Add (so it can read Meet links).
 *  4. Pick turnOnReminders at the top and click Run. Allow the permissions.
 *  It then checks the calendar every 5 minutes by itself.
 *
 * How Jensen books a meeting so it works:
 *  - Title starts with "15 min:"  e.g. "15 min: winning back quiet quotes (Mick's Plumbing)"
 *  - Invite the client's email, Axel, and the calendar this script watches.
 *  - In the description add two lines:  Name: Mick   and   Phone: 0412 345 678
 *  - Click "Add Google Meet video conferencing" when making the event. The Meet
 *    link then goes in the invite and in every reminder automatically.
 */

const RCONFIG = {
  calendarId: 'primary',            // the calendar the meetings are on (or a shared calendar's ID)
  titleStartsWith: '15 min:',
  hostName: 'Axel',                 // who the client is meeting
  businessName: 'L Duhigg',
  replyTo: '',                      // optional, e.g. Axel's email so replies go to him
  teamEmails: ['liamduhigg@gmail.com'],   // add Jensen's and Axel's emails: they never get reminders
  // Texts are optional. They need a ClickSend account. Add Script Properties
  // CLICKSEND_USER and CLICKSEND_KEY (never paste the key here) and set useSms true.
  useSms: false,
  smsFrom: ''
};

// Offsets in minutes before the start. Edit the wording freely.
// {first} name, {host}, {business}, {when} e.g. "tomorrow at 10:30am", {time} e.g. "10:30am", {join}
const REMINDERS = [
  { key: 'r1d', mins: 1440, subject: 'Reminder: your 15 minutes with {host} tomorrow',
    text: "Hi {first}, just a reminder you're booked in with {host} from {business} {when} for 15 minutes about winning back the quotes that go quiet.{join} If that time no longer suits, just reply and we'll move it." },
  { key: 'r3h', mins: 180, subject: 'Today at {time}: your 15 minutes with {host}',
    text: "Hi {first}, {host} from {business} here. Looking forward to our chat today at {time}.{join}" },
  { key: 'r1h', mins: 60, subject: 'In 1 hour: your 15 minutes with {host}',
    text: "Hi {first}, quick heads up, we're on in an hour at {time}.{join} Talk soon, {host}." },
  { key: 'r10m', mins: 10, subject: 'Starting in 10 minutes',
    text: "Hi {first}, {host} here. We're on in 10 minutes.{join}" }
];

// ---------- triggers ----------

function turnOnReminders() {
  turnOffReminders();
  ScriptApp.newTrigger('sendMeetingReminders').timeBased().everyMinutes(5).create();
  Logger.log('Meeting reminders are on. Checking every 5 minutes.');
}

function turnOffReminders() {
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === 'sendMeetingReminders')
    .forEach(t => ScriptApp.deleteTrigger(t));
}

// ---------- main ----------

function sendMeetingReminders() {
  try {
    return sendMeetingReminders_();
  } catch (err) {
    alertOwner_('Meeting reminders', err);
    throw err;
  }
}

function sendMeetingReminders_() {
  const cal = RCONFIG.calendarId === 'primary'
    ? CalendarApp.getDefaultCalendar() : CalendarApp.getCalendarById(RCONFIG.calendarId);
  if (!cal) throw new Error('Calendar not found: ' + RCONFIG.calendarId);

  const now = new Date();
  const until = new Date(now.getTime() + 25 * 3600 * 1000);
  const team = RCONFIG.teamEmails.map(e => e.toLowerCase());
  let sent = 0;

  cal.getEvents(now, until).forEach(ev => {
    if (!ev.getTitle().trim().toLowerCase().startsWith(RCONFIG.titleStartsWith.toLowerCase())) return;
    const start = ev.getStartTime();
    const minsLeft = (start.getTime() - now.getTime()) / 60000;
    if (minsLeft <= 0) return;

    // All reminders whose time has come but that haven't gone yet.
    const due = REMINDERS.filter(r => minsLeft <= r.mins && ev.getTag(r.key) !== 'sent');
    if (!due.length) return;
    // If several are due at once (meeting booked late), only send the closest one.
    const r = due.reduce((a, b) => (a.mins < b.mins ? a : b));

    const info = clientInfo_(ev, team);
    if (!info.email && !info.phone) return;

    const msg = fill_(r.text, info, start, ev);
    if (info.email) {
      const opts = { name: RCONFIG.hostName + ' - ' + RCONFIG.businessName };
      if (RCONFIG.replyTo) opts.replyTo = RCONFIG.replyTo;
      GmailApp.sendEmail(info.email, fill_(r.subject, info, start, ev), msg + '\n\n' + RCONFIG.hostName + '\n' + RCONFIG.businessName, opts);
    }
    if (RCONFIG.useSms && info.phone) sendReminderSms_(info.phone, msg);

    due.forEach(d => ev.setTag(d.key, 'sent'));   // mark this one (and any skipped earlier ones) done
    sent++;
  });
  if (sent) Logger.log('Sent ' + sent + ' reminder(s).');
}

// ---------- helpers ----------

function clientInfo_(ev, team) {
  const desc = ev.getDescription() || '';
  const pick = label => {
    const m = desc.replace(/<[^>]+>/g, '\n').match(new RegExp('^\\s*' + label + '\\s*:\\s*(.+)$', 'im'));
    return m ? m[1].trim() : '';
  };
  const guest = ev.getGuestList().find(g => team.indexOf(g.getEmail().toLowerCase()) === -1);
  const email = guest ? guest.getEmail() : '';
  const name = pick('Name') || (guest && guest.getName()) || '';
  return { email: email, phone: pick('Phone'), first: (name.split(' ')[0] || 'there') };
}

function fill_(t, info, start, ev) {
  const tz = Session.getScriptTimeZone();
  const time = Utilities.formatDate(start, tz, 'h:mma').toLowerCase();
  const today = Utilities.formatDate(new Date(), tz, 'yyyyMMdd');
  const tomorrow = Utilities.formatDate(new Date(Date.now() + 86400000), tz, 'yyyyMMdd');
  const day = Utilities.formatDate(start, tz, 'yyyyMMdd');
  const when = day === today ? 'today at ' + time
    : day === tomorrow ? 'tomorrow at ' + time
    : Utilities.formatDate(start, tz, 'EEEE d MMMM') + ' at ' + time;
  const link = meetLink_(ev);
  const join = link ? ' Join here: ' + link : ' ' + RCONFIG.hostName + ' will call you on your mobile.';
  return t.replace(/\{first\}/g, info.first).replace(/\{host\}/g, RCONFIG.hostName)
    .replace(/\{business\}/g, RCONFIG.businessName).replace(/\{when\}/g, when)
    .replace(/\{time\}/g, time).replace(/\{join\}/g, join);
}

function meetLink_(ev) {
  // Google Meet links added with "Add Google Meet video conferencing" live in the
  // event's conference data. Reading it needs the Calendar API service:
  // in the editor, Services (+) > Google Calendar API > Add.
  try {
    const id = ev.getId().replace(/@google\.com$/, '');
    const calId = RCONFIG.calendarId === 'primary' ? 'primary' : RCONFIG.calendarId;
    const full = Calendar.Events.get(calId, id);
    if (full && full.hangoutLink) return full.hangoutLink;
  } catch (e) { /* service not added: fall back to links in the location or description */ }
  const text = (ev.getLocation() || '') + ' ' + (ev.getDescription() || '');
  const m = text.match(/https:\/\/meet\.google\.com\/[a-z0-9-]+/i) || text.match(/https:\/\/[^\s"<]*zoom\.us\/[^\s"<]+/i);
  return m ? m[0] : '';
}

function sendReminderSms_(phone, body) {
  const p = PropertiesService.getScriptProperties();
  const user = p.getProperty('CLICKSEND_USER'), key = p.getProperty('CLICKSEND_KEY');
  if (!user || !key) return;
  let to = String(phone).replace(/[^\d+]/g, '');
  if (to.charAt(0) === '0') to = '+61' + to.slice(1);
  const msg = { source: 'apps-script', to: to, body: body };
  if (RCONFIG.smsFrom) msg.from = RCONFIG.smsFrom;
  UrlFetchApp.fetch('https://rest.clicksend.com/v3/sms/send', {
    method: 'post', contentType: 'application/json',
    headers: { Authorization: 'Basic ' + Utilities.base64Encode(user + ':' + key) },
    payload: JSON.stringify({ messages: [msg] }), muteHttpExceptions: true
  });
}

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
