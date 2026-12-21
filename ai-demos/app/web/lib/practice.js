// Practice levels for Noah. Agent ids are ElevenLabs voice agents.
export const LEVELS = [
  { id: 'l1', level: 1, name: 'Barb', role: 'Friendly landscaper', blurb: 'Easy. Warm, paid, ready. Learn the 8 steps.', agent: 'agent_5401mac5e4e6en2a58wv3kzf5v40' },
  { id: 'l2', level: 2, name: 'Dave', role: 'Plumber who paid', blurb: 'Medium. Asks questions, raises objections.', agent: 'agent_6001mac5avbme0vtsnh07wvy3apq' },
  { id: 'l3', level: 3, name: 'Kev', role: 'Rushed sceptic', blurb: 'Hard. No time, doubts it works.', agent: 'agent_7001mac5e696e6x9aepqa5h8e7e8' },
  { id: 'l4', level: 4, name: 'Sandra', role: 'Angry customer who wants out', blurb: 'Expert. Upset, wants a refund.', agent: 'agent_1501mac5e81aev4vp3fxdjxh0kdt' },
];
export const talkUrl = (agent) => 'https://elevenlabs.io/app/talk-to?agent_id=' + agent;
export const STEPS = ['Greet and confirm they paid', 'Collect business name, ABN, licence', 'Collect price list', 'Ask about deposit', 'Set up their account', 'Send sign-in link', 'Draft a test quote together', 'Explain follow-ups and next steps'];
