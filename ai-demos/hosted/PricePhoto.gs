/**
 * PRICE PHOTO STEP (hosted quoting agent)
 * A client sends Noah a photo of their prices. Noah (or Liam) forwards it to the script owner's Gmail
 * with a subject like:   PRICES ACMEPL
 * (ACMEPL = the client's code from the Clients tab). Every 10 minutes this script:
 *   1. finds those emails with a photo or PDF attached,
 *   2. has Gemini (free key GEMINI_API_KEY) read the prices,
 *   3. adds the new items to that client's "CODE: Price list" tab, highlighted yellow,
 *   4. emails the owner what it added and what it could not read.
 * Someone MUST check the yellow rows before the first real quote: handwriting can be misread.
 * Safety: only emails from the owner, or from addresses in Script Property PHOTO_SENDERS
 * (comma separated, e.g. Noah's email), are used. Anyone else is ignored.
 * Same Apps Script project as Onboarding.gs and QuotingAgent.gs. Run installPricePhotoTrigger once.
 */

const PHOTO = {
  label: 'price-photo-done',
  maxPerRun: 5,
  mimeOk: /^(image\/(jpeg|png|webp|heic|heif)|application\/pdf)$/i
};

function installPricePhotoTrigger() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'importPricePhotos') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('importPricePhotos').timeBased().everyMinutes(10).create();
}

function importPricePhotos() {
  try {
    const me = Session.getEffectiveUser().getEmail().toLowerCase();
    const extra = String(PropertiesService.getScriptProperties().getProperty('PHOTO_SENDERS') || '')
      .toLowerCase().split(/[,\s;]+/).filter(Boolean);
    const allowed = [me].concat(extra);
    const label = GmailApp.getUserLabelByName(PHOTO.label) || GmailApp.createLabel(PHOTO.label);
    const codes = hostedCodes_();
    const threads = GmailApp.search('subject:prices has:attachment newer_than:3d -label:' + PHOTO.label, 0, PHOTO.maxPerRun);
    threads.forEach(function (th) {
      try { handlePhotoThread_(th, allowed, codes, me); }
      catch (err) { alertOwner_('Price photo', err); }
      th.addLabel(label);   // never retry the same email forever
    });
  } finally { useClient_(null); }
}

function handlePhotoThread_(thread, allowed, codes, owner) {
  const msg = thread.getMessages()[0];
  const from = (String(msg.getFrom()).match(/<([^>]+)>/) || [null, msg.getFrom()])[1].trim().toLowerCase();
  if (allowed.indexOf(from) === -1) return;                       // not an allowed sender: ignore quietly
  const code = clientCodeFromSubject_(msg.getSubject(), codes);
  if (!code) {
    MailApp.sendEmail(owner, 'Price photo: no matching client code',
      'I could not match a client code in the subject "' + msg.getSubject() + '". Use: PRICES CODE (for example PRICES ACMEPL). Codes: ' + codes.join(', '));
    return;
  }
  const files = msg.getAttachments().filter(function (a) { return PHOTO.mimeOk.test(a.getContentType()) && a.getSize() < 15 * 1024 * 1024; });
  if (!files.length) return;
  useClient_(code);
  const all = { items: [], unreadable: [] };
  files.forEach(function (f) {
    const out = parsePhotoItems_(callGeminiVision_(f));
    all.items = all.items.concat(out.items);
    all.unreadable = all.unreadable.concat(out.unreadable);
  });
  const res = addPhotoItems_(all.items);
  MailApp.sendEmail(owner, 'Price photo read for ' + code + ': ' + res.added + ' added',
    'Client code: ' + code + '\nAdded to the Price list tab (yellow rows): ' + res.added +
    '\nSkipped because already in the list: ' + res.skipped +
    (all.unreadable.length ? '\nCould not read: ' + all.unreadable.join('; ') : '') +
    '\n\nCHECK the yellow rows against the photo before the first quote. Prices are entered as written on the photo. ' +
    'If the client\'s prices include GST, fix that in the Quote settings tab.\n\n' +
    SpreadsheetApp.getActive().getUrl());
}

function clientCodeFromSubject_(subject, codes) {
  const m = String(subject || '').toUpperCase().match(/PRICES?\s*[:\-]?\s*([A-Z0-9]{2,12})/);
  return m && codes.indexOf(m[1]) !== -1 ? m[1] : '';
}

