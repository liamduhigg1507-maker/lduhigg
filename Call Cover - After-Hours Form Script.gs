// After-hours AI receptionist sign-up form builder (Call Cover, after-hours version).
// Same steps as before: script.google.com > New project > paste > Save (Cmd+S) > Run.
// Price is kept the same as Call Cover ($100 setup + $290 every four weeks). Change it in the AGREEMENT text if the after-hours plan is priced differently.

var STRIPE_LINK = 'https://buy.stripe.com/fZufZj7HL4OC7xQ6498IU08';

var AGREEMENT =
  'Call Cover is run by Liam Duhigg, ABN 59 753 894 010, Sutherland Shire, NSW ("we"). By ticking the box and typing your name, the business named in this form ("you") agrees to the following.\n\n' +
  '1. The service. We set up and run an AI receptionist that answers the calls you miss, including after hours and weekends. After a one-time call-forwarding setup on your phone, calls you don\'t answer go to it automatically, any hour of any day. It can answer questions using the information you give us, take messages, book jobs into your Google Calendar, and try to put emergencies through to your mobile. It handles phone calls only. It is an AI and tells callers so if they ask.\n\n' +
  '2. Price. A one-off $100 setup deposit, then $290 every four weeks, paid by card through Stripe. No GST is added: the business is not registered for GST.\n\n' +
  '3. Deposit. The deposit is refunded in full if you cancel before we start setup. After setup starts, it is not refundable.\n\n' +
  '4. No lock-in. Either of us can cancel with 14 days\' written notice. Email is fine.\n\n' +
  '5. Your part. Give us accurate hours, services, prices and common questions, share the Google Calendar for bookings, set up call forwarding with the code we send, and tell us when your details change. Some phone plans charge for forwarded calls or have forwarding switched off; that\'s between you and your provider.\n\n' +
  '6. Limits. The receptionist can make mistakes. It does not guess: if it doesn\'t know, it takes a message. It never takes card details and never gives legal, medical or financial advice. We test it before it goes live and fix problems you report. An urgent transfer only connects if you answer your mobile. We are not responsible for a lost job or booking caused by a missed or mishandled call, except where the law says we can\'t exclude that.\n\n' +
  '7. Recording and privacy. Calls may be recorded and transcribed to run and improve the service, and the receptionist tells callers this at the start of each call. We use caller details only to deliver the service and never sell them. Our suppliers (such as ElevenLabs, Twilio, Google and Stripe) process call and payment data, and some store it outside Australia.\n\n' +
  '8. Changes. We\'ll give you 30 days\' notice of any price change.';

function buildAfterHoursForm() {
  var form = FormApp.create('After-hours AI receptionist sign-up');
  form.setDescription('Never miss an after-hours call again. Fill this in to start your AI receptionist. Takes about 5 minutes. Questions? Email liamduhigg@gmail.com');
  form.setCollectEmail(true);
  form.setConfirmationMessage('Thanks, got it. Liam will email you within one business day to set up your after-hours receptionist. If you have not paid the $100 deposit yet, do that now using the link at the end of the form.');

  form.addSectionHeaderItem().setTitle('Agreement').setHelpText(AGREEMENT);
  form.addTextItem().setTitle('Business name').setRequired(true);
  form.addTextItem().setTitle('ABN').setRequired(true);
  form.addTextItem().setTitle('Your full name (typing it here is your signature)').setRequired(true);
  form.addCheckboxItem()
    .setTitle('Agreement')
    .setChoiceValues(['I have read and agree to the agreement above.'])
    .setRequired(true);

  form.addPageBreakItem().setTitle('Your business').setHelpText('This is what we use to build your receptionist.');
  form.addTextItem().setTitle('Your mobile, for emergencies').setRequired(true);
  form.addTextItem().setTitle('The number customers call').setRequired(true);
  form.addMultipleChoiceItem()
    .setTitle('Phone carrier')
    .setChoiceValues(['Telstra', 'Optus', 'Vodafone', 'Other'])
    .setRequired(true);
  form.addParagraphTextItem().setTitle('Your normal working hours').setRequired(true);
  form.addParagraphTextItem()
    .setTitle('When do you usually miss calls?')
    .setHelpText('Calls you miss go to the receptionist automatically, at any hour. For example: after 4pm, on weekends, and when I am on a job.')
    .setRequired(true);
  form.addParagraphTextItem().setTitle('Services and prices').setRequired(true);
  form.addParagraphTextItem().setTitle('Service area / suburbs you cover');
  form.addParagraphTextItem().setTitle('Common questions customers ask, and your answers');
  form.addParagraphTextItem()
    .setTitle('What counts as an emergency (put straight through to you)?')
    .setHelpText('For example: burst pipe, no power, gas smell.')
    .setRequired(true);
  form.addParagraphTextItem()
    .setTitle('What should it do with non-urgent calls?')
    .setHelpText('For example: take a message and I ring back in the morning, or book the next free slot.')
    .setRequired(true);
  form.addTextItem().setTitle('Google Calendar email for bookings').setRequired(true);

  form.addPageBreakItem().setTitle('Deposit');
  var depositText = STRIPE_LINK
    ? 'Last step: pay the $100 setup deposit here: ' + STRIPE_LINK + ' We start setup once it is paid.'
    : 'Last step: pay the $100 setup deposit using the link Liam sends you. We start setup once it is paid.';
  form.addSectionHeaderItem().setTitle('Pay the $100 setup deposit').setHelpText(depositText);

  Logger.log('Share this link with customers: ' + form.getPublishedUrl());
  Logger.log('Edit the form here: ' + form.getEditUrl());
}
