/* Computer players, easiest first. slip = how badly it misjudges, ms = thinking time. */
(function (root) {
const LEVELS = [
  { id: 'wren', name: 'Pip', bird: 'fairy-wren', note: 'Just hatched. Leaves pieces lying about.', opts: { depth: 1, slip: 1, ms: 1000 } },
  { id: 'galah', name: 'Dottie', bird: 'galah', note: 'Cheeky. Grabs things, misses threats.', opts: { depth: 2, slip: .45, ms: 1500 } },
  { id: 'magpie', name: 'Swoop', bird: 'magpie', note: 'Attacks early. Slips now and then.', opts: { depth: 3, slip: .14, ms: 2500 } },
  { id: 'kooka', name: 'Old Merv', bird: 'kookaburra', note: 'Patient. Laughs at loose moves.', opts: { depth: 5, slip: 0, ms: 700 } },
  { id: 'eagle', name: 'Marra', bird: 'wedge-tailed eagle', note: 'Sees a long way. No mercy.', opts: { depth: 30, slip: 0, ms: 2000 } }
];
if (typeof module === 'object' && module.exports) module.exports = LEVELS; else root.LEVELS = LEVELS;
})(typeof self !== 'undefined' ? self : globalThis);
