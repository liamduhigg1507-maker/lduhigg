/**
 * Builds the "Quoting agent: sign-up" Google Form, a responses sheet,
 * and an email alert to Liam for every new sign-up.
 * Run createQuotingSignupForm() once from script.google.com (New project).
 */

// ---- Check these before running ----
const QS_PRICE_SETUP = '$2,500';
const QS_PRICE_MONTHLY = '$400 a month';
const QS_INCLUDES = 'Includes automatic quote follow-ups and the AI running costs.';
const QS_TERMS = 'Month to month. Cancel any time with 14 days notice.';
const QS_ALERT_EMAIL = 'liamduhigg@gmail.com';
// -------------------------------------

function createQuotingSignupForm() {
  const form = FormApp.create('Quoting agent: sign-up');
  form.setDescription(
    'Thanks for signing up with L Duhigg. This takes about 10 minutes. ' +
    'We use it to set up your quoting agent: you describe a job on your phone, it drafts the quote ' +
    'from your own price list, you check it and tap Approved, and it goes to the customer and gets followed up. ' +
    'Nothing goes to any customer until you approve it.')
    .setCollectEmail(false)
    .setProgressBar(true)
    .setConfirmationMessage('Thanks! Last step: set up your payment here: https://buy.stripe.com/28EcN7fadgxkg4mbot8IU09 ($2,500 setup, then $400 a month, cancel any time with 14 days notice). Liam will be in touch within one business day to go through your price list.');

  const email = FormApp.createTextValidation().requireTextIsEmail().build();
  const num = FormApp.createTextValidation().requireNumber().build();

  // 1. Business (goes on every quote)
  form.addSectionHeaderItem().setTitle('Your business').setHelpText('This goes on the top of every quote.');
  form.addTextItem().setTitle('Business name').setRequired(true);
  form.addTextItem().setTitle('Your name').setRequired(true);
  form.addTextItem().setTitle('Mobile').setRequired(true);
  form.addTextItem().setTitle('Email you send quotes from').setHelpText('Quotes and follow-ups are sent from this address.').setValidation(email).setRequired(true);
  form.addListItem().setTitle('Trade').setChoiceValues(['Plumbing', 'Electrical', 'Air conditioning', 'Roofing', 'Landscaping', 'Building', 'Painting', 'Other']).setRequired(true);
  form.addTextItem().setTitle('Suburb');
  form.addTextItem().setTitle('ABN').setRequired(true);
  form.addTextItem().setTitle('Licence number (if it goes on your quotes)');
  form.addMultipleChoiceItem().setTitle('Are you registered for GST?').setChoiceValues(['Yes', 'No']).setRequired(true);

  // 2. Quoting now
  form.addPageBreakItem().setTitle('How you quote now');
  form.addCheckboxItem().setTitle('How do you write quotes now?').setChoiceValues(['Word / Google Doc', 'Excel / Sheets', 'ServiceM8', 'Tradify', 'simPRO', 'Xero', 'MYOB', 'Paper', 'In my head / text message']).showOtherOption(true).setRequired(true);
  form.addTextItem().setTitle('Roughly how many quotes do you send a month?').setValidation(num);
  form.addTextItem().setTitle('How long does one quote take you (minutes)?').setValidation(num);
  form.addTextItem().setTitle('Average job value ($)').setValidation(num);

  // 3. Prices and rules
  form.addPageBreakItem().setTitle('Your prices and rules').setHelpText('The agent can only use prices you give us. It never makes them up.');
  form.addParagraphTextItem().setTitle('Your main prices')
    .setHelpText('One per line: item, unit, price. e.g. "Call-out fee, each, $120" or "Labour, hour, $110". ' +
      'Or skip this and email your price list (any format, even a photo) to ' + QS_ALERT_EMAIL + '.');
  form.addMultipleChoiceItem().setTitle('Are your prices including or excluding GST?').setChoiceValues(['Excluding GST', 'Including GST']).setRequired(true);
  form.addParagraphTextItem().setTitle('Your quoting rules')
    .setHelpText('e.g. always add a call-out fee, minimum 1 hour labour, round up to the half hour, add 10% to materials.');
  form.addTextItem().setTitle('How many days is a quote valid for?').setValidation(num);
  form.addTextItem().setTitle('Deposit to book (% of total, 0 if none)').setValidation(num);
  form.addParagraphTextItem().setTitle('Payment terms to show on quotes').setHelpText('e.g. "Payment due on completion. Bank transfer or card."');

  // 4. Follow-ups
  form.addPageBreakItem().setTitle('Follow-ups (included)');
  form.addCheckboxItem().setTitle('Send follow-ups by').setChoiceValues(['Text message', 'Email']).setRequired(true);
  form.addMultipleChoiceItem().setTitle('When should follow-ups go out?')
    .setChoiceValues(['Day 2, day 7 and day 14 after the quote (recommended)', 'Day 3 and day 10 only'])
    .showOtherOption(true).setRequired(true);
  form.addTextItem().setTitle('What name should quotes and messages come from?').setHelpText('e.g. "Dave from Kestrel Plumbing"').setRequired(true);
  form.addParagraphTextItem().setTitle('How do you normally talk to customers?').setHelpText('e.g. casual, "mate", sign off with "Cheers, Dave". Anything you would never say?');
  form.addTextItem().setTitle('Any times we should never send texts?').setHelpText('e.g. not before 8am, not on Sundays');

  // 5. Agreement
  form.addPageBreakItem().setTitle('Agreement');
  form.addCheckboxItem().setTitle('Price and terms')
    .setChoiceValues(['I agree to ' + QS_PRICE_SETUP + ' setup, then ' + QS_PRICE_MONTHLY + '. ' + QS_INCLUDES + ' ' + QS_TERMS])
    .setRequired(true);
  form.addCheckboxItem().setTitle('Checking quotes')
    .setChoiceValues(['I understand the agent drafts quotes and I check and approve every quote before it goes to a customer.'])
    .setRequired(true);
  form.addCheckboxItem().setTitle('Your customers')
    .setChoiceValues(['I confirm everyone we quote and follow up asked me for a quote, and I will mark anyone who asks to stop.'])
    .setRequired(true);
  form.addTextItem().setTitle('Type your full name to sign').setRequired(true);
  form.addDateItem().setTitle('Date').setRequired(true);

  // Responses sheet + email alert
  const ss = SpreadsheetApp.create('Quoting agent: sign-ups (responses)');
  form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());
  ScriptApp.newTrigger('notifyQuotingSignup').forForm(form).onFormSubmit().create();

  Logger.log('Form to send to clients: ' + form.getPublishedUrl());
  Logger.log('Edit the form: ' + form.getEditUrl());
  Logger.log('Responses sheet: ' + ss.getUrl());
  MailApp.sendEmail(QS_ALERT_EMAIL, 'Your quoting agent sign-up form is ready',
    'Send this link to clients:\n' + form.getPublishedUrl() +
    '\n\nEdit the form:\n' + form.getEditUrl() +
    '\n\nResponses sheet:\n' + ss.getUrl());
}

function notifyQuotingSignup(e) {
  const lines = e.response.getItemResponses().map(r => {
    const a = r.getResponse();
    return r.getItem().getTitle() + ': ' + (Array.isArray(a) ? a.join(', ') : a);
  });
  const biz = (lines.find(l => l.startsWith('Business name:')) || 'New client').replace('Business name: ', '');
  MailApp.sendEmail(QS_ALERT_EMAIL, 'New quoting agent sign-up: ' + biz, lines.join('\n'));
}
