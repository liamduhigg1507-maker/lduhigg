// Every section of the app. Add a new one here and it shows on the dashboard.
// status: 'live' (open it), 'soon' (shown, greyed out).
export const MODULES = [
  { id: 'quoting', name: 'Quoting agent', desc: 'Describe a job, get a priced quote, approve and send.', href: '/quotes', status: 'live',
    tabs: [{ label: 'Quotes', href: '/quotes' }, { label: 'New quote', href: '/quotes/new' }, { label: 'Prices', href: '/prices' }] },
  { id: 'followups', name: 'Quote follow-ups', desc: 'Chases unanswered quotes on day 2, 7 and 14. Runs by itself every morning.', href: '/quotes', status: 'live' },
  { id: 'consulting', name: 'AI consulting', desc: 'Audit of where AI saves your business time.', href: '#', status: 'soon' },
  { id: 'knowledge', name: 'Staff knowledge base', desc: 'Your team asks, it answers from your own docs.', href: '#', status: 'soon' },
  { id: 'enquiries', name: 'Enquiry replies', desc: 'Answers new enquiries in minutes, in your voice.', href: '#', status: 'soon' }
];
export const moduleById = (id) => MODULES.find((m) => m.id === id);
