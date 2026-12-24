/* Equity: Monte Carlo simulation, preflop hand ranking, ranges and action-based range weighting. */
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const PK = G.PK;
  const C = PK.Cards;
  const { evaluate, rankOf, suitOf, straightHigh } = C;

  // ---------- preflop ranking ----------
  const CLASSES = C.allClasses();               // grid order, 169
  const CLASS_IDX = {}; CLASSES.forEach((c, i) => CLASS_IDX[c] = i);
  const COMBOS = CLASSES.map(c => C.classCombos(c));
  let ORDER = null;      // class indices from strongest to weakest
  let PCT = null;        // PCT[idx] = fraction of all combos at least as strong (0..1) — "top X%"

  function preflopEq(cls, nOpp) {
    const d = PK.PREFLOP;
    if (!d) return null;
    const i = CLASS_IDX[cls];
    return d.eq[i][Math.max(1, Math.min(8, nOpp)) - 1];
  }

  function initRanking() {
    if (ORDER) return;
    // Rank by a blend of equity vs 1 and vs 3 random hands, plus playability bonuses (pairs, suited, connected)
    // tuned so the percentiles track common opening charts.
    const R = PK.RANKS;
    const score = CLASSES.map((cls, i) => {
      const e1 = preflopEq(cls, 1), e3 = preflopEq(cls, 3);
      if (e1 == null) return 0;
      let s = e1 * 0.3 + e3;
      const hi = R.indexOf(cls[0]), lo = R.indexOf(cls[1]);
      if (cls.length === 2) s += 0.04 + (hi <= 5 ? 0.07 : 0);
      else {
        const gap = hi - lo - 1;
        if (cls[2] === 's') s += 0.035;
        if (lo >= 2) s += gap === 0 ? 0.04 : gap === 1 ? 0.025 : gap === 2 ? 0.012 : 0;
        if (cls[2] === 'o' && gap >= 3 && lo < 8) s -= 0.03;
        if (cls[2] === 'o' && hi === 12 && lo >= 9) s += (lo - 8) * 0.02;   // A-J, A-Q, A-K offsuit play better than raw equity suggests
      }
      return s;
    });
    // Pairs must stay in rank order (a bigger pair always beats a smaller one).
    let prev = Infinity;
    for (let r = 12; r >= 0; r--) { const i = CLASS_IDX[R[r] + R[r]]; if (score[i] > prev - 1e-4) score[i] = prev - 1e-4; prev = score[i]; }
    ORDER = CLASSES.map((_, i) => i).sort((a, b) => score[b] - score[a]);
    PCT = new Float64Array(169);
    let cum = 0;
    for (const i of ORDER) { cum += COMBOS[i].length; PCT[i] = cum / 1326; }
  }
  function percentile(cls) { initRanking(); return PCT[CLASS_IDX[cls]]; }
  function percentileOf(c1, c2) { return percentile(C.handClass(c1, c2)); }
  // classes whose percentile is in (lo, hi]
  function classesBetween(lo, hi) {
    initRanking();
    const out = [];
    for (let i = 0; i < 169; i++) {
      const p = PCT[i], prev = p - COMBOS[i].length / 1326;
      if (prev < hi && p > lo) out.push(i);
    }
    return out;
  }

  // A range is a list of combos with weights: [{a, b, w}], plus cumulative weights for sampling.
  function makeRange(entries) {
    const combos = [], cum = [];
    let t = 0;
    for (const e of entries) { if (e.w <= 0) continue; combos.push(e); t += e.w; cum.push(t); }
    return { combos, cum, total: t };
  }
  function rangeBetween(lo, hi, w = 1) {
    const entries = [];
    for (const i of classesBetween(lo, hi)) for (const [a, b] of COMBOS[i]) entries.push({ a, b, w });
    return makeRange(entries);
  }
  function rangeFromWeights(fn) { // fn(classIdx, pct) -> weight
    initRanking();
    const entries = [];
    for (let i = 0; i < 169; i++) { const w = fn(i, PCT[i], CLASSES[i]); if (w > 0) for (const [a, b] of COMBOS[i]) entries.push({ a, b, w }); }
    return makeRange(entries);
  }
  function rangeSize(r) { return r ? r.combos.length / 1326 : 1; }

  // ---------- quick strength bucket (used for range weighting by actions) ----------
  // 0 air, 1 weak pair, 2 draw, 3 medium pair, 4 strong, 5 monster
  const _buf = new Array(7);
  function bucket(a, b, board) {
    const n = board.length;
    _buf[0] = a; _buf[1] = b;
    for (let i = 0; i < n; i++) _buf[2 + i] = board[i];
    const s = evaluate(_buf, n + 2), cat = s >> 20;
    const bs = evaluate(board, n), bcat = bs >> 20;
    const ra = a >> 2, rb = b >> 2;
    if (cat >= 4) return (s === bs) ? 1 : 5;
    if (cat === 3) return bcat === 3 ? 0 : 5;
    let top = 0; for (let i = 0; i < n; i++) { const r = board[i] >> 2; if (r > top) top = r; }
    let made = 0;
    if (cat === 2) {
      if (bcat === 2) made = 0;
      else if (bcat === 1) { // one pair on board
        const p = (s >> 16) & 15, q = (s >> 12) & 15;
        const mine = (p === ra || p === rb) ? p : (q === ra || q === rb) ? q : -1;
        made = mine < 0 ? 0 : (ra === rb ? (ra > top ? 4 : 3) : mine === top ? 3 : 1);
      } else made = 4;
    } else if (cat === 1) {
      const p = (s >> 16) & 15;
      if (bcat === 1 && ra !== p && rb !== p) made = 0;
      else if (ra === rb) made = ra > top ? (ra >= 10 ? 4 : 3) : 1;
      else if (p === top) { const k = ra === p ? rb : ra; made = k >= 9 ? 4 : 3; }
      else made = 1;
    }
    if (made >= 3 || n >= 5) return made;
    // draws
    let suitCnt0 = 0, suitCnt1 = 0;
    const sa = a & 3, sb = b & 3;
    for (let i = 0; i < n; i++) { const su = board[i] & 3; if (su === sa) suitCnt0++; if (su === sb) suitCnt1++; }
    const fd = (sa === sb ? suitCnt0 + 2 : Math.max(suitCnt0 + 1, suitCnt1 + 1)) === 4;
    let m = (1 << ra) | (1 << rb), bm = 0;
    for (let i = 0; i < n; i++) { m |= 1 << (board[i] >> 2); bm |= 1 << (board[i] >> 2); }
    let sr = 0;
    for (let r = 0; r < 13 && sr < 2; r++) {
      if (m & (1 << r)) continue;
      const hi = straightHigh(m | (1 << r));
      if (hi >= 0 && straightHigh(bm | (1 << r)) < hi) sr++;
    }
    if (fd || sr >= 2) return 2;
    return made;
  }

  // Generic likelihood of an action given bucket. Index: [air, weak, draw, medium, strong, monster]
  const LIKE = {
    bet:   [0.28, 0.22, 0.55, 0.55, 0.85, 0.9],
    raise: [0.15, 0.04, 0.8, 0.2, 0.5, 1.0],   // measured: draws raise (semi-bluff) about as often as the very best hands
    call:  [0.25, 0.62, 0.85, 0.85, 0.85, 0.75],
    check: [1.0, 1.0, 0.75, 0.8, 0.5, 0.45],
  };
  // aggression in [-1,1] shifts bluff frequency
  // A continuation bet, measured from how the bots c-bet: nearly every strong hand bets, and so do most weak ones,
  // in proportion to how often this player c-bets (f). Weak hands c-bet less into several players.
  const CBET = [0.75, 0.95, 1.1, 1.15, 1.15, 1.2];
  function likelihood(action, b, aggr = 0, ctx) {
    if (action === 'cbet') { const f = (ctx && ctx.cbet) || 0.65; return Math.min(0.97, CBET[b] * f * (ctx && ctx.multi && b <= 1 ? 0.65 : 1)); }
    // a bet, given how often this player bets weak hands compared with their best ones (r, from reads.js bluffModel)
    if (action === 'bet' && ctx && ctx.r != null) {
      const r = Math.min(0.9, ctx.r);
      return 0.9 * [r, r * 1.15, Math.min(1, 0.45 + r), Math.min(1, 0.45 + 0.6 * r), Math.min(1, 0.7 + 0.5 * r), 1][b];
    }
    const t = LIKE[action];
    if (!t) return 1;
    let v = t[b];
    if (aggr && (action === 'bet' || action === 'raise') && b <= 2) v = Math.min(1, v * (1 + aggr * 0.9));
    if (aggr && action === 'call' && b <= 1) v = Math.min(1, v * (1 + Math.max(0, aggr) * 0.5));
    return v;
  }

  // ---------- Monte Carlo ----------
  // opps: [{range?: Range, history?: [{board:[...], action:'bet'|'raise'|'call'|'check'}], aggr?: number}]
  function simulate(hole, board, opps, opts = {}) {
    const iters = opts.iters || 2000, maxMs = opts.maxMs || 80;
    const known = new Uint8Array(52);
    for (const c of hole) known[c] = 1;
    for (const c of board) known[c] = 1;
    const avail = [], pos = new Int32Array(52).fill(-1);
    for (let c = 0; c < 52; c++) if (!known[c]) { pos[c] = avail.length; avail.push(c); }
    const N = avail.length;
    let m = N;
    const take = c => { const i = pos[c]; m--; const last = avail[m]; avail[i] = last; pos[last] = i; avail[m] = c; pos[c] = m; };
    const isAvail = c => pos[c] >= 0 && pos[c] < m;
    const takeRandom = () => { const c = avail[(Math.random() * m) | 0]; take(c); return c; };

    const nb = 5 - board.length;
    const hero = new Array(7), vil = new Array(7);
    for (let i = 0; i < 2; i++) hero[i] = hole[i];
    for (let i = 0; i < board.length; i++) { hero[2 + i] = board[i]; vil[2 + i] = board[i]; }
    let win = 0, tie = 0, eqSum = 0, done = 0;
    const t0 = Date.now();
    const oh = opps.map(() => [0, 0]);
    // optional: split the result by what the (single) opponent holds right now — better than you, worse but one card from a flush/straight, or worse
    const brk = !!opts.breakdown && opps.length === 1 && board.length >= 3;
    const groups = brk ? { ahead: { n: 0, eq: 0, cats: {} }, draw: { n: 0, eq: 0 }, behind: { n: 0, eq: 0 } } : null;
    const nowBuf = new Array(7);
    let heroNow = 0;
    if (brk) { for (let i = 0; i < board.length; i++) nowBuf[2 + i] = board[i]; heroNow = evaluate(hero, 2 + board.length); }

    const sampleOpp = (o) => {
      const r = o.range, hist = o.history && o.history.length ? o.history : null;
      for (let tries = 0; tries < 40; tries++) {
        let a, b;
        if (r && r.total > 0) {
          const x = Math.random() * r.total;
          let lo = 0, hi = r.cum.length - 1;
          while (lo < hi) { const mid = (lo + hi) >> 1; if (r.cum[mid] < x) lo = mid + 1; else hi = mid; }
          const e = r.combos[lo]; a = e.a; b = e.b;
          if (!isAvail(a) || !isAvail(b)) continue;
        } else {
          a = avail[(Math.random() * m) | 0];
          do { b = avail[(Math.random() * m) | 0]; } while (b === a);
        }
        if (hist && tries < 39) {
          let p = 1;
          for (const h of hist) { p *= likelihood(h.action, bucket(a, b, h.board), o.aggr || 0, h.action === 'cbet' ? { cbet: o.cbet, multi: h.multi } : h.action === 'bet' && o.bluff != null ? { r: o.bluff * o.streetF[Math.min(2, h.board.length - 3)] } : null); if (p < 0.02) break; }
          if (Math.random() > p) continue;
        }
        take(a); take(b);
        return [a, b];
      }
      const a = takeRandom(), b = takeRandom(); return [a, b];
    };

    while (done < iters) {
      if ((done & 63) === 0 && done > 200 && Date.now() - t0 > maxMs) break;
      m = N;
      for (let k = 0; k < opps.length; k++) { const h = sampleOpp(opps[k]); oh[k][0] = h[0]; oh[k][1] = h[1]; }
      for (let i = 0; i < nb; i++) { const c = takeRandom(); hero[2 + board.length + i] = c; vil[2 + board.length + i] = c; }
      let gk = null;
      if (brk) {
        nowBuf[0] = oh[0][0]; nowBuf[1] = oh[0][1];
        const vNow = evaluate(nowBuf, 2 + board.length);
        if (vNow > heroNow) { gk = 'ahead'; const c = vNow >> 20; groups.ahead.cats[c] = (groups.ahead.cats[c] || 0) + 1; }
        else gk = board.length < 5 && bucket(oh[0][0], oh[0][1], board) === 2 ? 'draw' : 'behind';
      }
      const hs = evaluate(hero, 7);
      let best = 0, ties = 0, beaten = false;
      for (let k = 0; k < opps.length; k++) {
        vil[0] = oh[k][0]; vil[1] = oh[k][1];
        const vs = evaluate(vil, 7);
        if (vs > hs) { beaten = true; break; }
        if (vs === hs) ties++;
      }
      let e = 0;
      if (!beaten) {
        if (ties === 0) { win++; e = 1; }
        else { tie++; e = 1 / (ties + 1); }
        eqSum += e;
      }
      if (gk) { groups[gk].n++; groups[gk].eq += e; }
      done++;
    }
    return { equity: done ? eqSum / done : 0, win: done ? win / done : 0, tie: done ? tie / done : 0, n: done, groups };
  }

  function vsRandom(hole, board, nOpp, opts) {
    if (board.length === 0 && PK.PREFLOP && !opts) return { equity: preflopEq(C.handClass(hole[0], hole[1]), nOpp), n: 10000 };
    const opps = []; for (let i = 0; i < nOpp; i++) opps.push({});
    return simulate(hole, board, opps, opts || { iters: 1500, maxMs: 50 });
  }

  // Head-to-head exact-ish (for drills): known hands
  function headsUp(h1, h2, board, iters = 4000) {
    const opps = [{ range: makeRange([{ a: h2[0], b: h2[1], w: 1 }]) }];
    return simulate(h1, board, opps, { iters, maxMs: 200 });
  }

  PK.Equity = { CLASSES, CLASS_IDX, COMBOS, preflopEq, percentile, percentileOf, classesBetween, makeRange, rangeBetween,
    rangeFromWeights, rangeSize, bucket, likelihood, simulate, vsRandom, headsUp, initRanking,
    order: () => { initRanking(); return ORDER; }, pctTable: () => { initRanking(); return PCT; } };
})();