// Adds items the list does not already hold. Returns counts.
function addPhotoItems_(items) {
  const sheet = SpreadsheetApp.getActive().getSheetByName(tab_(QA.priceSheet));
  if (!sheet) throw new Error('No Price list tab for this client.');
  const have = {};
  if (sheet.getLastRow() > 1) {
    sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getValues().forEach(function (r) { have[String(r[0]).trim().toLowerCase()] = true; });
  }
  const fresh = [];
  let skipped = 0;
  items.forEach(function (it) {
    const k = it.item.toLowerCase();
    if (have[k]) { skipped++; return; }
    have[k] = true;
    fresh.push([it.item, it.unit, it.price, it.notes ? it.notes + ' (from photo)' : 'from photo, check']);
  });
  if (fresh.length) {
    const start = Math.max(sheet.getLastRow(), 1) + 1;
    sheet.getRange(start, 1, fresh.length, 4).setValues(fresh).setBackground('#fff2cc');
  }
  return { added: fresh.length, skipped: skipped };
}

// Turns Gemini's JSON text into clean rows. Pure, so it can be tested.
// Expected: {"items":[{"item":"","unit":"","price":0,"notes":""}],"unreadable":["..."]}
function parsePhotoItems_(text) {
  let data = {};
  try { data = JSON.parse(String(text || '{}').replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')); } catch (e) { data = {}; }
  const items = [], unreadable = [];
  (Array.isArray(data.items) ? data.items : []).forEach(function (r) {
    const item = String((r && r.item) || '').trim().slice(0, 120);
    const price = parseFloat(String((r && r.price) === undefined ? '' : r.price).replace(/[$,\s]/g, ''));
    if (!item || isNaN(price) || price < 0 || price > 1000000) { if (item) unreadable.push(item); return; }
    items.push({ item: item, unit: String((r && r.unit) || 'each').trim().slice(0, 30) || 'each', price: price, notes: String((r && r.notes) || '').trim().slice(0, 200) });
  });
  (Array.isArray(data.unreadable) ? data.unreadable : []).forEach(function (u) { if (u) unreadable.push(String(u).slice(0, 120)); });
  return { items: items, unreadable: unreadable };
}

function callGeminiVision_(blob) {
  const key = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
  if (!key) throw new Error('Add GEMINI_API_KEY in Script Properties (free key: aistudio.google.com/api-keys).');
  const prompt = 'This is a photo or PDF of a tradesperson\'s price list. Read every item and price. ' +
    'Reply with ONLY a JSON object (no markdown): {"items":[{"item":"name","unit":"each|hour|m2|m|day|job","price":number,"notes":"short or empty"}],' +
    '"unreadable":["anything you could not read with confidence"]}. Price is a plain number with no $ sign, exactly as written. ' +
    'Do not guess. If a price is unclear, put the item in unreadable instead.';
  const body = {
    contents: [{ role: 'user', parts: [
      { text: prompt },
      { inline_data: { mime_type: blob.getContentType(), data: Utilities.base64Encode(blob.getBytes()) } }
    ] }],
    generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 8000 }
  };
  const errors = [];
  for (let i = 0; i < QA.geminiModels.length; i++) {
    const model = QA.geminiModels[i];
    const res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent', {
      method: 'post', contentType: 'application/json', headers: { 'x-goog-api-key': key },
      payload: JSON.stringify(body), muteHttpExceptions: true
    });
    const code = res.getResponseCode();
    let data = {};
    try { data = JSON.parse(res.getContentText() || '{}'); } catch (e) { /* keep {} */ }
    if (code === 200) {
      const cand = (data.candidates || [])[0];
      const parts = (cand && cand.content && cand.content.parts) || [];
      const text = parts.map(function (p) { return p.text || ''; }).join('').trim();
      if (text) return text;
      errors.push(model + ': empty answer');
    } else {
      errors.push(model + ' ' + code + ': ' + ((data.error && data.error.message) || res.getContentText()).slice(0, 200));
      if (code === 400 || code === 401 || code === 403) break;
    }
  }
  throw new Error('Gemini could not read the photo. ' + errors.join(' | '));
}
