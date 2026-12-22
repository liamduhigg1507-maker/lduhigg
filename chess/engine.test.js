// Run: node chess/engine.test.js
const C = require('./engine.js'), assert = require('assert');
let n = 0; const t = (name, f) => { const s = Date.now(); f(); n++; console.log('ok', name, Date.now() - s + 'ms'); };
const last = pgn => C.Game.read(pgn).game;
// Published move counts: any rule mistake changes these numbers.
for (const [fen, d, want] of [
  [C.START, 4, 197281],
  ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', 3, 97862],
  ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', 5, 674624],
  ['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', 4, 422333],
  ['rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', 3, 62379],
  ['r4rk1/1pp1qppp/p1np1n2/2b1p1B1/2B1P1b1/P1NP1N2/1PP1QPPP/R4RK1 w - - 0 10', 3, 89890]])
  t('perft ' + want, () => { const p = new C.Position(fen), k = p.key(); assert.equal(C.perft(p, d), want); assert.equal(p.fen(), fen); assert.equal(p.key(), k); });
t('keys match a fresh load', () => { const g = last('1. e4 c5 2. e5 d5 3. exd6 Nf6 4. Nf3 g6 5. Be2 Bg7 6. O-O O-O 7. dxe7 Qd7 8. e8=N'); assert.equal(new C.Position(g.pos.fen()).key(), g.pos.key()); });
t('mate', () => assert.deepEqual(last('1. f3 e5 2. g4 Qh4#').over(), { result: '0-1', why: 'checkmate' }));
t('stalemate', () => assert.equal(new C.Game('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1').over().why, 'stalemate'));
t('threefold, needs three', () => { assert.equal(last('1. Nf3 Nf6 2. Ng1 Ng8 3. Nf3 Nf6 4. Ng1').over(), null); assert.match(last('1. Nf3 Nf6 2. Ng1 Ng8 3. Nf3 Nf6 4. Ng1 Ng8').over().why, /three/); });
t('50 moves', () => { const g = new C.Game('7k/8/8/8/8/8/R7/K7 w - - 99 80'); assert.equal(g.over(), null); g.play(g.find('Ra3')); assert.match(g.over().why, /50/); });
t('dead material', () => { for (const [f, w] of [['8/8/4k3/8/8/3BK3/8/8 w - - 0 1', true], ['8/8/4k3/8/8/2NNK3/8/8 w - - 0 1', false], ['8/8/2b1k3/8/8/4K3/8/5B2 w - - 0 1', true], ['8/8/3bk3/8/8/4K3/8/5B2 w - - 0 1', false]]) assert.equal(new C.Position(f).dead(), w, f); });
t('names moves clearly', () => { const g = new C.Game('4k3/8/8/8/8/8/4K3/R6R w - - 0 1'); assert(g.find('Rad1') && g.find('Rhd1')); const q = new C.Game('8/k7/8/8/4Q2Q/8/8/K6Q w - - 0 1'); assert(q.pos.legal().map(m => q.pos.san(m)).includes('Qh4e1')); });
t('PGN round trip with comments', () => { const g = last('[White "A"]\n\n1. e4 {hi} e5 (1... c5 2. Nf3 (2. c3)) 2. Nf3 $1 Nc6 3. Bb5 a6 1/2-1/2'); assert.equal(g.moves.length, 6); assert.equal(last(g.pgn({ White: 'x"y' })).pos.fen(), g.pos.fen()); });
t('PGN from a Black-to-move start', () => { const g = new C.Game('4k3/8/8/8/8/8/4P3/4K3 b - - 0 5'); g.play(g.find('Kd7')); g.play(g.find('e4')); assert.match(g.pgn({}), /5\.\.\. Kd7 6\. e4/); assert.equal(last(g.pgn({})).pos.fen(), g.pos.fen()); });
t('refuses bad input', () => { assert.throws(() => last('1. e4 e4'), /not legal/); for (const f of ['x', '8/8/8/8/8/8/8/8 w - - 0 1', '4k3/8/8/8/8/8/8/4K2 w - - 0 1', '4k3/4Q3/8/8/8/8/8/4K3 w - - 0 1', 'P3k3/8/8/8/8/8/8/4K3 w - - 0 1']) assert.throws(() => new C.Position(f), Error, f); });
t('finds mate in two', () => { const r = C.think('r2qkb1r/pp2nppp/3p4/2pNN1B1/2BnP3/3P4/PPP2PPP/R2bK2R w KQkq - 1 1', [], { ms: 1500 }); assert.equal(C.uci(r.move), 'd5f6'); assert(r.score > C.MATE - 100); });
t('score is from White side', () => assert(C.think('3qk3/8/8/8/8/8/8/4K3 b - - 0 1', [], { ms: 100 }).score < -500));
const match = (a, b, games, cap) => { let s = 0; for (let i = 0; i < games; i++) { const g = new C.Game(); let o; while (!(o = g.over()) && g.moves.length < cap) g.play(C.think(g.start, g.moves, (g.pos.side > 0) === (i % 2 === 0) ? a : b).move); const w = o ? { '1-0': 1, '0-1': 0 }[o.result] ?? .5 : C.evaluate(g.pos) * g.pos.side > 300 ? 1 : C.evaluate(g.pos) * g.pos.side < -300 ? 0 : .5; s += i % 2 ? 1 - w : w; } return s; };
const L = require('./levels.js');
for (let i = 1; i < 4; i++) t(L[i].name + ' beats ' + L[i - 1].name, () => { const cap = l => ({ ...l.opts, ms: Math.min(l.opts.ms, 60) }); const s = match(cap(L[i]), cap(L[i - 1]), 6, 100); console.log('  score', s, 'of 6'); assert(s > 3); });
console.log(n + ' tests passed');
