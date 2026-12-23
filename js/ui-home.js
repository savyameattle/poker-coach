/* Your path — the front door. Answers three questions: where am I, what do I do next, and where is this going?
   The plan is always the same loop: learn one idea → use it at the table → review and practise. */
(function () {
  const PK = window.PK;
  const U = PK.UI, P = PK.Progress, CU = PK.Curriculum, S = PK.Settings;
  const { $$, esc, icon } = U;

  const lessonById = id => (PK.LESSONS || []).find(l => l.id === id);
  const drillById = id => (PK.Drills || []).find(d => d.id === id);
  const hasTable = () => !!(PK.Play && (PK.Play.live() || PK.Play.savedGame()));
  // what the decision score is and what earns each grade (thresholds from the coach's grading scale)
  const SCORE_WHY = 'The score averages your decisions: great 100 (the coach\'s own play), good 85 (loses under 3% of the pot compared with it), inaccuracy 50, mistake 15, blunder 0. All good decisions would score 85%; one blunder in ten brings that to about 76%.';

  // One step's status: what it is, how far along, and where its button goes.
  function stepInfo(st, step) {
    const D = P.data, cur = CU.stageFor(P.level());
    switch (step.k) {
      case 'lesson': {
        const l = lessonById(step.id);
        return { kind: 'Learn', label: l ? l.title : step.id, sub: l ? `${l.minutes}-minute lesson. ${l.summary}` : '',
          done: !!(D.lessons[step.id] && D.lessons[step.id].done), go: 'lesson/' + step.id, cta: 'Start the lesson' };
      }
      case 'play': {
        const past = cur > st.n, have = past ? step.n : Math.min(step.n, (D.stageHands && D.stageHands[st.n]) || 0);
        return { kind: 'Play', label: `Play ${step.n} hands at this stage`, sub: step.why || '', have, need: step.n, done: have >= step.n,
          go: 'play', cta: hasTable() ? 'Continue your table' : 'Go to the table', blocked: cur < st.n };
      }
      case 'drill': {
        const d = drillById(step.id), r = (D.drills[step.id] && D.drills[step.id].r) || 0;
        const need = d && PK.DrillsInfo ? PK.DrillsInfo.needs(d) : [];
        const locked = need.length > 0;
        return { kind: 'Practise', label: `Drill: ${d ? d.title : step.id}`, sub: d ? `${d.desc} Get ${step.n} right.` : '', have: Math.min(r, step.n), need: step.n,
          done: r >= step.n, go: 'drills/' + step.id, cta: 'Start the drill', blocked: locked, lockNote: locked ? `Opens once you've read ${need.map(id => `"${PK.DrillsInfo.lessonTitle(id)}"`).join(' and ')}` : '' };
      }
      case 'words': {
        const have = st.terms.filter(t => P.termKnown(t)).length, due = P.dueTerms(99).length;
        return { kind: 'Practise', label: `Learn ${step.n} of this stage's words`, sub: 'With the coach on, you meet up to one new word per hand. Review each when it comes due, so it sticks.',
          have: Math.min(have, step.n), need: step.n, done: have >= step.n, go: due ? 'words' : 'play', cta: due ? `Review ${due} word${due === 1 ? '' : 's'}` : 'Go to the table' };
      }
      case 'review':
        return { kind: 'Review', label: 'Finish a session and read your review', sub: step.why || '', done: D.sessions.length > 0, go: 'play', cta: hasTable() ? 'Continue your table' : 'Go to the table' };
    }
    return null;
  }

  function graduation() {
    const G = CU.GRADUATION;
    const tries = P.data.sessions.filter(s => s.coachOn === false && s.hands >= G.hands);
    const best = tries.sort((a, b) => (b.accuracy || 0) - (a.accuracy || 0))[0] || null;
    return Object.assign({}, G, { done: !!(best && best.accuracy >= G.acc), best });
  }

  function state() {
    const lvl = P.level(), cur = CU.stageFor(lvl);
    const stages = CU.PATH.map(p => {
      const st = CU.STAGES[p.stage - 1];
      const steps = p.steps.map(s => stepInfo(st, s)).filter(Boolean);
      return { n: st.n, title: st.title, unlock: st.unlock, outcome: p.outcome, steps, unlocked: lvl >= st.unlock,
        done: steps.every(s => s.done), doneCount: steps.filter(s => s.done).length };
    });
    const grad = graduation();
    let next = null, nextStage = null;
    for (const s of stages) {
      if (!s.unlocked) break;
      const st = s.steps.find(x => !x.done && !x.blocked);
      if (st) { next = st; nextStage = s; break; }
    }
    if (!next) {
      const locked = stages.find(s => !s.unlocked);
      const lp = CU.levelProgress(P.data.xp);
      if (locked) next = { kind: 'Level up', label: `Reach level ${locked.unlock} to open stage ${locked.n}: ${locked.title}`,
        sub: `You're level ${lvl}${lp.need ? `, ${U.fmt(lp.need - lp.cur)} XP from the next level` : ''}. Hands, good decisions, drill answers and word reviews all earn XP.`, go: 'play', cta: hasTable() ? 'Continue your table' : 'Go to the table' };
      else if (!grad.done) next = { kind: 'Graduate', label: 'Graduation: a session on your own',
        sub: `Turn off Live coach in Settings before you start a new table, then play ${grad.hands}+ hands in that session with a decision score of ${Math.round(grad.acc * 100)}% or more.`, go: 'play', cta: 'Go to the table' };
      else next = { kind: 'Keep practising', label: 'You finished the path', sub: 'Try the Tough and Wild tables, and keep your words fresh.', go: 'play', cta: 'Go to the table' };
    }
    return { stages, cur, lvl, next, nextStage, grad };
  }

  const bar = (have, need) => `<div class="progressbar sm"><i style="width:${need ? Math.min(100, have / need * 100) : 0}%"></i></div>`;

  function stepRow(s, isNext, stageOpen) {
    const status = s.done ? 'done' : isNext ? 'now' : s.blocked ? 'locked' : '';
    const mark = s.done ? icon('check') : s.blocked ? icon('lock') : `<i></i>`;
    return `<li class="step ${status}">
      <span class="mk">${mark}</span>
      <div class="body"><div class="row" style="gap:8px"><span class="kind">${esc(s.kind)}</span><b>${esc(s.label)}</b>${s.need ? `<span class="faint num" style="font-size:12.5px">${s.have}/${s.need}</span>` : ''}</div>
        ${(isNext || (stageOpen && !s.done)) && s.sub ? `<div class="muted sub">${esc(s.sub)}</div>` : ''}
        ${s.need && !s.done && (isNext || stageOpen) ? bar(s.have, s.need) : ''}</div>
      ${s.done ? '' : s.blocked ? `<span class="faint" style="font-size:12.5px">${esc(s.lockNote || 'Later')}</span>` : `<button class="btn sm ${isNext ? 'primary' : ''}" data-go="${esc(s.go)}">${isNext ? esc(s.cta) : 'Open'}</button>`}
    </li>`;
  }

  function stageHTML(st, S0) {
    const isCur = S0.nextStage && S0.nextStage.n === st.n;
    const status = st.done ? 'done' : !st.unlocked ? 'locked' : isCur ? 'now' : '';
    return `<details class="pstage ${status}" ${isCur || (!S0.nextStage && st.n === S0.cur) ? 'open' : ''}>
      <summary>
        <span class="pnum">${st.done ? icon('check') : !st.unlocked ? icon('lock') : st.n}</span>
        <div class="ph"><div class="faint eyebrow">STAGE ${st.n}${!st.unlocked ? ` · OPENS AT LEVEL ${st.unlock}` : st.done ? ' · DONE' : isCur ? ' · YOU ARE HERE' : ''}</div>
          <div class="pt">${esc(st.title)}</div>
          <div class="muted" style="font-size:14px">You'll be able to: ${esc(st.outcome.charAt(0).toLowerCase() + st.outcome.slice(1))}</div></div>
        <span class="pcount num">${st.doneCount}/${st.steps.length}</span>
      </summary>
      <ol class="steps">${st.steps.map(s => stepRow(s, S0.next === s, st.unlocked)).join('')}</ol>
    </details>`;
  }

  function render(view) {
    const D = P.data, S0 = state(), lp = CU.levelProgress(D.xp);
    const first = D.counters.hands === 0 && !Object.keys(D.lessons).length;
    const n = S0.next, daily = P.ensureDaily(), due = P.dueTerms(99).length, ws = P.wordStats();
    const sv = PK.Play && PK.Play.savedGame();
    const grad = S0.grad;
    view.innerHTML = `<div class="page home">
      <section class="hero-path">
        <div>
          <div class="chip-tag" style="margin-bottom:14px">${icon('map').replace('<svg', '<svg width="13" height="13"')} Your path · stage ${S0.nextStage ? S0.nextStage.n : S0.cur} of ${CU.STAGES.length} · level ${S0.lvl}</div>
          <h1>${first ? 'Learn Hold\'em properly, one idea at a time.' : 'Welcome back. Here\'s your next step.'}</h1>
          <p class="lede">${first
            ? 'Poker looks like luck, but over many hands a few ideas decide who wins. You\'ll learn them one at a time and use each at the table straight away, with the reasons in plain words.'
            : `You've played ${U.fmt(D.counters.hands)} hands, finished ${D.counters.lessonsDone} lesson${D.counters.lessonsDone === 1 ? '' : 's'} and learned ${ws.learned} words. ${S0.nextStage ? `You're working through stage ${S0.nextStage.n}: ${esc(S0.nextStage.title.toLowerCase())}.` : ''}`}</p>
          <div class="next-card">
            <div class="faint eyebrow">NEXT STEP · ${esc(n.kind.toUpperCase())}</div>
            <div class="nt">${esc(n.label)}</div>
            ${n.sub ? `<div class="muted" style="font-size:14.5px;margin-top:4px">${esc(n.sub)}</div>` : ''}
            ${n.need ? `<div class="row" style="gap:10px;margin-top:12px"><div style="flex:1">${bar(n.have, n.need)}</div><span class="faint num" style="font-size:13px">${n.have} of ${n.need}</span></div>` : ''}
            <div class="row" style="margin-top:16px"><button class="btn primary lg" data-go="${esc(n.go)}">${esc(n.cta)} ${icon('arrow').replace('<svg', '<svg width="18" height="18"')}</button>
              ${sv && n.go !== 'play' ? `<button class="btn ghost" id="resumeTable">Or continue your table (${sv.session.hands} hand${sv.session.hands === 1 ? '' : 's'} in)</button>` : ''}</div>
          </div>
        </div>
        <aside class="guide">
          ${U.mascot('', 'happy').replace('<svg class=""', '<svg style="width:72px;height:72px"')}
          <p><b>I'm Chip, your coach.</b> I'll show you <i>why</i> each move is right, and add a new idea only once you've learned the ones before it.</p>
          <div class="lvl">${U.ring(lp.into, 40, 4)}<div><b>Level ${lp.level}</b> · ${esc(CU.RANKS[lp.level - 1])}<div class="faint num" style="font-size:12.5px">${lp.need ? `${U.fmt(lp.cur)} / ${U.fmt(lp.need)} XP to level ${lp.level + 1}` : 'Max level'}</div></div></div>
        </aside>
      </section>

      <h2>How it works</h2>
      <div class="plan3">
        <div><span class="pn">1</span><b>Learn one idea</b><p>A 6–10 minute lesson with a few questions.</p></div>
        <div><span class="pn">2</span><b>Use it at the table</b><p>Play real hands. On every turn, Chip says what to do and why.</p></div>
        <div><span class="pn">3</span><b>Review and practise</b><p>After each session, the review shows which decisions cost you chips. Short drills practise those situations.</p></div>
      </div>
      <p class="faint" style="font-size:13.5px;margin-top:10px">Each stage is a little reading and a lot of playing. Levelling up opens the next stage, and reading its lessons switches it on, so the coach never uses an idea you haven't been taught.</p>

      <h2>The roadmap</h2>
      <div class="path">
        ${S0.stages.map(st => stageHTML(st, S0)).join('')}
        <div class="pstage grad ${grad.done ? 'done' : ''}"><div class="gsum">
          <span class="pnum">${grad.done ? icon('check') : icon('crown')}</span>
          <div class="ph"><div class="faint eyebrow">THE GOAL</div><div class="pt">${esc(grad.title)}</div>
            <div class="muted" style="font-size:14px">${esc(grad.outcome)} The bar: ${grad.hands}+ hands in one session, with a decision score of ${Math.round(grad.acc * 100)}% or more. ${SCORE_WHY}${grad.best ? ` Your best so far: ${Math.round((grad.best.accuracy || 0) * 100)}%.` : ''}</div></div>
        </div></div>
      </div>

      <h2>Today</h2>
      <div class="grid3">
        <div class="panel"><h3>Daily goals</h3>${daily.goals.map(g => `<div class="goal ${g.done ? 'done' : ''}" style="font-size:14px"><span class="ring">${U.ring(g.have / g.n, 18, 3, g.done ? 'var(--great)' : 'var(--accent)')}</span><span>${esc(g.label)} <span class="faint num">${g.have}/${g.n}</span></span></div>`).join('')}
          <div class="faint" style="font-size:12.5px;margin-top:8px">+${CU.XP.goal} XP each · new goals every day</div></div>
        <div class="panel"><h3>Word review</h3><div class="bigstat">${due}</div><div class="muted" style="font-size:14px;margin-bottom:12px">${due ? `${due === 1 ? 'word is' : 'words are'} due. Reviewing just before you'd forget is what makes words stick.` : ws.learned ? 'All caught up. Each word comes back just before you\'d forget it.' : 'No words yet. With the coach on, you meet them at the table.'}</div>
          <button class="btn sm" data-go="words" ${due ? '' : 'disabled'}>Review now</button></div>
        <div class="panel"><h3>Your streak</h3><div class="bigstat">${D.streak.count && P.streakAlive() ? D.streak.count : 0}</div><div class="muted" style="font-size:14px">${D.streak.count && P.streakAlive() ? `${D.streak.count === 1 ? 'day' : 'days in a row'}. Practise anything each day to keep it going.` : 'Do a lesson, a drill or a few hands today to start one.'}</div></div>
      </div>
    </div>`;
    $$('[data-go]', view).forEach(b => b.onclick = e => { e.preventDefault(); U.go(b.dataset.go); });
    const rt = view.querySelector('#resumeTable'); if (rt) rt.onclick = () => { U.go('play'); PK.Play.resume(); U.render(); };   // straight back to the table, no extra Continue
  }

  U.route('home', render);
  PK.Path = { state };
})();
