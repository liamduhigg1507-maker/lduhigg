// Noah's script: client text, setup call, troubleshooting, objections. Served to admins only (see /api/admin/script).
export const NOAH_SCRIPT = [
  { id: 'text', title: 'Text to send before the setup call', copy: true, body:
`Hi [Name], it's Noah from L Duhigg. Before we set up your quoting app, please have these ready:
1. Your ABN
2. Your licence number
3. Your price list (a photo is fine)

One more thing: our emails can land in junk. Check there, and tap "Not spam" if you find one.` },
  { id: 'call', title: 'Setup call script', items: [
    'Check first: they have PAID, and have their ABN, licence number and price list.',
    'Open: "Thanks for paying. This takes about 10 minutes. By the end you\'ll have your first quote."',
    'Ask: "Do you charge a deposit before the job? What percent?"',
    'Ask: "Do your prices include GST?"',
    'Ask: "Any rules the quotes must follow? Like a minimum callout fee."',
    'Open Admin. Tick Paid. Fill in business, name, email, ABN, licence, phone, deposit %.',
    'Paste the price list, or use the photo. Create the client.',
    'Tell them: "You\'ll get an email. It could be in junk. Tap Not spam."',
    'Tell them: "Open the app and tap Continue with Google. Use the same email you gave me."',
    'First quote together: New quote, describe a small job, check the amount.',
    'Show Edit quote, then Approve and send. Show Won, Replied and Lost.',
    'Close: "The app chases your customers on day 2, 7 and 14. If anything goes wrong, I\'ll text you the tips."'] },
  { id: 'wrong', title: 'When something goes wrong (tell the client)', items: [
    'Wait one minute. Try once more.',
    'Still no good? Refresh the page.',
    'Still no good? Email us. Say what you tapped and what you saw.',
    'Quote amount wrong? Edit the price list on the Prices page, then check the deposit percentage.',
    'To fix one quote, tap Edit quote.',
    'To change the deposit percent, they email us. Noah changes it in Admin.',
    'Email missing? Check junk. Tap Not spam.'] },
  { id: 'obj', title: 'Objections', qa: [
    ['"It\'s too expensive."', 'Do you win every quote you send? One extra job pays for the month. No lock-in, 14 days\' notice.'],
    ['"I already use ServiceM8 / Tradify."', 'This does one thing well: writes the quote fast and chases it. It sits next to what you use.'],
    ['"I\'m not good with tech."', 'You type the job like a text message. I set it all up for you.'],
    ['"What if it gets the price wrong?"', 'You see every quote first. Nothing goes out until you tap Approve. It only uses prices from your own list.'],
    ['"Will customers know it\'s AI?"', 'It goes out under your name and business. It reads like you wrote it.'],
    ['"I\'ll think about it."', 'No worries. What would help you decide? Don\'t push. Follow up in 2 days.'],
    ['"What happens to my customers\' details?"', 'They stay in your account. We never sell them. Anything harder, pass to Liam.'],
    ['"How do I cancel?"', 'Tell us 14 days before. No lock-in.'],
    ['"Emails go to junk."', 'Early days. Tap Not spam once and it learns. We\'re moving to our own email address soon.'],
    ['Don\'t know the answer?', 'Good question. Let me check and text you. Then message Liam.']] }
];
