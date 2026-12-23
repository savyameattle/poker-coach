/* Your path — the front door. Answers three questions: where am I, what do I do next, and where is this going?
   The plan is always the same loop: learn one idea → use it at the table → review and practice. */
(function () {
  const PK = window.PK;
  const U = PK.UI, P = PK.Progress, CU = PK.Curriculum, S = PK.Settings;
  const { $$, esc, icon } = U;

  const lessonById = id => (PK.LESSONS || []).find(l => l.id === id);
  const drillById = id => (PK.Drills || []).find(d => d.id === id);
  const hasTable = () => !!(PK.Play && (PK.Play.live() || PK.Play.savedGame()));
  // what the decision score is and what earns each grade (thresholds from the coach's grading scale)
  const SCORE_WHY = 'The decision score is the average of your points per decision. Playing what the coach would play scores 100. A play that loses compared with that scores by how much of the pot it gives up: under 3% scores 85, 3 to 8% scores 50, 8 to 18% scores 15, and more than 18% scores 0. So a session of only good decisions scores 85%, and one decision in ten that scores 0 brings it down to about 76%.';

  // One step's status: what it is, how far along, and where its button goes.
  function stepInfo(st, step) {
    const D = P.data, cur = P.learned();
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
        return { kind: 'Practice', label: `Drill: ${d ? d.title : step.id}`, sub: d ? `${d.desc} Get ${step.n} right.` : '', have: Math.min(r, step.n), need: step.n,
          done: r >= step.n, go: 'drills/' + step.id, cta: 'Start the drill', blocked: locked, lockNote: locked ? `Opens once you've read ${need.map(id => `"${PK.DrillsInfo.lessonTitle(id)}"`).join(' and ')}` : '' };
      }
      case 'words': {
        const have = st.terms.filter(t => P.termKnown(t)).length, due = P.dueTerms(99).length;
        return { kind: 'Practice', label: `Learn ${step.n} of this stage's words`, sub: 'With the coach on, you meet up to one new word per hand. Review each when it comes due, so it sticks.',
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
    const cur = P.learned();
    const stages = CU.PATH.map(p => {
      const st = CU.STAGES[p.stage - 1];
      const steps = p.steps.map(s => stepInfo(st, s)).filter(Boolean);
      return { n: st.n, title: st.title, unlock: st.unlock, outcome: p.outcome, steps, unlocked: st.n <= cur + 1,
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
      const need = locked ? (CU.STAGE_NEEDS[locked.n - 1] || []).find(id => !P.lessonRead(id)) : null;
      if (need) { const l = lessonById(need); next = { kind: 'Learn', label: l ? l.title : need, sub: `Read it to open stage ${locked.n}: ${locked.title.toLowerCase()}.`, go: 'lesson/' + need, cta: 'Start the lesson' }; }
      else if (!grad.done) next = { kind: 'Graduate', label: 'Graduation: a session on your own',
        sub: `Turn off Live coach in Settings before you start a new table, then play ${grad.hands}+ hands in that session with a decision score of ${Math.round(grad.acc * 100)}% or more.`, go: 'play', cta: 'Go to the table' };
      else next = { kind: 'Keep practicing', label: 'You finished the path', sub: 'Try the Tough and Wild tables, and keep your words fresh.', go: 'play', cta: 'Go to the table' };
    }
    return { stages, cur, next, nextStage, grad };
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
        <div class="ph"><div class="faint eyebrow">STAGE ${st.n}${!st.unlocked ? ` · OPENS AFTER STAGE ${st.n - 1}'S LESSONS` : st.done ? ' · DONE' : isCur ? ' · YOU ARE HERE' : ''}</div>
          <div class="pt">${esc(st.title)}</div>
          <div class="muted" style="font-size:14px">You'll be able to: ${esc(st.outcome.charAt(0).toLowerCase() + st.outcome.slice(1))}</div></div>
        <span class="pcount num">${st.doneCount}/${st.steps.length}</span>
      </summary>
      <ol class="steps">${st.steps.map(s => stepRow(s, S0.next === s, st.unlocked)).join('')}</ol>
    </details>`;
  }

  function render(view) {
    const D = P.data, S0 = state();
    const first = D.counters.hands === 0 && !Object.keys(D.lessons).length;
    const n = S0.next, due = P.dueTerms(99).length, ws = P.wordStats();
    const sv = PK.Play && PK.Play.savedGame();
    const grad = S0.grad;
    view.innerHTML = `<div class="page home">
      <section class="hero-path">
        <div>
          <div class="chip-tag" style="margin-bottom:14px">${icon('map').replace('<svg', '<svg width="13" height="13"')} Your path · stage ${S0.nextStage ? S0.nextStage.n : S0.cur} of ${CU.STAGES.length}</div>
          <h1>${first ? 'Learn Hold\'em properly, one idea at a time.' : 'Welcome back. Here\'s your next step.'}</h1>
          <p class="lede">${first
            ? 'Any one hand is mostly luck. Over hundreds of hands the luck evens out, and the player who makes better decisions ends up with the chips. You\'ll learn the ideas behind those decisions one at a time, and use each at the table straight away.'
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
        </aside>
      </section>

      ${first ? `<h2>How it works</h2>
      <div class="plan3">
        <div><span class="pn">1</span><b>Learn one idea</b><p>A 3-minute lesson you watch and tap through.</p></div>
        <div><span class="pn">2</span><b>Use it at the table</b><p>Play real hands. On every turn, Chip says what to do and why.</p></div>
        <div><span class="pn">3</span><b>Review and practice</b><p>After each session, the review shows which decisions cost you chips. Short drills practice those situations.</p></div>
      </div>
      <p class="faint" style="font-size:13.5px;margin-top:10px">Each stage is a few short lessons and a lot of playing. Reading a stage's lessons switches it on and opens the next one, so the coach never uses an idea you haven't been taught.</p>` : `<details class="howworks"><summary>How the path works</summary>
      <div class="plan3">
        <div><span class="pn">1</span><b>Learn one idea</b><p>A 3-minute lesson you watch and tap through.</p></div>
        <div><span class="pn">2</span><b>Use it at the table</b><p>Play real hands. On every turn, Chip says what to do and why.</p></div>
        <div><span class="pn">3</span><b>Review and practice</b><p>After each session, the review shows which decisions cost you chips. Short drills practice those situations.</p></div>
      </div>
      <p class="faint" style="font-size:13.5px;margin-top:10px">Each stage is a few short lessons and a lot of playing. Reading a stage's lessons switches it on and opens the next one, so the coach never uses an idea you haven't been taught.</p></details>`}

      <h2>The roadmap</h2>
      <div class="path">
        ${S0.stages.map(st => stageHTML(st, S0)).join('')}
        <div class="pstage grad ${grad.done ? 'done' : ''}"><div class="gsum">
          <span class="pnum">${grad.done ? icon('check') : icon('crown')}</span>
          <div class="ph"><div class="faint eyebrow">THE GOAL</div><div class="pt">${esc(grad.title)}</div>
            <div class="muted" style="font-size:14px">${esc(grad.outcome)} The bar: ${grad.hands}+ hands in one session, with a decision score of ${Math.round(grad.acc * 100)}% or more. ${SCORE_WHY}${grad.best ? ` Your best so far: ${Math.round((grad.best.accuracy || 0) * 100)}%.` : ''}</div></div>
        </div></div>
      </div>

      <h2>Words</h2>
      <div style="max-width:440px">
        <div class="panel"><h3>Word review</h3><div class="bigstat">${due}</div><div class="muted" style="font-size:14px;margin-bottom:12px">${due ? `${due === 1 ? 'word is' : 'words are'} due. Reviewing just before you'd forget is what makes words stick.` : ws.learned ? 'All caught up. Each word comes back just before you\'d forget it.' : 'No words yet. With the coach on, you meet them at the table.'}</div>
          <button class="btn sm" data-go="words" ${due ? '' : 'disabled'}>Review now</button></div>
      </div>
    </div>`;
    $$('[data-go]', view).forEach(b => b.onclick = e => { e.preventDefault(); U.go(b.dataset.go); });
    const rt = view.querySelector('#resumeTable'); if (rt) rt.onclick = () => { U.go('play'); PK.Play.resume(); U.render(); };   // straight back to the table, no extra Continue
  }

  U.route('home', render);
  PK.Path = { state };
})();
