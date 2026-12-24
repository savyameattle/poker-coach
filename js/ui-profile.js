/* Your game (long-term self-portrait), History (sessions + hand replays), Settings. */
(function () {
  const PK = window.PK;
  const U = PK.UI, C = PK.Cards, P = PK.Progress, S = PK.Settings, CU = PK.Curriculum;
  const ARCH = PK.Personas.ARCHETYPES;
  const { $, $$, esc, md, icon, pct } = U;
  const IDEAL = PK.Review && PK.Review.IDEAL ? PK.Review.IDEAL : { vpip: [0.18, 0.28], pfr: [0.15, 0.23], af: [2, 4], wtsd: [0.22, 0.30] };
  // What the learner has been taught so far (stage 1–5): glossary links and seat names wait for their stage.
  const stg = () => P.stage();
  const T = (id, label) => ((CU.TERM_STAGE[id] || 1) <= stg() ? `[[${id}|${label}]]` : label);
  const scoreHelp = () => (PK.Review && PK.Review.SCORE_HELP) || 'Decision score: each decision scores great 100, good 85, inaccuracy 50, mistake 15 or blunder 0, and this is the average.';

  // one stat bar: plain label (linked once its stage is taught), your number, and a sentence saying what winners do
  function band(label, v, ideal, fmtv, term, note, max = 1) {
    if (v == null || isNaN(v)) return '';
    const x = Math.min(1, v / max) * 100;
    return `<div style="margin-bottom:14px"><div class="row" style="justify-content:space-between;font-size:14px"><span>${term ? md(T(term, label)) : label}</span><b class="num">${fmtv(v)}</b></div>
      <div class="band"><div class="ok" style="left:${ideal[0] / max * 100}%;width:${(ideal[1] - ideal[0]) / max * 100}%"></div><div class="me" style="left:${x}%"></div></div>
      <div class="faint" style="font-size:11.5px">${note(fmtv(ideal[0]), fmtv(ideal[1]))}</div></div>`;
  }
  const accColor = a => a == null ? 'var(--ink-3)' : a >= 0.8 ? 'var(--great)' : a >= 0.6 ? 'var(--inaccuracy)' : 'var(--blunder)';
  function skillRows(list) {
    return list.map(s => `<div class="skillrow"><span>${esc(s.label)} <span class="faint">· ${s.n}</span></span><div class="hbar"><i style="width:${Math.round((s.acc || 0) * 100)}%;background:${accColor(s.acc)}"></i></div><b class="num" style="text-align:right">${pct(s.acc)}</b></div>`).join('');
  }

  // ---------- Your game ----------
  U.route('profile', view => {
    const pr = P.profile(), D = P.data, r = pr.rates;
    const lessonsFrac = (PK.LESSONS || []).length ? D.counters.lessonsDone / PK.LESSONS.length : 0;
    if (!D.counters.hands) {
      view.innerHTML = `<div class="page"><h1>Your game</h1><div class="empty">${U.mascot('', 'happy').replace('<svg class=""', '<svg')}<h2 class="serif">Nothing to show yet</h2><p>Play a few hands and this page shows your style, where you win and lose chips, and how you do against each kind of opponent.</p><button class="btn primary" data-go="play">Play your first hand</button></div></div>`;
      $$('[data-go]', view).forEach(b => b.onclick = () => U.go(b.dataset.go)); return;
    }
    const sessions = D.sessions;
    const reads = sessions.reduce((t, s) => { if (s.readScore && s.hideTypes) { t.right += s.readScore.right; t.close += s.readScore.close; t.wrong += s.readScore.wrong; } return t; }, { right: 0, close: 0, wrong: 0 });
    const readN = reads.right + reads.close + reads.wrong;
    const pos = D.posGroups, st = D.streets;
    const grid = [['preflop', 'Before the flop'], ['flop', 'Flop'], ['turn', 'Turn'], ['river', 'River']];
    view.innerHTML = `<div class="page">
      <div class="hero-style">
        <div><div class="faint" style="font-size:13px;font-weight:650">YOUR STYLE · ${r.hands} HANDS</div>
          <h1 style="margin-top:6px">${pr.style.id === 'unknown' ? 'Still reading you' : stg() >= 5 ? `You play like a ${md(`[[${pr.style.term}|${esc(pr.style.label)}]]`)}` : `Your style: ${esc((pr.style.plain || pr.style.label).toLowerCase())}`}</h1>
          <p class="lede" style="margin-bottom:0">${esc(pr.style.desc)}</p></div>
        <div class="panel" style="display:grid;grid-template-columns:auto 1fr;gap:16px;align-items:center"><div style="position:relative;width:86px;height:86px">${U.ring(lessonsFrac, 86, 7)}<b class="serif" style="position:absolute;inset:0;display:grid;place-items:center;font-size:34px">${P.learned()}</b></div>
          <div><div style="font-weight:650;font-size:17px">Stage ${P.learned()} of ${CU.STAGES.length}: ${esc(CU.STAGES[P.learned() - 1].title.toLowerCase())}</div><div class="muted num" style="font-size:13.5px">${D.counters.lessonsDone} of ${(PK.LESSONS || []).length} lessons read</div>${P.stage() !== P.learned() ? `<div class="muted" style="font-size:13.5px">Coach set to show stage ${P.stage()} ideas</div>` : ''}</div></div>
      </div>
      <div class="stats4" style="margin-top:20px">
        <div class="stat"><div class="v num">${U.fmt(D.counters.hands)}</div><div class="l">hands played</div></div>
        <div class="stat" title="${esc(scoreHelp())}"><div class="v num">${pct(pr.accuracy)}</div><div class="l">decision score <span class="qmark">?</span></div></div>
        ${(() => { const few = (r.hands || 0) < 100; const v = few ? (r.bb100 || 0) * (r.hands || 0) / 100 : (r.bb100 || 0);
          return `<div class="stat"><div class="v num" style="color:${v >= 0 ? 'var(--great)' : 'var(--blunder)'}">${v >= 0 ? '+' : ''}${v.toFixed(1)}</div><div class="l">${md(T('bb-unit', 'big blinds'))} ${v >= 0 ? 'won' : 'lost'}${few ? ' so far' : ' per 100 hands'}</div></div>`; })()}
        <div class="stat"><div class="v num">${pr.words.learned}</div><div class="l">words learned · ${pr.words.mastered} mastered</div></div>
        <div class="stat"><div class="v num">${readN ? pct(reads.right / readN) : '—'}</div><div class="l">player styles guessed right${readN ? ` (of ${readN})` : ''}</div></div>
      </div>

      <h2>How you play</h2>
      <div class="grid2"><div class="panel">${r.hands >= 10 ? '<div class="faint" style="font-size:12.5px;margin-bottom:10px">The shaded part of each bar is where winning players sit. The marker is you.</div>'
          + band('Hands you play', r.vpip, IDEAL.vpip, v => pct(v), 'vpip', (a, b) => `Winners at six-player tables play ${a}–${b}: about 1 hand in 4. Much more means playing weak hands that usually lose.`)
          + band('Hands you raise before the flop', r.pfr, IDEAL.pfr, v => pct(v), 'pfr', (a, b) => `Winners raise ${a}–${b}: most of the hands they play. A raise can win the pot at once if everyone folds; a call can't.`)
          + band('Bets and raises per call, after the flop', r.af || 0, IDEAL.af, v => v.toFixed(1), 'aggression-factor', (a, b) => `Winners bet or raise ${a}–${b} times for every call. Lower means you mostly call, and a call never makes anyone fold.`, 6)
          + band('Flops you saw that went all the way to showing cards', r.wtsd || 0, IDEAL.wtsd, v => pct(v), 'showdown', (a, b) => `Winners stay in until the cards are shown in ${a}–${b} of the flops they see. Much more means calling to the end with hands that lose. At a table of players who call a lot, everyone's number runs higher.`)
          + (PK.Review && PK.Review.moreBands ? PK.Review.moreBands(r, { threeBet: P.data.life.threeBetOpp, cbet: P.data.life.cbetOpp, f2b: P.data.life.f2bOpp, steal: P.data.life.stealOpp, wsd: P.data.life.wtsd, hands: P.data.life.hands }, (l, v, i, f, t, nt, m) => band(l, v, i, f, t, nt, m), T) : '')
          : '<div class="faint">Play 10 hands to see your numbers.</div>'}</div>
        <div class="panel"><h3>What the numbers say</h3>${pr.tendencies.length ? pr.tendencies.map(t => `<div class="row" style="gap:10px;align-items:flex-start;flex-wrap:nowrap;padding:6px 0;font-size:14px"><span style="color:${t.bad ? 'var(--mistake)' : 'var(--great)'};flex:none;margin-top:2px">${icon(t.bad ? 'target' : 'check').replace('<svg', '<svg width="16" height="16"')}</span><span>${md(t.text)}</span></div>`).join('') : '<div class="faint" style="font-size:14px">After 20 hands, the coach starts pointing out patterns in how you play.</div>'}</div></div>

      <h2>Where you win and where you lose chips</h2>
      <div class="grid2">
        <div class="panel"><h3 style="color:var(--great)">Strengths</h3>${pr.strengths.length ? skillRows(pr.strengths) : '<div class="faint" style="font-size:14px">A skill shows here once it scores 80% or more over at least 5 decisions.</div>'}</div>
        <div class="panel"><h3 style="color:var(--mistake)">Work on</h3>${pr.weaknesses.length ? skillRows(pr.weaknesses) : '<div class="faint" style="font-size:14px">Nothing weak yet. A skill shows here if it scores under 65% over at least 5 decisions.</div>'}
          ${pr.leaks.length ? `<h3 style="margin-top:16px">What costs you most</h3><div class="faint" style="font-size:12.5px;margin-bottom:4px">The kinds of situation that cost you most lately. The big-blind figure adds up what those plays lose on average (an estimate). “3 of 5 below good” means 3 of those 5 decisions were graded inaccuracy or worse.</div>${pr.leaks.map(l => { const x = l.example; const past = { fold: 'folded', check: 'checked', call: 'called', bet: 'bet', raise: 'raised', allin: 'went all in' };
            return `<details class="leak"><summary><span>${esc(l.label)}</span><span class="faint num">${l.ev.toFixed(1)} big blinds · ${l.bad} of ${l.n} below good</span></summary>
              ${l.tip ? `<div style="font-size:13.5px;margin:6px 0">${l.habit ? `<b>${esc(l.habit)}.</b> ` : ''}${md(l.tip)}</div>` : ''}
              ${x ? `<div class="leakex"><div class="row" style="gap:6px;flex-wrap:nowrap">${U.minis(x.hole)}${x.board && x.board.length ? '<span class="faint">·</span>' + U.minis(x.board) : ''}</div><div style="font-size:13px;margin-top:4px">Example: you ${esc(past[x.action] || x.action)}; the coach would ${esc(String(x.better || '').replace(/^./, c => c.toLowerCase()))}. <span class="muted">${md(x.note || '')}</span></div></div>` : ''}</details>`; }).join('')}` : ''}</div>
      </div>
      <div class="panel" style="margin-top:16px"><h3>Every skill</h3>${skillRows(pr.skills) || '<div class="faint">No graded decisions yet.</div>'}<div class="faint" style="font-size:12px;margin-top:10px">The small number is how many decisions each score is based on. ${esc(scoreHelp())}</div></div>

      <h2>Against each type of player</h2>
      <p class="lede">Your results and decisions against each kind of player. A hand counts for every opponent who chose to put chips in, and your result is split between them.</p>
      <div class="grid2">${pr.vs.length ? pr.vs.map(v => { const A = ARCH[v.id]; return `<div class="vscard"><div class="t"><span class="dot" style="background:${A.color};width:10px;height:10px"></span>${md(T(A.term, esc(A.label)))} <span class="faint" style="font-weight:500;font-size:13px">· ${esc(stg() >= 5 ? A.style : A.plain || A.style)}</span></div>
        <div class="kv"><span>Pots together</span><b>${v.hands}</b><span>Result</span><b style="color:${v.netBB >= 0 ? 'var(--great)' : 'var(--blunder)'}">${v.hands >= 50 ? `${v.bb100 >= 0 ? '+' : ''}${v.bb100.toFixed(0)} big blinds per 100 hands` : `${v.netBB >= 0 ? '+' : ''}${v.netBB.toFixed(1)} big blinds`}</b><span>Decision score</span><b>${pct(v.acc)}</b>${v.fold != null ? `<span>You fold to their bets</span><b>${pct(v.fold)}</b>` : ''}</div>
        <div style="font-size:13.5px">${md(v.insight || A.beat[0] + '.')}</div></div>`; }).join('') : '<div class="faint">Play some pots against different opponents and this fills in.</div>'}</div>

      <h2>Situations</h2>
      <div class="grid2"><div class="panel"><h3>By betting round</h3>${grid.map(([k, l]) => { const g = st[k]; const a = P.accuracy(g); return `<div class="skillrow"><span>${l} <span class="faint">· ${g ? g.n : 0}</span></span><div class="hbar"><i style="width:${Math.round((a || 0) * 100)}%;background:${accColor(a)}"></i></div><b class="num" style="text-align:right">${pct(a)}</b></div>`; }).join('')}</div>
        <div class="panel"><h3>${stg() >= 2 ? 'By position' : 'By who acts first'}</h3>${['in position', 'out of position'].map(k => { const g = pos[k]; const a = P.accuracy(g); const ip = k === 'in position'; return `<div class="skillrow"><span>${stg() >= 2 ? md(`[[${ip ? 'in-position' : 'out-of-position'}|${ip ? 'In position (you act last)' : 'Out of position (you act first)'}]]`) : (ip ? 'You act last after the flop' : 'You act first after the flop')} <span class="faint">· ${g ? g.n : 0}</span></span><div class="hbar"><i style="width:${Math.round((a || 0) * 100)}%;background:${accColor(a)}"></i></div><b class="num" style="text-align:right">${pct(a)}</b></div>`; }).join('')}</div></div>

      ${pr.trend.length >= 2 ? `<h2>Over time</h2><div class="panel chart"><div class="row" style="gap:16px;font-size:13px;margin-bottom:6px"><span class="row" style="gap:6px"><span class="dot" style="background:var(--accent)"></span>Decision score by session</span></div>${U.lineChart([{ values: pr.trend.map(t => t.acc != null ? Math.round(t.acc * 100) : null), color: 'var(--accent)' }], { min: 0, max: 100, fmt: v => Math.round(v) + '%', h: 180, label: 'Decision score by session', xlabels: pr.trend.map(t => new Date(t.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })) })}</div>` : ''}

      <h2>Achievements</h2>
      <div class="ach">${CU.ACHIEVEMENTS.map(a => `<div class="a ${D.ach[a.id] ? '' : 'locked'}">${icon(a.icon)}<b>${esc(a.title)}</b><span class="faint">${esc(a.desc)}</span></div>`).join('')}</div>
    </div>`;
  });

  // ---------- history ----------
  U.route('history', view => {
    const D = P.data;
    const sess = D.sessions.slice().reverse(), hands = D.hands.slice().reverse().slice(0, 80);
    view.innerHTML = `<div class="page"><h1>Past sessions</h1><p class="lede">Open a session to reread its review, or replay a recent hand step by step.</p>
      <h2>Sessions</h2>${sess.length ? `<div class="panel" style="padding:4px 16px">${sess.map(s => `<button class="row" data-s="${s.id}" style="width:100%;justify-content:space-between;border:0;background:none;padding:12px 0;border-bottom:1px solid var(--line);text-align:left">
        <span><b>${new Date(s.start).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</b> <span class="faint" style="font-size:13px">· ${s.hands} hand${s.hands === 1 ? "" : "s"} · ${s.mode === 'tournament' ? 'tournament' : 'cash game'}</span></span>
        <span class="row" style="gap:16px"><span class="num" style="color:${s.netBB >= 0 ? 'var(--great)' : 'var(--blunder)'};font-weight:650">${s.netBB >= 0 ? '+' : ''}${s.netBB.toFixed(1)} big blinds</span><span class="num faint">decision score ${pct(s.accuracy)}</span>${icon('arrow').replace('<svg', '<svg width="15" height="15"')}</span></button>`).join('')}</div>` : '<div class="faint">No finished sessions yet. Press End session at the table to get your first review.</div>'}
      <h2>Recent hands</h2>${hands.length ? `<div class="panel" style="padding:4px 16px">${hands.map((h, i) => {
        const me = h.players.find(p => p.human); const net = h.result.net[me ? me.seat : 0] || 0;
        const decs = h.decisions || [];
        return `<button class="row" data-h="${i}" style="width:100%;justify-content:space-between;border:0;background:none;padding:10px 0;border-bottom:1px solid var(--line);text-align:left;flex-wrap:nowrap">
          <span class="row" style="gap:10px;flex-wrap:nowrap"><span class="faint num" style="font-size:12px;width:56px">#${h.id}</span>${me ? U.minis(me.hole) : ''}<span class="faint">·</span><span>${h.board.length ? U.minis(h.board) : '<span class="faint" style="font-size:13px">no flop</span>'}</span></span>
          <span class="row" style="gap:10px;flex-wrap:nowrap"><span class="row" style="gap:3px">${decs.map(d => `<i class="dot" style="background:var(--${d.g})" title="${d.g}"></i>`).join('')}</span><span class="num" style="width:64px;text-align:right;font-weight:650;color:${net > 0 ? 'var(--great)' : net < 0 ? 'var(--ink-2)' : 'var(--ink-3)'}">${net > 0 ? '+' : ''}${net}</span></span></button>`;
      }).join('')}</div>` : '<div class="faint">Hands you play show up here.</div>'}</div>`;
    $$('[data-s]', view).forEach(b => b.onclick = () => U.go('review/' + b.dataset.s));
    $$('[data-h]', view).forEach(b => b.onclick = () => replay(hands[+b.dataset.h]));
  });

  function replay(h) {
    const me = h.players.find(p => p.human);
    const acts = h.actions;
    const decs = h.decisions || [];
    const decAt = {}; let j = 0;
    acts.forEach((a, i) => { if (me && a.s === me.seat && a.ty !== 'sb' && a.ty !== 'bb') decAt[i] = decs[j++]; });
    const liveG = PK.Play.game && PK.Play.game();
    const liveS = liveG ? liveG.session : (PK.Play.savedGame() || {}).session;
    const secret = !!(liveS && liveS.hideTypes && h.at >= liveS.start); // hand from a session still in progress with hidden styles
    const reveal = S.get('revealFolded') !== false && !secret;
    const shown = new Set((h.result.shown || []).map(x => x.seat));
    let k = -1;
    const boardAt = i => { const st = i < 0 ? 'preflop' : acts[i].st; return h.board.slice(0, { preflop: 0, flop: 3, turn: 4, river: 5 }[st] || 0); };
    const verb = a => (me && a.s === me.seat
      ? { sb: `post the small blind (${a.a})`, bb: `post the big blind (${a.a})`, fold: 'fold', check: 'check', call: `call ${a.a}`, bet: `bet ${a.to}`, raise: `raise to ${a.to}` }
      : { sb: `posts the small blind (${a.a})`, bb: `posts the big blind (${a.a})`, fold: 'folds', check: 'checks', call: `calls ${a.a}`, bet: `bets ${a.to}`, raise: `raises to ${a.to}` })[a.ty] || a.ty;
    U.modal(`<div class="row" style="justify-content:space-between"><h2 style="margin:0">Hand #${h.id}</h2><button class="btn ghost sm" data-close="x">${icon('x').replace('<svg', '<svg width="16" height="16"')}</button></div><div id="rp"></div>`, {
      wide: true, onOpen: m => {
        const box = $('#rp', m);
        const draw = () => {
          const end = k >= acts.length;
          const upto = end ? acts.length - 1 : k;
          const folded = new Set(acts.slice(0, upto + 1).filter(a => a.ty === 'fold').map(a => a.s));
          const board = end ? h.board : boardAt(upto);
          const cur = k >= 0 && !end ? acts[k] : null;
          const d = cur ? decAt[k] : null;
          box.innerHTML = `<div style="background:radial-gradient(ellipse at 50% 40%, color-mix(in srgb, var(--felt) 80%, #fff 20%), var(--felt) 60%, var(--felt2));border-radius:20px;padding:18px;margin:14px 0;display:flex;justify-content:center;gap:6px;min-height:118px;align-items:center">${board.length ? board.map(c => U.cardHTML(c)).join('') : '<span style="color:rgba(255,255,255,.6)">Before the flop</span>'}</div>
            <div class="grid3" style="gap:8px">${h.players.map(p => {
              const show = p.human || (end && shown.has(p.seat)) || (reveal && end);
              const lastA = acts.slice(0, upto + 1).filter(a => a.s === p.seat).pop();
              return `<div class="panel" style="padding:10px 12px;${cur && cur.s === p.seat ? 'box-shadow:0 0 0 2px var(--accent)' : ''};${folded.has(p.seat) ? 'opacity:.5' : ''}"><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><b style="font-size:13.5px">${esc(p.human ? 'You' : p.name)}</b><span class="chip-tag" style="font-size:11px" title="${esc(p.pos ? PK.Pos.name(p.pos) : '')}">${esc(p.pos || '')}</span></div>
                <div class="row" style="gap:6px;margin-top:6px;flex-wrap:nowrap"><span>${show ? U.minis(p.hole) : '<span class="faint" style="font-size:12px">hidden</span>'}</span><span class="faint" style="font-size:12px;margin-left:auto">${lastA ? verb(lastA) : ''}</span></div>
                ${end && !secret && !p.human && p.persona && ARCH[p.persona] ? `<div class="faint" style="font-size:11.5px;margin-top:4px">${ARCH[p.persona].label}</div>` : ''}</div>`;
            }).join('')}</div>
            <div class="panel soft" style="margin-top:12px;min-height:64px">${end ? `<b>Result.</b> ${h.result.pots.map(p => `${p.winners.map(w => { const pl = h.players.find(x => x.seat === w); return pl && pl.human ? 'You' : pl ? esc(pl.name) : '?'; }).join(' & ')} won ${p.amount}${p.name ? ' with ' + esc(p.name) : ''}`).join(' · ')}`
              : cur ? `<b>${esc(cur.st[0].toUpperCase() + cur.st.slice(1))}:</b> ${esc(cur.s === (me && me.seat) ? 'You' : (h.players.find(p => p.seat === cur.s) || {}).name || '')} ${verb(cur)} <span class="faint">(pot ${cur.pot})</span>${cur.meta && cur.meta.thought && !secret ? `<div class="muted" style="font-size:13px;margin-top:6px"><i>Thinking: “${esc(cur.meta.thought)}”</i></div>` : ''}
                ${d ? `<div class="row" style="gap:8px;margin-top:8px"><span class="grade ${d.g}">${d.g}</span><span style="font-size:13.5px">${md(d.note || '')}${d.g !== 'great' && d.g !== 'good' && d.r ? ` <span class="muted">Coach: ${esc(d.r)}</span>` : ''}</span></div>` : ''}`
              : `<span class="muted">The cards are dealt. Press Next to step through the hand.${secret ? ' Player styles and thoughts stay hidden until you end this session.' : ''}</span>`}</div>
            <div class="row" style="justify-content:space-between;margin-top:12px"><span class="faint num" style="font-size:13px">${Math.min(k + 1, acts.length)} / ${acts.length}</span><div class="row"><button class="btn sm" id="rb" ${k < 0 ? 'disabled' : ''}>${icon('back').replace('<svg', '<svg width="14" height="14"')} Back</button><button class="btn sm primary" id="rn" ${end ? 'disabled' : ''}>Next ${icon('arrow').replace('<svg', '<svg width="14" height="14"')}</button></div></div>`;
          $('#rb', box).onclick = () => { k = Math.max(-1, k - 1); draw(); };
          $('#rn', box).onclick = () => { k = Math.min(acts.length, k + 1); draw(); };
        };
        draw();
      }
    });
  }

  PK.History = { replay };

  // ---------- settings ----------
  U.route('settings', view => {
    const seg = (key, opts) => `<div class="seg" data-seg="${key}">${opts.map(([v, l]) => `<button data-v="${v}" class="${String(S.get(key)) === String(v) ? 'on' : ''}">${l}</button>`).join('')}</div>`;
    const sw = (key, label, hint, inverted) => `<div class="row" style="justify-content:space-between;gap:16px;padding:10px 0;border-bottom:1px solid var(--line);flex-wrap:nowrap"><div><div style="font-weight:600;font-size:14.5px">${label}</div>${hint ? `<div class="faint" style="font-size:13px">${hint}</div>` : ''}</div><button class="switch ${(inverted ? S.get(key) === false : S.get(key) !== false) ? 'on' : ''}" data-sw="${key}" aria-label="${esc(label)}"></button></div>`;
    const key = S.get('apiKey');
    view.innerHTML = `<div class="page" style="max-width:860px"><h1>Settings</h1><p class="lede">Everything is saved in this browser on this Mac.</p>
      <div class="panel"><h3>You</h3><div class="field"><label for="nm">Your name at the table</label><input type="text" id="nm" value="${esc(S.get('playerName') || '')}" maxlength="24"></div></div>

      <h2>Coach</h2><div class="panel">
        ${sw('coachOn', 'Live coach', 'On your turn, shows how strong your hand is, the numbers and a suggested play.')}
        <div style="padding:12px 0;border-bottom:1px solid var(--line)"><div style="font-weight:600;font-size:14.5px;margin-bottom:6px">How much the coach shows</div>${seg('coachDepth', [['auto', 'Grows as I learn'], ['simple', 'Basics only'], ['full', 'Everything']])}<div class="faint" style="font-size:13px;margin-top:6px">“Grows as I learn” adds one stage at a time (seats, then odds, then long-run averages, then player types) once you reach its level and read its lessons.</div></div>
        <div style="padding:12px 0;border-bottom:1px solid var(--line)"><div style="font-weight:600;font-size:14.5px;margin-bottom:6px">Coaching style</div>${seg('coachStyle', [['auto', 'Fundamentals, then exploit from stage 5'], ['fundamentals', 'Fundamentals only'], ['exploit', 'Exploit what I observe']])}<div class="faint" style="font-size:13px;margin-top:6px">Fundamentals: play few hands, and bet and raise with them. It doesn't rely on knowing how anyone plays, so it holds up against every type of opponent. It follows a simplified version of the charts strong players use. Exploit: after the flop, change that play to take advantage of habits the coach has seen from a player over 12+ hands, never the hidden labels.</div></div>
        ${sw('thinkFirst', 'Think first', 'Hide the suggested play until you peek, so you decide first. Starts at stage 2.')}
        ${sw('quizzes', 'Quick checks', 'Short questions while you play: what\'s your hand, how many cards help you, is a call worth what it costs.')}
        <div style="padding:12px 0;border-bottom:1px solid var(--line)"><div style="font-weight:600;font-size:14.5px;margin-bottom:6px">How often</div>${seg('quizRate', [[0.15, 'Now and then'], [0.35, 'Regularly'], [0.6, 'A lot']])}</div>
        ${sw('confirmMistakes', 'Training wheel: “are you sure?”', 'Off unless you turn it on. Before a clear blunder, asks you to confirm and shows why.')}
        ${sw('pauseOnMistakes', 'Training wheel: pause to read', 'Off unless you turn it on. After a costly decision, the table waits until you press Continue.')}
      </div>

      <h2>Table</h2><div class="panel">
        <div style="padding:6px 0 12px;border-bottom:1px solid var(--line)"><div style="font-weight:600;font-size:14.5px;margin-bottom:6px">Opponent speed</div>${seg('speed', [['slow', 'Slow'], ['normal', 'Normal'], ['fast', 'Fast'], ['instant', 'Very fast']])}</div>
        ${sw('skipFolded', 'Skip ahead when I fold', 'Once you fold, the rest of the hand plays out quickly. You still see every card that gets shown.')}
        ${sw('hideTypes', 'Hide opponents\' styles', 'Like a real table: you don\'t know who\'s who. Guess each player\'s style; the review shows who was who.')}
        ${sw('fourColor', 'Four-color deck', 'Diamonds blue and clubs green, so flushes are easier to see.')}
        ${sw('sound', 'Sounds', 'Soft chip and card sounds.')}
        ${sw('revealFolded', 'Show all cards in replays', 'In Past sessions, show every player\'s cards when a replay ends.')}
      </div>

      <h2>Look</h2><div class="panel"><div style="font-weight:600;font-size:14.5px;margin-bottom:10px">Theme</div>
        <div class="grid3" style="grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px">${CU.THEMES.map(t => { const locked = false; const on = S.get('theme') === t.id; return `<button data-theme="${t.id}" ${locked ? 'disabled' : ''} style="border:0;border-radius:14px;padding:0;overflow:hidden;background:var(--card-2);text-align:left;${on ? 'box-shadow:0 0 0 2px var(--accent)' : ''};${locked ? 'opacity:.55;cursor:not-allowed' : ''}">
          <div style="height:62px;background:#141518;position:relative"><span style="position:absolute;left:12px;bottom:10px;width:46px;height:26px;border-radius:99px;background:radial-gradient(ellipse at 50% 35%,${t.felt},${t.felt2});box-shadow:0 0 0 3px #0a0a0b"></span><span style="position:absolute;right:12px;bottom:14px;width:18px;height:18px;border-radius:50%;background:${t.accent}"></span></div>
          <div style="padding:8px 10px;font-size:13px;font-weight:650">${t.name}${locked ? ` <span class="faint" style="font-weight:500">· level ${t.level}</span>` : ''}</div></button>`; }).join('')}</div>
        <div style="margin-top:16px;font-weight:600;font-size:14.5px;margin-bottom:6px">Appearance</div>${seg('dark', [['system', 'Match my Mac'], ['light', 'Light'], ['dark', 'Dark']])}</div>

      <h2>AI opponents and coach</h2><div class="panel">
        <p class="muted" style="margin-top:0;font-size:14px">Optional. With an Anthropic API key, an AI can play each opponent as a character, answer your questions at the table and write your session reflections. Without one, the built-in opponents and coach work fully offline.</p>
        <div class="field"><label for="key">Anthropic API key</label><div class="row" style="flex-wrap:nowrap"><input type="password" id="key" value="${esc(key)}" placeholder="sk-ant-…" autocomplete="off" spellcheck="false"><button class="btn" id="keySave">Save</button><button class="btn" id="keyTest" ${key ? '' : 'disabled'}>Test key</button></div>
          <div class="faint" style="font-size:12.5px" id="keyNote">${key ? 'Key saved in this browser.' : 'Get one at console.anthropic.com → API keys, paste it here and press Save. Use is pay-as-you-go; the fastest opponent model costs a few cents a session.'}</div></div>
        <div class="grid2"><div class="field"><label for="om">Opponents' model</label><select id="om">${[['claude-haiku-5-5', 'Haiku 5.5: fast, cheapest'], ['claude-sonnet-5-5', 'Sonnet 5.5: sharper'], ['claude-opus-5-5', 'Opus 5.5: strongest, slow']].map(([v, l]) => `<option value="${v}" ${S.get('oppModel') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
          <div class="field"><label for="cm">Coach's model</label><select id="cm">${[['claude-opus-5-5', 'Opus 5.5: best explanations'], ['claude-sonnet-5-5', 'Sonnet 5.5: faster'], ['claude-haiku-5-5', 'Haiku 5.5: quickest']].map(([v, l]) => `<option value="${v}" ${S.get('coachModel') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div></div>
        <div class="faint" style="font-size:12.5px">Your key is stored only in this browser and sent only to api.anthropic.com.</div>
        ${key ? '<button class="btn ghost sm" id="keyDel" style="margin-top:8px">Remove key</button>' : ''}</div>

      <h2>Your progress data</h2><div class="panel"><p class="muted" style="margin-top:0;font-size:14px">Your progress lives only in this browser. Export a backup now and then, and always before clearing browser data.</p>
        <div class="row"><button class="btn" id="exp">${icon('download').replace('<svg', '<svg width="15" height="15"')} Export backup</button><label class="btn" style="cursor:pointer">${icon('upload').replace('<svg', '<svg width="15" height="15"')} Import backup<input type="file" id="imp" accept="application/json,.json" hidden></label><button class="btn ghost" id="rst" style="color:var(--blunder)">${icon('trash').replace('<svg', '<svg width="15" height="15"')} Reset everything</button></div></div>

      <h2>Keyboard</h2><div class="panel" style="font-size:14px"><div class="kv"><span>Fold</span><b>F</b><span>Check / call</span><b>C</b><span>Bet / raise (current size)</span><b>R</b><span>Change bet size</span><b>↑ ↓</b><span>Next hand</span><b>Space</b></div></div>
    </div>`;
    $('#nm', view).onchange = e => { S.set('playerName', e.target.value.trim() || 'You'); };
    $$('[data-seg]', view).forEach(g => g.querySelectorAll('button').forEach(b => b.onclick = () => {
      const k = g.dataset.seg; let v = b.dataset.v; if (k === 'quizRate') v = +v;
      S.set(k, v); g.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
      if (k === 'dark') U.applyTheme();
      if (k === 'coachDepth') U.renderSidebar();
    }));
    $$('[data-sw]', view).forEach(b => b.onclick = () => { const k = b.dataset.sw; const v = !(S.get(k) !== false); S.set(k, v); b.classList.toggle('on', v); if (k === 'fourColor') U.applyTheme(); });
    $$('[data-theme]', view).forEach(b => b.onclick = () => { S.set('theme', b.dataset.theme); U.applyTheme(); U.render(); });
    $('#keySave', view).onclick = () => { S.set('apiKey', $('#key', view).value.trim()); U.toast(S.get('apiKey') ? 'API key saved.' : 'API key cleared.'); U.render(); };
    const kt = $('#keyTest', view);
    if (kt) kt.onclick = async () => { const n = $('#keyNote', view); n.textContent = 'Testing…'; try { const t = await PK.LLM.test(); n.innerHTML = `<span style="color:var(--great);font-weight:650">Connected.</span> Reply: “${esc(t)}”`; } catch (e) { n.innerHTML = `<span style="color:var(--blunder);font-weight:650">${esc(e.message)}</span>`; } };
    const kd = $('#keyDel', view); if (kd) kd.onclick = () => { S.set('apiKey', ''); U.render(); };
    $('#om', view).onchange = e => S.set('oppModel', e.target.value);
    $('#cm', view).onchange = e => S.set('coachModel', e.target.value);
    $('#exp', view).onclick = () => {
      const blob = new Blob([P.exportJSON()], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `poker-coach-backup-${P.today()}.json`; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    };
    $('#imp', view).onchange = e => {
      const f = e.target.files[0]; if (!f) return;
      const rd = new FileReader();
      rd.onload = async () => { try { if (await U.confirmBox('Replace your progress?', 'Everything in this browser is replaced by the backup file. This can\'t be undone.', 'Replace')) { P.importJSON(rd.result); U.toast('Backup restored.'); U.applyTheme(); U.render(); } } catch (err) { U.toast(esc(err.message)); } };
      rd.readAsText(f);
    };
    $('#rst', view).onclick = async () => { if (await U.confirmBox('Reset all progress?', 'This erases your lessons, words, past sessions and player profile from this browser for good. Export a backup first if you might want them back.', 'Erase everything', 'Cancel', true)) { P.reset(); PK.Play.clearSaved(); U.applyTheme(); U.toast('Progress reset.'); U.render(); } };
  });
})();
