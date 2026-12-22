/* Bluegum Chess: rules, notation and computer player. Original code, no dependencies.
   Loaded three ways: as a page script (window.Chess), as a Web Worker, and by Node for tests.
   Board is 0x88: square = rank*16 + file. White pieces are 1..6 (P N B R Q K), black are negative. */
(function (root) {
'use strict';
const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6;
const LETTERS = '.PNBRQK';
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const DIAG = [15, 17, -15, -17], ORTH = [1, -1, 16, -16], ALL = DIAG.concat(ORTH);
const JUMP = [14, 18, 31, 33, -14, -18, -31, -33];
const EP = 1, CASTLE = 2, DOUBLE = 3;

// A move is one integer: from (7 bits), to (7), promotion piece (3), flag (2).
const mk = (f, t, p, x) => f | t << 7 | p << 14 | x << 17;
const from = m => m & 127, to = m => m >> 7 & 127, promo = m => m >> 14 & 7, flag = m => m >> 17 & 3;
const name = s => 'abcdefgh'[s & 7] + ((s >> 4) + 1);
const square = n => (n.charCodeAt(1) - 49) * 16 + n.charCodeAt(0) - 97;
const uci = m => name(from(m)) + name(to(m)) + (promo(m) ? LETTERS[promo(m)].toLowerCase() : '');

// Fixed-seed random numbers so position keys are the same on every run.
let seed = 20261222;
const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed | 0; };
const ZL = new Int32Array(13 * 128), ZH = new Int32Array(13 * 128), CL = [], CH = [], EL = [], EH = [];
for (let i = 0; i < ZL.length; i++) { ZL[i] = rnd(); ZH[i] = rnd(); }
for (let i = 0; i < 16; i++) { CL.push(rnd()); CH.push(rnd()); }
for (let i = 0; i < 128; i++) { EL.push(rnd()); EH.push(rnd()); }
const SL = rnd(), SH = rnd();

// Castling rights that survive a move touching each square.
const KEEP = new Uint8Array(128).fill(15);
KEEP[0] = 13; KEEP[7] = 14; KEEP[4] = 12; KEEP[112] = 7; KEEP[119] = 11; KEEP[116] = 3;

class Position {
  constructor(fen) { this.load(fen || START); }

  load(fen) {
    const bad = why => { throw new Error(why); };
    const f = String(fen).trim().split(/\s+/);
    if (f.length < 2) bad('A FEN needs a board and whose turn it is.');
    const rows = f[0].split('/');
    if (rows.length !== 8) bad('A FEN needs 8 ranks.');
    const b = new Int8Array(128), kings = [-1, -1];
    rows.forEach((row, i) => {
      let c = 0; const r = 7 - i;
      for (const ch of row) {
        if (/[1-8]/.test(ch)) { c += +ch; continue; }
        const t = LETTERS.indexOf(ch.toUpperCase());
        if (t < 1 || c > 7) bad('Rank ' + (r + 1) + ' is not valid.');
        const white = ch === ch.toUpperCase();
        if (t === P && (r === 0 || r === 7)) bad('Pawns cannot stand on the first or last rank.');
        if (t === K) { if (kings[white ? 0 : 1] >= 0) bad('Each side needs exactly one king.'); kings[white ? 0 : 1] = r * 16 + c; }
        b[r * 16 + c++] = white ? t : -t;
      }
      if (c !== 8) bad('Rank ' + (r + 1) + ' does not have 8 squares.');
    });
    if (kings[0] < 0 || kings[1] < 0) bad('Each side needs exactly one king.');
    if (!/^[wb]$/.test(f[1])) bad('Turn must be w or b.');
    this.b = b; this.kings = kings; this.side = f[1] === 'w' ? 1 : -1;
    let c = 0; const cs = f[2] || '-';
    if (cs.includes('K') && b[4] === K && b[7] === R) c |= 1;
    if (cs.includes('Q') && b[4] === K && b[0] === R) c |= 2;
    if (cs.includes('k') && b[116] === -K && b[119] === -R) c |= 4;
    if (cs.includes('q') && b[116] === -K && b[112] === -R) c |= 8;
    this.castle = c;
    this.ep = -1;
    if (/^[a-h][36]$/.test(f[3] || '')) {
      const e = square(f[3]);
      if (!b[e] && (e >> 4) === (this.side > 0 ? 5 : 2) && b[e - 16 * this.side] === -this.side) this.ep = e;
    }
    this.half = Math.max(0, parseInt(f[4], 10) || 0); this.full = Math.max(1, parseInt(f[5], 10) || 1);
    this.st = [];
    if (this.attacked(kings[this.side > 0 ? 1 : 0], this.side)) bad('The side that just moved is still in check.');
    let l = 0, h = 0;
    for (let s = 0; s < 128; s++) if (!(s & 136) && b[s]) { const z = (b[s] + 6) * 128 + s; l ^= ZL[z]; h ^= ZH[z]; }
    if (this.side < 0) { l ^= SL; h ^= SH; }
    l ^= CL[c]; h ^= CH[c];
    if (this.ep >= 0) { l ^= EL[this.ep]; h ^= EH[this.ep]; }
    this.l = l; this.h = h;
    return this;
  }

  board() {
    let out = '';
    for (let r = 7; r >= 0; r--) {
      let gap = 0;
      for (let c = 0; c < 8; c++) {
        const p = this.b[r * 16 + c];
        if (!p) { gap++; continue; }
        if (gap) { out += gap; gap = 0; }
        out += p > 0 ? LETTERS[p] : LETTERS[-p].toLowerCase();
      }
      if (gap) out += gap;
      if (r) out += '/';
    }
    return out;
  }
  rights() { return (['K', 'Q', 'k', 'q'].filter((_, i) => this.castle >> i & 1).join('')) || '-'; }
  fen() { return [this.board(), this.side > 0 ? 'w' : 'b', this.rights(), this.ep < 0 ? '-' : name(this.ep), this.half, this.full].join(' '); }
  // Same position for the repetition rule: en passant counts only if it can really be played.
  repKey() {
    const e = this.ep >= 0 && this.legal().some(m => flag(m) === EP);
    return this.board() + this.side + this.rights() + (e ? name(this.ep) : '-');
  }
  key() { return (this.h & 0x1fffff) * 4294967296 + (this.l >>> 0); }

  attacked(s, by) {
    const b = this.b;
    let t = s - 16 * by;
    if (!(t - 1 & 136) && b[t - 1] === by * P) return true;
    if (!(t + 1 & 136) && b[t + 1] === by * P) return true;
    for (const d of JUMP) { t = s + d; if (!(t & 136) && b[t] === by * N) return true; }
    for (let i = 0; i < 8; i++) {
      const d = ALL[i], slider = i < 4 ? B : R;
      t = s + d;
      if (!(t & 136) && b[t] === by * K) return true;
      while (!(t & 136)) {
        const p = b[t] * by;
        if (p) { if (p === slider || p === Q) return true; break; }
        t += d;
      }
    }
    return false;
  }
  check() { return this.attacked(this.kings[this.side > 0 ? 0 : 1], -this.side); }

  // Moves that obey piece movement; may leave the king in check.
  pseudo(captures) {
    const b = this.b, us = this.side, out = [];
    for (let s = 0; s < 120; s++) {
      if (s & 136) { s += 7; continue; }
      const p = b[s] * us;
      if (p <= 0) continue;
      if (p === P) {
        const up = 16 * us, last = us > 0 ? 7 : 0, t = s + up;
        const push = (t2, x) => {
          if (t2 >> 4 === last) { out.push(mk(s, t2, Q, 0)); if (!captures) out.push(mk(s, t2, N, 0), mk(s, t2, R, 0), mk(s, t2, B, 0)); }
          else out.push(mk(s, t2, 0, x));
        };
        if (!(t & 136) && !b[t] && (!captures || t >> 4 === last)) {
          push(t, 0);
          if (!captures && s >> 4 === (us > 0 ? 1 : 6) && !b[t + up]) out.push(mk(s, t + up, 0, DOUBLE));
        }
        for (let d = -1; d < 2; d += 2) {
          const c = t + d;
          if (c & 136) continue;
          if (b[c] * us < 0) push(c, 0); else if (c === this.ep) out.push(mk(s, c, 0, EP));
        }
        continue;
      }
      const dirs = p === N ? JUMP : p === B ? DIAG : p === R ? ORTH : ALL, slide = p > N && p < K;
      for (const d of dirs) {
        let t = s + d;
        while (!(t & 136)) {
          const v = b[t] * us;
          if (v > 0) break;
          if (v < 0 || !captures) out.push(mk(s, t, 0, 0));
          if (v || !slide) break;
          t += d;
        }
      }
      if (p === K && !captures) {
        const a = us > 0 ? 0 : 112, c = us > 0 ? this.castle : this.castle >> 2;
        if (s === a + 4 && c & 3 && !this.attacked(s, -us)) {
          if (c & 1 && !b[a + 5] && !b[a + 6] && !this.attacked(a + 5, -us)) out.push(mk(s, a + 6, 0, CASTLE));
          if (c & 2 && !b[a + 3] && !b[a + 2] && !b[a + 1] && !this.attacked(a + 3, -us)) out.push(mk(s, a + 2, 0, CASTLE));
        }
      }
    }
    return out;
  }

  put(s, p) { this.b[s] = p; const z = (p + 6) * 128 + s; this.l ^= ZL[z]; this.h ^= ZH[z]; }
  lift(s) { const p = this.b[s], z = (p + 6) * 128 + s; this.b[s] = 0; this.l ^= ZL[z]; this.h ^= ZH[z]; return p; }

  // Plays the move. Returns false, with nothing changed, if it leaves the king in check.
  make(m) {
    const f = from(m), t = to(m), x = flag(m), us = this.side;
    const u = { m, cap: 0, castle: this.castle, ep: this.ep, half: this.half, l: this.l, h: this.h };
    if (this.ep >= 0) { this.l ^= EL[this.ep]; this.h ^= EH[this.ep]; }
    const p = this.lift(f);
    if (x === EP) u.cap = this.lift(t - 16 * us); else if (this.b[t]) u.cap = this.lift(t);
    this.put(t, promo(m) ? promo(m) * us : p);
    if (x === CASTLE) { const k = t > f; this.put(k ? t - 1 : t + 1, this.lift(k ? t + 1 : t - 2)); }
    if (p === K * us) this.kings[us > 0 ? 0 : 1] = t;
    this.ep = x === DOUBLE ? f + 16 * us : -1;
    if (this.ep >= 0) { this.l ^= EL[this.ep]; this.h ^= EH[this.ep]; }
    this.l ^= CL[this.castle]; this.h ^= CH[this.castle];
    this.castle &= KEEP[f] & KEEP[t];
    this.l ^= CL[this.castle]; this.h ^= CH[this.castle];
    this.half = u.cap || p === P * us ? 0 : this.half + 1;
    if (us < 0) this.full++;
    this.side = -us; this.l ^= SL; this.h ^= SH;
    this.st.push(u);
    if (this.attacked(this.kings[us > 0 ? 0 : 1], -us)) { this.undo(); return false; }
    return true;
  }
  undo() {
    const u = this.st.pop(), m = u.m, f = from(m), t = to(m), x = flag(m), us = -this.side, b = this.b;
    this.side = us; if (us < 0) this.full--;
    b[f] = promo(m) ? P * us : b[t]; b[t] = 0;
    if (x === EP) b[t - 16 * us] = u.cap; else b[t] = u.cap;
    if (x === CASTLE) { const k = t > f, a = k ? t - 1 : t + 1; b[k ? t + 1 : t - 2] = b[a]; b[a] = 0; }
    if (b[f] === K * us) this.kings[us > 0 ? 0 : 1] = f;
    this.castle = u.castle; this.ep = u.ep; this.half = u.half; this.l = u.l; this.h = u.h;
  }
  pass() {
    const u = { ep: this.ep, half: this.half, l: this.l, h: this.h, m: 0, pass: 1 };
    if (this.ep >= 0) { this.l ^= EL[this.ep]; this.h ^= EH[this.ep]; }
    this.ep = -1; this.half++; this.side = -this.side; this.l ^= SL; this.h ^= SH; this.st.push(u);
  }
  unpass() { const u = this.st.pop(); this.ep = u.ep; this.half = u.half; this.l = u.l; this.h = u.h; this.side = -this.side; }

  legal() { return this.pseudo(false).filter(m => this.make(m) && (this.undo(), true)); }

  san(m) {
    const p = Math.abs(this.b[from(m)]), t = to(m), cap = this.b[t] || flag(m) === EP;
    let s;
    if (flag(m) === CASTLE) s = t > from(m) ? 'O-O' : 'O-O-O';
    else if (p === P) s = (cap ? 'abcdefgh'[from(m) & 7] + 'x' : '') + name(t) + (promo(m) ? '=' + LETTERS[promo(m)] : '');
    else {
      const twins = this.legal().filter(o => o !== m && to(o) === t && Math.abs(this.b[from(o)]) === p);
      let d = '';
      if (twins.length) {
        const n = name(from(m));
        d = !twins.some(o => (from(o) & 7) === (from(m) & 7)) ? n[0] : !twins.some(o => from(o) >> 4 === from(m) >> 4) ? n[1] : n;
      }
      s = LETTERS[p] + d + (cap ? 'x' : '') + name(t);
    }
    this.make(m);
    if (this.check()) s += this.legal().length ? '+' : '#';
    this.undo();
    return s;
  }

  // True when this side could never give mate, by the usual quick test.
  bare(side) {
    let minors = 0;
    for (let s = 0; s < 120; s++) {
      if (s & 136) continue;
      const p = this.b[s] * side;
      if (p === P || p === R || p === Q) return false;
      if (p === N || p === B) minors++;
    }
    return minors < 2;
  }
  dead() {
    const minors = [];
    for (let s = 0; s < 120; s++) {
      if (s & 136) continue;
      const p = Math.abs(this.b[s]);
      if (p === P || p === R || p === Q) return false;
      if (p === N) minors.push('n'); else if (p === B) minors.push((s >> 4) + (s & 7) & 1);
    }
    return minors.length < 2 || (!minors.includes('n') && minors.every(c => c === minors[0]));
  }
}

function perft(pos, d) {
  if (!d) return 1;
  let n = 0;
  for (const m of pos.pseudo(false)) if (pos.make(m)) { n += perft(pos, d - 1); pos.undo(); }
  return n;
}

/* A whole game: start position, moves and result. */
class Game {
  constructor(fen) { this.start = fen || START; this.pos = new Position(this.start); this.start = this.pos.fen(); this.moves = []; this.sans = []; this.fens = [this.start]; this.keys = [this.pos.repKey()]; }
  play(m) {
    const s = this.pos.san(m);
    this.pos.make(m); this.moves.push(m); this.sans.push(s); this.fens.push(this.pos.fen()); this.keys.push(this.pos.repKey());
    return s;
  }
  undo() { this.pos.undo(); this.moves.pop(); this.sans.pop(); this.fens.pop(); this.keys.pop(); }
  find(text) {
    const w = String(text).replace(/[+#!?]/g, '').replace(/0/g, 'O').replace('=', '');
    const plain = String(text).toLowerCase().replace(/[^a-h1-8nbrq]/g, '');
    return this.pos.legal().find(m => this.pos.san(m).replace(/[+#=]/g, '') === w) || this.pos.legal().find(m => uci(m) === plain) || 0;
  }
  // Automatic endings: mate, stalemate, dead material, threefold, 50 moves.
  over() {
    const p = this.pos;
    if (!p.legal().length) return p.check() ? { result: p.side > 0 ? '0-1' : '1-0', why: 'checkmate' } : { result: '1/2-1/2', why: 'stalemate' };
    if (p.dead()) return { result: '1/2-1/2', why: 'not enough pieces to mate' };
    if (this.keys.filter(k => k === this.keys[this.keys.length - 1]).length > 2) return { result: '1/2-1/2', why: 'the same position three times' };
    if (p.half >= 100) return { result: '1/2-1/2', why: '50 moves without a capture or pawn move' };
    return null;
  }
  pgn(tags) {
    const t = Object.assign({}, tags);
    if (this.start !== START) { t.SetUp = '1'; t.FEN = this.start; }
    const f = this.start.split(' '); let n = +f[5], white = f[1] === 'w', body = '';
    this.sans.forEach((s, i) => { body += (white ? n + '. ' : i ? '' : n + '... ') + s + ' '; if (!white) n++; white = !white; });
    return Object.keys(t).map(k => '[' + k + ' "' + String(t[k]).replace(/["\\]/g, '\\$&') + '"]').join('\n') + '\n\n' + (body + (t.Result || '*')).replace(/(.{1,78})(\s|$)/g, '$1\n').trim() + '\n';
  }
  static read(text) {
    const tags = {};
    let s = String(text).replace(/^\s*\[(\w+)\s+"((?:[^"\\]|\\.)*)"\]\s*$/gm, (_, k, v) => { tags[k] = v.replace(/\\(.)/g, '$1'); return ''; });
    s = s.replace(/\{[^}]*\}/g, ' ').replace(/;[^\n]*/g, ' ');
    for (let p; p !== s;) { p = s; s = s.replace(/\([^()]*\)/g, ' '); }
    const g = new Game(tags.FEN);
    let result = '*';
    for (const w of s.replace(/\$\d+/g, ' ').replace(/\d+\.+/g, ' ').split(/\s+/)) {
      if (!w) continue;
      if (/^(1-0|0-1|1\/2-1\/2|\*)$/.test(w)) { result = w; break; }
      const m = g.find(w);
      if (!m) throw new Error('Move ' + (Math.floor(g.moves.length / 2) + 1) + ', "' + w.slice(0, 12) + '", is not legal here.');
      g.play(m);
    }
    return { game: g, tags, result };
  }
}

/* ---------- Computer player ---------- */
const VALUE = [0, 100, 320, 335, 500, 960, 0], PHASE = [0, 0, 1, 1, 2, 4, 0];
const MATE = 30000, INF = 32000;

// Score in centipawns for the side to move. Blends a middlegame and an endgame view.
function evaluate(pos) {
  const b = pos.b;
  let mg = 0, eg = 0, phase = 0;
  const files = [new Int8Array(10), new Int8Array(10)], pawns = [], bishops = [0, 0];
  for (let s = 0; s < 120; s++) {
    if (s & 136) { s += 7; continue; }
    const v = b[s]; if (!v) continue;
    const c = v > 0 ? 1 : -1, p = v * c, i = c > 0 ? 0 : 1, f = s & 7, r = c > 0 ? s >> 4 : 7 - (s >> 4);
    const mid = 3.5 - Math.max(Math.abs(f - 3.5), Math.abs(r - 3.5));   // 0 on the rim, 3 in the centre
    let m = VALUE[p], e = VALUE[p];
    phase += PHASE[p];
    if (p === P) {
      files[i][f + 1]++; pawns.push(s, c, r, f);
      m += (f > 1 && f < 6 ? [0, 0, 4, 16, 26, 34, 50][r] : r * 3); if (r === 1 && (f === 3 || f === 4)) m -= 12;
      e += r * r * 2;
    } else if (p === N) { m += mid * 14 - 26 - (r === 0 ? 8 : 0); e += mid * 10 - 18; }
    else if (p === K) {
      m += r === 0 ? [22, 30, 8, -8, -4, 2, 32, 22][f] : -28 * r;
      e += mid * 16 - 20;
      for (let d = -1; d < 2; d++) { const t = s + 16 * c + d; if (!(t & 136) && b[t] === c * P) m += 12; }
    } else {
      let n = 0;
      for (const d of p === B ? DIAG : p === R ? ORTH : ALL) for (let t = s + d; !(t & 136); t += d) { if (b[t] * c > 0) break; n++; if (b[t]) break; }
      if (p === B) { bishops[i]++; m += n * 5 - 24 - (r === 0 ? 8 : 0); e += n * 5 - 22; }
      else if (p === R) { m += n * 2 - 8 + (r === 6 ? 18 : 0); e += n * 4 - 20 + (r === 6 ? 16 : 0); }
      else { m += n - 8 - (r > 1 ? 4 : 0); e += n * 3 - 24; }
    }
    mg += c * m; eg += c * e;
  }
  for (let k = 0; k < pawns.length; k += 4) {
    const s = pawns[k], c = pawns[k + 1], r = pawns[k + 2], f = pawns[k + 3] + 1, own = files[c > 0 ? 0 : 1];
    if (own[f] > 1) { mg -= c * 7; eg -= c * 12; }
    if (!own[f - 1] && !own[f + 1]) { mg -= c * 12; eg -= c * 12; }
    let passed = true;
    for (let t = s + 16 * c; passed && !(t & 136); t += 16 * c) for (let d = -1; d < 2; d++) if (!(t + d & 136) && b[t + d] === -c * P) passed = false;
    if (passed) { mg += c * r * r * 2; eg += c * r * r * 5; }
  }
  for (let i = 0; i < 2; i++) if (bishops[i] > 1) { mg += i ? -28 : 28; eg += i ? -42 : 42; }
  phase = Math.min(24, phase);
  return Math.round((mg * phase + eg * (24 - phase)) / 24) * pos.side + 8;
}

const TT = new Map(), TTMAX = 400000;
let nodes, stop, deadline, killers, hist, seen;

function order(pos, list, best, ply) {
  const b = pos.b, k = killers[ply] || [];
  const s = list.map(m => {
    if (m === best) return 1e9;
    const v = flag(m) === EP ? P : Math.abs(b[to(m)]);
    if (v || promo(m)) return 1e7 + VALUE[v] * 10 + VALUE[promo(m)] * 10 - Math.abs(b[from(m)]);
    return m === k[0] ? 1e6 : m === k[1] ? 9e5 : hist[(pos.side > 0 ? 0 : 16384) + (m & 16383)];
  });
  return list.map((m, i) => i).sort((x, y) => s[y] - s[x]).map(i => list[i]);
}
function tick() { if ((++nodes & 1023) === 0 && Date.now() > deadline) stop = true; return stop; }

function quiet(pos, a, z, ply) {
  if (tick()) return 0;
  const check = pos.check();
  if (!check) { const e = evaluate(pos); if (e >= z || ply > 60) return e; if (e > a) a = e; }
  let any = false;
  for (const m of order(pos, pos.pseudo(!check), 0, ply)) {
    if (!pos.make(m)) continue;
    any = true;
    const v = -quiet(pos, -z, -a, ply + 1);
    pos.undo();
    if (stop) return 0;
    if (v >= z) return v;
    if (v > a) a = v;
  }
  return check && !any ? ply - MATE : a;
}

function search(pos, d, a, z, ply, canPass) {
  if (tick()) return 0;
  const key = pos.key();
  if (pos.half >= 100 || pos.dead()) return 0;
  if (seen.get(key)) return 0;
  const check = pos.check();
  if (check) d++;
  if (d <= 0 || ply > 60) return quiet(pos, a, z, ply);
  const hit = TT.get(key), pv = z - a > 1;
  if (hit && hit.d >= d && !pv) {
    const v = hit.v > MATE - 200 ? hit.v - ply : hit.v < 200 - MATE ? hit.v + ply : hit.v;
    if (hit.k === 0 || (hit.k > 0 ? v >= z : v <= a)) return v;
  }
  // If doing nothing is already good enough, a real move will be too. Skipped in pawn endings.
  if (canPass && !check && !pv && d > 2 && !pos.bare(pos.side) && evaluate(pos) >= z) {
    let big = false;
    for (let s = 0; s < 120 && !big; s++) if (!(s & 136)) { const p = pos.b[s] * pos.side; big = p > P && p < K; }
    if (big) { pos.pass(); const v = -search(pos, d - 3, -z, 1 - z, ply + 1, false); pos.unpass(); if (stop) return 0; if (v >= z) return z; }
  }
  seen.set(key, 1);
  let best = -INF, bm = 0, n = 0; const a0 = a;
  for (const m of order(pos, pos.pseudo(false), hit ? hit.m : 0, ply)) {
    const calm = !pos.b[to(m)] && !promo(m) && flag(m) !== EP;
    if (!pos.make(m)) continue;
    n++;
    let v;
    if (n === 1) v = -search(pos, d - 1, -z, -a, ply + 1, true);
    else {
      const cut = d > 2 && n > 4 && calm && !check ? (n > 14 ? 2 : 1) : 0;
      v = -search(pos, d - 1 - cut, -a - 1, -a, ply + 1, true);
      if (v > a && (cut || v < z)) v = -search(pos, d - 1, -z, -a, ply + 1, true);
    }
    pos.undo();
    if (stop) break;
    if (v > best) { best = v; bm = m; }
    if (v > a) a = v;
    if (a >= z) {
      if (calm) { const k = killers[ply] || (killers[ply] = []); if (k[0] !== m) { k[1] = k[0]; k[0] = m; } hist[(pos.side > 0 ? 0 : 16384) + (m & 16383)] += d * d; }
      break;
    }
  }
  seen.delete(key);
  if (stop) return 0;
  if (!n) return check ? ply - MATE : 0;
  if (TT.size > TTMAX) TT.clear();
  TT.set(key, { d, m: bm, v: best > MATE - 200 ? best + ply : best < 200 - MATE ? best - ply : best, k: best >= z ? 1 : best <= a0 ? -1 : 0 });
  return best;
}

/* Finds a move. opts: ms, depth, slip (0..1: how wildly it misjudges, for the easier players).
   Returns { move, score } with score in centipawns for White. */
function think(start, moves, opts) {
  const o = Object.assign({ ms: 400, depth: 30, slip: 0 }, opts), pos = new Position(start), past = [];
  for (const m of moves) { past.push(pos.key()); pos.make(m); }
  nodes = 0; stop = false; deadline = Date.now() + o.ms; killers = []; hist = new Float64Array(32768); seen = new Map();
  for (const k of past.slice(-pos.half || past.length)) seen.set(k, 1);
  let list = pos.legal();
  if (!list.length) return { move: 0, score: pos.check() ? -MATE * pos.side : 0, depth: 0 };
  let scores = list.map(() => 0), best = list[0], score = 0, depth = 0;
  const wild = o.slip > 0;
  for (let d = 1; d <= o.depth; d++) {
    let a = -INF, bm = 0; const now = [];
    const sorted = wild ? list : order(pos, list, best, 0);
    for (const m of sorted) {
      pos.make(m);
      let v;
      if (wild || a === -INF) v = -search(pos, d - 1, -INF, INF, 1, true);
      else { v = -search(pos, d - 1, -a - 1, -a, 1, true); if (v > a && !stop) v = -search(pos, d - 1, -INF, -a, 1, true); }
      pos.undo();
      if (stop) break;
      now.push(v);
      if (v > a) { a = v; bm = m; }
    }
    if (bm && (!stop || !wild)) { best = bm; score = a; }
    if (stop) break;
    depth = d; if (wild) scores = now;
    if (Math.abs(a) > MATE - 100) break;
  }
  if (wild) {
    // An easier player adds an error to each move's score, then picks what looks best to it.
    let top = -INF;
    list.forEach((m, i) => { const v = Math.max(-1500, Math.min(1500, scores[i])) + (Math.random() + Math.random() - 1) * 900 * o.slip; if (v > top) { top = v; best = m; score = scores[i]; } });
  }
  return { move: best, score: score * pos.side, depth };
}

const api = { START, MATE, Position, Game, perft, think, evaluate, uci, name, square, from, to, promo, flag, LETTERS };
if (typeof module === 'object' && module.exports) module.exports = api;
else if (typeof WorkerGlobalScope !== 'undefined' && root instanceof WorkerGlobalScope)
  root.onmessage = e => { const q = e.data; root.postMessage(Object.assign({ id: q.id }, think(q.start, q.moves, q.opts))); };
else root.Chess = api;
})(typeof self !== 'undefined' ? self : globalThis);
