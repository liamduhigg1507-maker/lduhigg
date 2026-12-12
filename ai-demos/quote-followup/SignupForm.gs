/**
 * Builds the "Quote follow-ups: sign-up" Google Form, a responses sheet,
 * and an email alert to Liam for every new sign-up.
 * Run createSignupForm() once from script.google.com (New project).
 */

// ---- Fill these in before running ----
const PRICE_SETUP = '$500';
const PRICE_MONTHLY = '$200 a month';
const TERMS = 'Month to month. Cancel any time with 14 days notice.';
const ALERT_EMAIL = 'liamduhigg@gmail.com';
// ---------------------------------------

function createSignupForm() {
  const form = FormApp.create('Quote follow-ups: sign-up');
  form.setDescription(
    'Thanks for signing up with L Duhigg. This takes about 5 minutes. ' +
    'We use it to set up your automatic quote follow-ups in your own wording. ' +
    'Nothing is sent to any customer until you approve the messages.')
    .setCollectEmail(false)
    .setProgressBar(true)
    .setConfirmationMessage('Thanks! Last step: set up your payment here: https://buy.stripe.com/28E28t2nrch4cSa3W18IU0a ($500 setup, then $200 a month, cancel any time with 14 days notice). Liam will be in touch within one business day to show you your messages before anything goes live.');

  const email = FormApp.createTextValidation().requireTextIsEmail().build();
  const num = FormApp.createTextValidation().requireNumber().build();

  // 1. Business
  form.addSectionHeaderItem().setTitle('Your business');
  form.addTextItem().setTitle('Business name').setRequired(true);
  form.addTextItem().setTitle('Your name').setRequired(true);
  form.addTextItem().setTitle('Mobile').setRequired(true);
  form.addTextItem().setTitle('Email you send quotes from').setHelpText('Follow-ups are sent from this address.').setValidation(email).setRequired(true);
  form.addListItem().setTitle('Trade').setChoiceValues(['Plumbing', 'Electrical', 'Air conditioning', 'Roofing', 'Landscaping', 'Building', 'Painting', 'Other']).setRequired(true);
  form.addTextItem().setTitle('Suburb');
  form.addTextItem().setTitle('ABN (optional)');

  // 2. Quotes
  form.addPageBreakItem().setTitle('Your quotes');
  form.addCheckboxItem().setTitle('How do you send quotes now?').setChoiceValues(['Email', 'Text message', 'ServiceM8', 'Tradify', 'simPRO', 'Xero', 'MYOB', 'Paper']).showOtherOption(true).setRequired(true);
  form.addTextItem().setTitle('Roughly how many quotes do you send a month?').setValidation(num);
  form.addTextItem().setTitle('Roughly how many never get an answer?').setValidation(num);
  form.addTextItem().setTitle('Average job value ($)').setValidation(num);

  // 3. Messages
  form.addPageBreakItem().setTitle('Your follow-up messages');
  form.addCheckboxItem().setTitle('Send follow-ups by').setChoiceValues(['Text message', 'Email']).setRequired(true);
  form.addMultipleChoiceItem().setTitle('When should follow-ups go out?')
    .setChoiceValues(['Day 2, day 7 and day 14 after the quote (recommended)', 'Day 3 and day 10 only'])
    .showOtherOption(true).setRequired(true);
  form.addTextItem().setTitle('What name should the messages come from?').setHelpText('e.g. "Dave from Kestrel Plumbing"').setRequired(true);
  form.addParagraphTextItem().setTitle('How do you normally talk to customers?').setHelpText('e.g. casual, "mate", sign off with "Cheers, Dave". Anything you would never say?');
  form.addTextItem().setTitle('Where should customer replies go?').setHelpText('Mobile number and/or email').setRequired(true);
  form.addTextItem().setTitle('Any times we should never send texts?').setHelpText('e.g. not before 8am, not on Sundays');

  // 4. Open quotes
  form.addPageBreakItem().setTitle('Quotes to start chasing');
  form.addParagraphTextItem().setTitle('Open quotes from the last month (optional)')
    .setHelpText('One per line: customer name, phone or email, job, amount, date sent. Or skip this and email a spreadsheet to ' + ALERT_EMAIL + '.');

  // 5. Extras
  form.addMultipleChoiceItem().setTitle('Would you like us to also write your quotes for you later? (quoting agent)')
    .setChoiceValues(['Yes, tell me more', 'Maybe later', 'No thanks']);

  // 6. Agreement
  form.addPageBreakItem().setTitle('Agreement');
  form.addCheckboxItem().setTitle('Price and terms')
    .setChoiceValues(['I agree to ' + PRICE_SETUP + ' setup, then ' + PRICE_MONTHLY + '. ' + TERMS])
    .setRequired(true);
  form.addCheckboxItem().setTitle('Your customers')
    .setChoiceValues(['I confirm everyone we follow up asked me for a quote, and I will mark anyone who asks to stop.'])
    .setRequired(true);
  form.addTextItem().setTitle('Type your full name to sign').setRequired(true);
  form.addDateItem().setTitle('Date').setRequired(true);

  // Responses sheet + email alert
  const ss = SpreadsheetApp.create('Quote follow-ups: sign-ups (responses)');
  form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());
  ScriptApp.newTrigger('notifyNewSignup').forForm(form).onFormSubmit().create();

  Logger.log('Form to send to clients: ' + form.getPublishedUrl());
  Logger.log('Edit the form: ' + form.getEditUrl());
  Logger.log('Responses sheet: ' + ss.getUrl());
  MailApp.sendEmail(ALERT_EMAIL, 'Your quote follow-up sign-up form is ready',
    'Send this link to clients:\n' + form.getPublishedUrl() +
    '\n\nEdit the form:\n' + form.getEditUrl() +
    '\n\nResponses sheet:\n' + ss.getUrl());
}

function notifyNewSignup(e) {
  const lines = e.response.getItemResponses().map(r => {
    const a = r.getResponse();
    return r.getItem().getTitle() + ': ' + (Array.isArray(a) ? a.join(', ') : a);
  });
  const biz = (lines.find(l => l.startsWith('Business name:')) || 'New client').replace('Business name: ', '');
  MailApp.sendEmail(ALERT_EMAIL, 'New quote follow-up sign-up: ' + biz, lines.join('\n'));
}
