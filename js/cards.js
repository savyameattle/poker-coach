/* Cards, hand evaluation, hand description, draws and outs.
   Card = integer 0..51: rank = c >> 2 (0 = deuce .. 12 = ace), suit = c & 3 (0 clubs, 1 diamonds, 2 hearts, 3 spades). */
(function () {
  const PK = (typeof window !== 'undefined' ? window : globalThis).PK =
    (typeof window !== 'undefined' ? window : globalThis).PK || {};

  const RANKS = '23456789TJQKA';
  const SUITS = 'cdhs';
  const SUIT_SYM = ['♣', '♦', '♥', '♠'];
  const SUIT_NAME = ['clubs', 'diamonds', 'hearts', 'spades'];
  const RANK_NAME = ['Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Jack', 'Queen', 'King', 'Ace'];
  const RANK_PL = ['Twos', 'Threes', 'Fours', 'Fives', 'Sixes', 'Sevens', 'Eights', 'Nines', 'Tens', 'Jacks', 'Queens', 'Kings', 'Aces'];
  const CAT_NAME = ['High card', 'Pair', 'Two pair', 'Three of a kind', 'Straight', 'Flush', 'Full house', 'Four of a kind', 'Straight flush'];
  const CAT_TERM = ['high-card', 'pair', 'two-pair', 'trips', 'straight', 'flush', 'full-house', 'quads', 'straight-flush'];

  const rankOf = c => c >> 2;
  const suitOf = c => c & 3;
  const make = (r, s) => r * 4 + s;
  const parse = s => make(RANKS.indexOf(s[0].toUpperCase()), SUITS.indexOf(s[1].toLowerCase()));
  const str = c => RANKS[c >> 2] + SUITS[c & 3];
  const pretty = c => (RANKS[c >> 2] === 'T' ? '10' : RANKS[c >> 2]) + SUIT_SYM[c & 3];
  const rankChar = r => RANKS[r];

  function fullDeck() { const d = []; for (let i = 0; i < 52; i++) d.push(i); return d; }
  function shuffle(a, rnd = Math.random) {
    for (let i = a.length - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; const t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  // ---------- evaluator ----------
  function straightHigh(m) {
    for (let hi = 12; hi >= 4; hi--) { const need = 0x1F << (hi - 4); if ((m & need) === need) return hi; }
    if ((m & 0x100F) === 0x100F) return 3; // wheel A-2-3-4-5, five-high
    return -1;
  }

  const _rc = new Int32Array(13), _sm = new Int32Array(4), _sc = new Int32Array(4);
  // Returns a comparable integer score. Works for 1..7 cards (straights/flushes need 5).
  function evaluate(cards, n) {
    if (n === undefined) n = cards.length;
    _rc.fill(0); _sm.fill(0); _sc.fill(0);
    let mask = 0;
    for (let i = 0; i < n; i++) {
      const c = cards[i], r = c >> 2, s = c & 3;
      _rc[r]++; _sm[s] |= 1 << r; _sc[s]++; mask |= 1 << r;
    }
    for (let s = 0; s < 4; s++) {
      if (_sc[s] >= 5) {
        const m = _sm[s];
        const sf = straightHigh(m);
        if (sf >= 0) return (8 << 20) | (sf << 16);
        let score = 5 << 20, k = 0, sh = 16;
        for (let r = 12; r >= 0 && k < 5; r--) if (m & (1 << r)) { score |= r << sh; sh -= 4; k++; }
        return score; // quads / full house cannot coexist with a flush in <= 7 cards
      }
    }
    let q = -1, t1 = -1, t2 = -1, p1 = -1, p2 = -1;
    for (let r = 12; r >= 0; r--) {
      const k = _rc[r];
      if (k === 4) q = r;
      else if (k === 3) { if (t1 < 0) t1 = r; else if (t2 < 0) t2 = r; }
      else if (k === 2) { if (p1 < 0) p1 = r; else if (p2 < 0) p2 = r; }
    }
    if (q >= 0) {
      let k1 = 0; for (let r = 12; r >= 0; r--) if (r !== q && _rc[r]) { k1 = r; break; }
      return (7 << 20) | (q << 16) | (k1 << 12);
    }
    if (t1 >= 0 && (t2 >= 0 || p1 >= 0)) return (6 << 20) | (t1 << 16) | (Math.max(t2, p1) << 12);
    const st = straightHigh(mask);
    if (st >= 0) return (4 << 20) | (st << 16);
    if (t1 >= 0) {
      let score = (3 << 20) | (t1 << 16), sh = 12, k = 0;
      for (let r = 12; r >= 0 && k < 2; r--) if (r !== t1 && _rc[r]) { score |= r << sh; sh -= 4; k++; }
      return score;
    }
    if (p1 >= 0 && p2 >= 0) {
      let score = (2 << 20) | (p1 << 16) | (p2 << 12);
      for (let r = 12; r >= 0; r--) if (r !== p1 && r !== p2 && _rc[r]) { score |= r << 8; break; }
      return score;
    }
    if (p1 >= 0) {
      let score = (1 << 20) | (p1 << 16), sh = 12, k = 0;
      for (let r = 12; r >= 0 && k < 3; r--) if (r !== p1 && _rc[r]) { score |= r << sh; sh -= 4; k++; }
      return score;
    }
    let score = 0, sh = 16, k = 0;
    for (let r = 12; r >= 0 && k < 5; r--) if (_rc[r]) { score |= r << sh; sh -= 4; k++; }
    return score;
  }

  const catOf = score => score >> 20;
  const nib = (score, i) => (score >> (16 - 4 * i)) & 15; // i-th rank nibble

  function describe(score) {
    const cat = catOf(score), a = nib(score, 0), b = nib(score, 1);
    switch (cat) {
      case 8: return a === 12 ? 'Royal flush' : `Straight flush, ${RANK_NAME[a]} high`;
      case 7: return `Four of a kind, ${RANK_PL[a]}`;
      case 6: return `Full house, ${RANK_PL[a]} full of ${RANK_PL[b]}`;
      case 5: return `Flush, ${RANK_NAME[a]} high`;
      case 4: return `Straight, ${RANK_NAME[a]} high`;
      case 3: return `Three of a kind, ${RANK_PL[a]}`;
      case 2: return `Two pair, ${RANK_PL[a]} and ${RANK_PL[b]}`;
      case 1: return `Pair of ${RANK_PL[a]}`;
      default: return `${RANK_NAME[a]} high`;
    }
  }
  function shortDescribe(score) {
    const cat = catOf(score), a = nib(score, 0), b = nib(score, 1);
    const R = r => RANKS[r] === 'T' ? '10' : RANKS[r];
    switch (cat) {
      case 8: return a === 12 ? 'Royal flush' : 'Straight flush';
      case 7: return `Quad ${RANK_PL[a]}`;
      case 6: return `${R(a)}s full of ${R(b)}s`;
      case 5: return `${RANK_NAME[a]}-high flush`;
      case 4: return `${RANK_NAME[a]}-high straight`;
      case 3: return `Three ${RANK_PL[a]}`;
      case 2: return `${R(a)}s and ${R(b)}s`;
      case 1: return `Pair of ${RANK_PL[a]}`;
      default: return `${RANK_NAME[a]} high`;
    }
  }

  // Best five cards out of up to 7 (for highlighting).
  function best5(cards) {
    if (cards.length <= 5) return cards.slice();
    let best = -1, bestSet = null;
    const n = cards.length, tmp = [0, 0, 0, 0, 0];
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (let c = b + 1; c < n; c++)
      for (let d = c + 1; d < n; d++) for (let e = d + 1; e < n; e++) {
        tmp[0] = cards[a]; tmp[1] = cards[b]; tmp[2] = cards[c]; tmp[3] = cards[d]; tmp[4] = cards[e];
        const s = evaluate(tmp, 5);
        if (s > best) { best = s; bestSet = tmp.slice(); }
      }
    return bestSet;
  }

  // ---------- hand classes (169) ----------
  function handClass(c1, c2) {
    let r1 = rankOf(c1), r2 = rankOf(c2);
    if (r2 > r1) { const t = r1; r1 = r2; r2 = t; }
    if (r1 === r2) return RANKS[r1] + RANKS[r2];
    return RANKS[r1] + RANKS[r2] + (suitOf(c1) === suitOf(c2) ? 's' : 'o');
  }
  function classCombos(cls) { // all combos for a class like 'AKs', 'QQ', 'T9o'
    const r1 = RANKS.indexOf(cls[0]), r2 = RANKS.indexOf(cls[1]), out = [];
    if (r1 === r2) { for (let s1 = 0; s1 < 4; s1++) for (let s2 = s1 + 1; s2 < 4; s2++) out.push([make(r1, s1), make(r2, s2)]); }
    else if (cls[2] === 's') { for (let s = 0; s < 4; s++) out.push([make(r1, s), make(r2, s)]); }
    else { for (let s1 = 0; s1 < 4; s1++) for (let s2 = 0; s2 < 4; s2++) if (s1 !== s2) out.push([make(r1, s1), make(r2, s2)]); }
    return out;
  }
  function allClasses() { // grid order: row i, col j (0 = Ace). Above diagonal suited.
    const out = [];
    for (let i = 0; i < 13; i++) for (let j = 0; j < 13; j++) {
      const ri = 12 - i, rj = 12 - j;
      if (i === j) out.push(RANKS[ri] + RANKS[rj]);
      else if (i < j) out.push(RANKS[ri] + RANKS[rj] + 's');
      else out.push(RANKS[rj] + RANKS[ri] + 'o');
    }
    return out;
  }
  function className(cls) {
    const R = c => ({ A: 'Ace', K: 'King', Q: 'Queen', J: 'Jack', T: 'Ten' }[c] || RANK_NAME[RANKS.indexOf(c)]);
    if (cls.length === 2) return `Pocket ${RANK_PL[RANKS.indexOf(cls[0])]}`;
    return `${R(cls[0])}-${R(cls[1])} ${cls[2] === 's' ? 'suited' : 'offsuit'}`;
  }

  // ---------- draws & classification ----------
  function maskOf(cards) { let m = 0; for (const c of cards) m |= 1 << rankOf(c); return m; }

  function draws(hole, board) {
    const res = { flushDraw: false, nutFlushDraw: false, flushSuit: -1, oesd: false, gutshot: false, straightRanks: [],
      backdoorFlush: false, overcards: 0 };
    if (board.length < 3 || board.length > 4) return res;
    const all = hole.concat(board);
    const score = evaluate(all);
    const cat = catOf(score);
    // flush draws
    for (let s = 0; s < 4; s++) {
      const n = all.filter(c => suitOf(c) === s).length;
      const inHole = hole.filter(c => suitOf(c) === s).length;
      if (inHole === 0) continue;
      if (n === 4 && cat < 5) {
        res.flushDraw = true; res.flushSuit = s;
        // nut flush draw: hero holds the highest rank of that suit not on board
        const boardRanks = board.filter(c => suitOf(c) === s).map(rankOf);
        let top = 12; while (boardRanks.includes(top)) top--;
        res.nutFlushDraw = hole.some(c => suitOf(c) === s && rankOf(c) === top);
      }
      if (n === 3 && board.length === 3 && cat < 5 && !res.flushDraw && (inHole === 2 || inHole === 1)) res.backdoorFlush = inHole === 2 || res.backdoorFlush;
    }
    // straight draws (ranks that would complete a straight using a hole card)
    if (cat < 4) {
      const m = maskOf(all), bm = maskOf(board);
      for (let r = 0; r < 13; r++) {
        if (m & (1 << r)) continue;
        const hi = straightHigh(m | (1 << r));
        if (hi < 0) continue;
        const bhi = straightHigh(bm | (1 << r));
        if (bhi >= hi) continue; // the board alone makes it
        res.straightRanks.push(r);
      }
      if (res.straightRanks.length >= 2) res.oesd = true;
      else if (res.straightRanks.length === 1) res.gutshot = true;
    }
    if (cat === 0) {
      const top = Math.max(...board.map(rankOf));
      res.overcards = hole.filter(c => rankOf(c) > top).length;
    }
    return res;
  }

  // Detailed classification of hero's hand on a board.
  // made: 0 air, 1 weak pair, 2 decent pair (top pair weak kicker / middle overpair), 3 strong one pair or weak two pair,
  // 4 two pair/set/trips strong, 5 straight/flush, 6 full house or better
  function classify(hole, board) {
    const all = hole.concat(board);
    const score = evaluate(all);
    const cat = catOf(score);
    const out = { score, cat, name: describe(score), short: shortDescribe(score), detail: '', made: 0, terms: [CAT_TERM[cat]],
      draws: draws(hole, board), drawLevel: 0, boardPlays: false };
    if (board.length === 0) {
      const cls = handClass(hole[0], hole[1]);
      out.detail = className(cls); out.cls = cls;
      if (cls.length === 2) out.terms = ['pocket-pair'];
      else out.terms = [cls[2] === 's' ? 'suited' : 'offsuit'];
      return out;
    }
    const bRanks = board.map(rankOf).sort((a, b) => b - a);
    const uniq = [...new Set(bRanks)];
    const h = hole.map(rankOf).sort((a, b) => b - a);
    const bScore = evaluate(board);
    const bCat = catOf(bScore);
    if (board.length === 5 && bScore === score) { out.boardPlays = true; out.terms.push('playing-the-board'); }
    const top = uniq[0];

    if (cat === 0) {
      out.detail = h[0] < top ? `The ${RANK_NAME[top]} is on the board, so every player has it: your own best card is ${[6, 12].includes(h[0]) ? 'an' : 'a'} ${RANK_NAME[h[0]]}` : `${RANK_NAME[h[0]]} high`;
      out.made = 0;
    } else if (cat === 1) {
      const pr = nib(score, 0);
      const pocket = h[0] === h[1];
      if (bCat === 1 && !h.includes(pr)) {
        out.detail = `Both ${RANK_PL[pr]} are on the board, so every player shares that pair: your own best card is ${[6, 12].includes(h[0]) ? 'an' : 'a'} ${RANK_NAME[h[0]]}`;
        out.made = h[0] === 12 ? 1 : 0; out.terms.push('playing-the-board');
      } else if (pocket) {
        if (pr > top) { out.detail = `Overpair (${RANK_PL[pr]} above every board card)`; out.made = pr >= 10 ? 3 : 2; out.terms.push('overpair'); }
        else if (pr < uniq[uniq.length - 1]) { out.detail = `Underpair (${RANK_PL[pr]} below every board card)`; out.made = 1; out.terms.push('underpair'); }
        else { out.detail = `Pocket ${RANK_PL[pr]}: some board cards are higher`; out.made = 1; out.terms.push('pocket-pair'); }
      } else {
        const idx = uniq.indexOf(pr);
        const kicker = h[0] === pr ? h[1] : h[0];
        const kName = RANK_NAME[kicker];
        if (idx === 0) {
          const kq = kicker >= 11 ? 'strong' : kicker >= 8 ? 'decent' : 'weak';
          out.detail = `Top pair (${RANK_PL[pr]}) with a ${kq} kicker (your other card, the ${kName})`;
          out.made = kq === 'strong' ? 3 : 2; out.terms.push('top-pair', 'kicker');
        } else if (idx === uniq.length - 1 && uniq.length >= 3) {
          out.detail = `Bottom pair (${RANK_PL[pr]}: you pair the lowest board card)`; out.made = 1; out.terms.push('bottom-pair');
        } else { out.detail = `Middle pair (${RANK_PL[pr]}: a higher card is on the board)`; out.made = 1; out.terms.push('middle-pair'); }
      }
    } else if (cat === 2) {
      const a = nib(score, 0), b = nib(score, 1);
      const usesBoth = h[0] !== h[1] && h.includes(a) && h.includes(b);
      const boardPair = r => bRanks.filter(x => x === r).length >= 2;
      const pocketOverBoardPair = h[0] === h[1] && (a === h[0] || b === h[0]);
      if (usesBoth) { out.detail = `Two pair using both your cards (${RANK_PL[a]} and ${RANK_PL[b]})`; out.made = 4; }
      else if (boardPair(a) && boardPair(b)) { out.detail = `Both pairs are on the board, so everyone shares them: your highest other card decides`; out.made = h[0] >= 11 ? 1 : 0; out.terms.push('playing-the-board'); }
      else if (pocketOverBoardPair) { out.detail = `Your pocket pair plus a pair on the board`; out.made = h[0] > top ? 3 : 2; }
      else { out.detail = `Two pair, but one pair is on the board, so everyone shares it`; out.made = 2; }
    } else if (cat === 3) {
      const t = nib(score, 0);
      if (h[0] === h[1] && h[0] === t) { out.detail = `A set: your pocket ${RANK_PL[t]} plus one on the board`; out.made = 4; out.terms = ['set']; }
      else if (bCat === 3) { out.detail = `All three are on the board, so every player has them: the other two cards decide who wins`; out.made = 1; out.terms.push('playing-the-board'); }
      else { out.detail = `Trips: one of your cards plus a pair on the board`; out.made = 4; out.terms = ['trips']; }
    } else if (cat === 4 || cat === 5) {
      out.made = out.boardPlays ? 2 : 5;
      out.detail = out.boardPlays ? 'The five board cards make this hand on their own, so every player still in has it too: usually a tie' : (cat === 5 ? 'Five cards of one suit' : 'Five cards in a row');
      if (cat === 5) {
        const fs = [0, 1, 2, 3].find(s => all.filter(c => suitOf(c) === s).length >= 5);
        const myTop = Math.max(-1, ...hole.filter(c => suitOf(c) === fs).map(rankOf));
        const onBoard = board.filter(c => suitOf(c) === fs).map(rankOf);
        let nut = 12; while (onBoard.includes(nut)) nut--;
        if (myTop === nut) { out.detail = 'The nut flush: the best possible flush'; out.terms.push('nut-flush'); }
        else if (myTop >= 0) {
          const higher = 12 - myTop - onBoard.filter(r => r > myTop).length;
          out.detail = `A flush, but your highest ${SUIT_NAME[fs] ? SUIT_NAME[fs].replace(/s$/, '') : 'card of that suit'} is the ${(RANK_NAME[myTop] || RANKS[myTop]).toLowerCase()}: ${onBoard.length >= 4 ? `a player holding any of the ${higher} higher one${higher === 1 ? '' : 's'} beats you` : `a player with two cards of that suit, one of them higher than your ${(RANK_NAME[myTop] || RANKS[myTop]).toLowerCase()}, beats you`}`;
        }
      }
      if (cat === 4 && !out.boardPlays) {
        const myHi = straightHigh(maskOf(all)), bm = maskOf(board);
        let beat = false;
        for (let r1 = 0; r1 < 13 && !beat; r1++) for (let r2 = r1; r2 < 13; r2++) if (straightHigh(bm | (1 << r1) | (1 << r2)) > myHi) { beat = true; break; }
        if (beat) out.detail = 'Five cards in a row, but a player with the right two cards has a higher straight';
      }
    } else { out.made = 6; out.detail = cat === 6 ? 'A full house: strong and rare, though a bigger full house can sometimes beat it' : 'Very rare: almost nothing beats it'; }

    const d = out.draws;
    if (d.flushDraw && (d.oesd || d.gutshot)) { out.drawLevel = 3; out.terms.push('combo-draw'); }
    else if (d.flushDraw || d.oesd) { out.drawLevel = 2; out.terms.push(d.flushDraw ? 'flush-draw' : 'open-ended'); }
    else if (d.gutshot) { out.drawLevel = 1; out.terms.push('gutshot'); }
    else if (d.backdoorFlush) out.terms.push('backdoor-draw');
    if (cat === 0 && d.overcards) out.terms.push('overcards');
    return out;
  }

  // ---------- outs ----------
  function outs(hole, board) {
    const res = { cards: [], groups: {}, count: 0, unseen: 0, next: 0, byRiver: null, dirty: [] };
    if (board.length < 3 || board.length > 4) return res;
    const known = new Set(hole.concat(board));
    const all = hole.concat(board);
    const cur = evaluate(all), curCat = catOf(cur);
    const curInfo = classify(hole, board);
    const holeRanks = hole.map(rankOf);
    const topBoard = Math.max(...board.map(rankOf));
    const add = (c, g) => { (res.groups[g] = res.groups[g] || []).push(c); res.cards.push(c); };
    for (let c = 0; c < 52; c++) {
      if (known.has(c)) continue;
      res.unseen++;
      const nb = board.concat([c]);
      const ns = evaluate(all.concat([c])), nCat = catOf(ns);
      if (ns <= cur) continue;
      const bCat = catOf(evaluate(nb));
      if (nCat <= bCat) continue; // improvement shared with everyone
      if (nCat === 8 && curCat < 8) { add(c, 'Straight flush'); continue; }
      if (nCat >= 6 && curCat >= 2 && curCat < 6) { add(c, 'Full house or better'); continue; }
      if (nCat === 5 && curCat < 5) {
        const s = suitOf(c);
        if (nb.filter(x => suitOf(x) === s).length < 5) {
          // is it the best possible flush? if a higher card of the suit is unseen, someone can hold a bigger one
          const myTop = Math.max(-1, ...hole.filter(x => suitOf(x) === s).map(rankOf));
          const used = nb.filter(x => suitOf(x) === s).map(rankOf);
          let nut = 12; while (used.includes(nut)) nut--;
          add(c, myTop >= nut ? 'Flush' : 'Weak flush'); continue;
        }
      }
      if (nCat === 4 && curCat < 4) {
        const hi = straightHigh(maskOf(all) | (1 << rankOf(c)));
        if (straightHigh(maskOf(nb)) < hi) {
          // a straight card that also puts 4 of one suit on the board, or pairs it, often makes someone a better hand
          const sc = [0, 0, 0, 0]; nb.forEach(x => sc[suitOf(x)]++);
          const fourFlush = nb.length >= 4 && sc.some((n, su) => n >= 4 && !hole.some(x => suitOf(x) === su));
          const pairsBoard = board.some(x => rankOf(x) === rankOf(c));
          if (!fourFlush && !pairsBoard) {
            add(c, 'Straight');
            // on the flop, a straight card that brings a third card of one suit can also give someone a flush: a dirty out
            if (board.length === 3 && sc[suitOf(c)] === 3 && !hole.some(x => suitOf(x) === suitOf(c))) res.dirty.push(c);
          }
          continue;
        }
      }
      const r = rankOf(c);
      if (!holeRanks.includes(r)) continue; // remaining improvements must pair a hole card
      if (holeRanks[0] === holeRanks[1]) { if (nCat >= 3 && curCat < 3) add(c, 'Set'); continue; }
      if (curCat === 0 && nCat === 1) { if (r > topBoard) add(c, 'Overcard to top pair'); continue; }
      // pairing your card next to a pair that is on the board helps little: any higher pair or one card of the board pair beats it
      const boardPaired = catOf(evaluate(board)) >= 1;
      if (curCat >= 1 && nCat >= 2 && curInfo.made <= 3 && !(boardPaired && nCat === 2)) add(c, nCat === 3 ? 'Trips' : 'Two pair');
    }
    // with a flush or straight draw, count the draw alone (as the lessons do): pairing an overcard is a weaker, extra chance
    if (res.groups['Overcard to top pair'] && (res.groups['Flush'] || res.groups['Weak flush'] || res.groups['Straight'] || res.groups['Straight flush'])) {
      const drop = new Set(res.groups['Overcard to top pair']);
      res.cards = res.cards.filter(c => !drop.has(c)); delete res.groups['Overcard to top pair'];
    }
    res.count = res.cards.length;
    res.next = res.unseen ? res.count / res.unseen : 0;
    if (board.length === 3 && res.unseen > 1) {
      const miss = (res.unseen - res.count) * (res.unseen - res.count - 1) / (res.unseen * (res.unseen - 1));
      res.byRiver = 1 - miss;
    }
    return res;
  }

  // Board texture summary
  function texture(board) {
    if (board.length < 3) return null;
    const suits = [0, 0, 0, 0]; board.forEach(c => suits[suitOf(c)]++);
    const maxS = Math.max(...suits);
    const ranks = board.map(rankOf);
    const paired = new Set(ranks).size < ranks.length;
    const u = [...new Set(ranks)].sort((a, b) => a - b);
    let connected = 0;
    for (let i = 0; i < u.length; i++) for (let j = i + 1; j < u.length; j++) if (u[j] - u[i] <= 4) connected++;
    const straighty = (() => { // can a straight be possible with two cards?
      for (let hi = 12; hi >= 3; hi--) {
        const win = hi === 3 ? [12, 0, 1, 2, 3] : [hi - 4, hi - 3, hi - 2, hi - 1, hi];
        if (win.filter(r => ranks.includes(r)).length >= 3) return true;
      }
      return false;
    })();
    const flushy = maxS >= 3;
    const tags = [];
    if (maxS === board.length || maxS >= 3) tags.push(maxS >= 3 ? (maxS === 3 && board.length === 3 ? 'monotone' : 'flush possible') : '');
    let suitTag = maxS === 1 ? 'rainbow' : maxS === 2 ? 'two-tone' : maxS >= 3 && board.length === 3 ? 'monotone' : 'flush-possible';
    const near = connected >= 1; // two board cards within 4 ranks: hands with both cards near them are close to a straight
    const wetness = (flushy ? 2 : maxS === 2 && board.length <= 4 ? 1.5 : 0) + (straighty ? 2 : connected >= 2 ? 1.5 : near ? 0.5 : 0) - (paired ? 0.5 : 0);
    const label = wetness >= 3 || (maxS >= 3 && board.length === 3) ? 'wet' : wetness >= 1.5 ? 'medium' : 'dry';
    return { paired, suitTag, straighty, flushy, connected, wetness, label, highCard: Math.max(...ranks) };
  }

  Object.assign(PK, {
    RANKS, SUITS, SUIT_SYM, SUIT_NAME, RANK_NAME, RANK_PL, CAT_NAME, CAT_TERM,
    Cards: { rankOf, suitOf, make, parse, str, pretty, rankChar, fullDeck, shuffle, evaluate, catOf, nib, describe, shortDescribe,
      best5, handClass, classCombos, allClasses, className, draws, classify, outs, texture, straightHigh, maskOf }
  });
})();
