/* Home / table setup: pick opponents, see today's goals, continue a saved game. */
(function () {
  const PK = window.PK;
  const U = PK.UI, S = PK.Settings, P = PK.Progress, CU = PK.Curriculum;
  const ARCH = PK.Personas.ARCHETYPES;
  const { $, $$, esc, icon } = U;

  const DEF = { n: 5, mix: 'mix', types: ['shark', 'station', 'rock', 'maniac', 'newbie', 'lag', 'trapper', 'random'], stack: 200, mode: 'cash', brain: 'builtin', hideTypes: true, aggro: 3, skill: 'regulars' };
  // how much help at the table: training wheels only when chosen; Real table turns everything off for the session
  const helpMode = () => S.get('help') === 'real' ? 'real' : (S.get('confirmMistakes') || S.get('pauseOnMistakes')) ? 'full' : 'coach';
  const HELP = {
    full: 'The coach, plus two training wheels: an “are you sure?” before a clear blunder, and a pause after each costly decision so you read why.',
    coach: 'The coach explains your hand and its play when you look. No warnings, no pauses.',
    real: 'No coach, no hand names, no odds on the buttons, no player stats, no warnings: like a real game. Every decision is still graded, and your review shows how you did.'
  };

  function render(view, saved) {
    const st = Object.assign({}, DEF, S.get('lastSetup') || {}, { hideTypes: S.get('hideTypes') });
    const D = P.data, stage = P.stage();
    const first = D.counters.hands === 0;
    const name = S.get('playerName');
    const llm = PK.LLM.mode();
    const nextLesson = (PK.LESSONS || []).find(l => !(D.lessons[l.id] && D.lessons[l.id].done));
    const due = P.dueTerms(99).length;
    const ws = P.wordStats();

    view.innerHTML = `<div class="page">
      <div class="setup-hero">
        <div>
          <div class="chip-tag" style="margin-bottom:14px">${icon('sparkle').replace('<svg', '<svg width="13" height="13"')} ${(() => { const ps = PK.Path && PK.Path.state(); const n = ps && ps.nextStage ? ps.nextStage.n : stage; return `Your path · stage ${n} of 5`; })()}</div>
          <h1>${first ? 'Take a seat.' : `Welcome back${name && name !== 'You' ? ', ' + esc(name) : ''}.`}</h1>
          <p class="lede">${first ? 'You don\'t need to know anything yet. Chip, your coach, explains every decision as it comes up and teaches new words one at a time.' : `You've played ${U.fmt(D.counters.hands)} hands and learned ${ws.learned} words. ${due ? `${due} word${due === 1 ? ' is' : 's are'} ready for review.` : 'No words are due for review.'}`}</p>
          ${saved ? `<div class="panel" style="margin-bottom:18px;display:flex;gap:14px;align-items:center;flex-wrap:wrap">
              <div style="flex:1;min-width:200px"><h3 style="margin:0">Your game is waiting</h3><div class="muted" style="font-size:14px">${saved.session.hands} hands played · ${U.fmt(saved.g.players[0].stack)} chips · ${saved.g.players.length - 1} opponents</div></div>
              <button class="btn ghost" id="endSaved">End & review</button><button class="btn primary" id="contSaved">Continue ${icon('arrow').replace('<svg', '<svg width="16" height="16"')}</button></div>` : ''}
          <div class="opt-group"><label>How many opponents?</label>
            <div class="row"><div class="stepper"><button id="nMinus" aria-label="Fewer">${icon('minus').replace('<svg', '<svg width="16" height="16"')}</button><span id="nVal" class="num">${st.n}</span><button id="nPlus" aria-label="More">${icon('plus').replace('<svg', '<svg width="16" height="16"')}</button></div>
            <span class="faint" id="nHint" style="font-size:13px"></span></div>
            <div class="row" style="gap:10px;margin-top:10px;flex-wrap:wrap"><span style="font-size:13.5px;color:var(--ink-2)">The table you'll play in real life:</span><div class="seg" id="sizeSeg"><button data-v="6">6 seats (online)</button><button data-v="9">9 seats (casino or home)</button></div></div>
            <div class="faint" id="sizeHint" style="font-size:12.5px;margin-top:6px"></div></div>
          <div class="opt-group"><label>How good are the players?</label>
            <div class="seg" id="skillSeg">${PK.Personas.SKILL.map(k => `<button data-v="${k.id}">${esc(k.label)}</button>`).join('')}</div>
            <div class="faint" id="skillHint" style="font-size:13px;margin-top:6px"></div></div>
          <div class="opt-group"><label>Help while you play</label>
            <div class="seg" id="helpSeg"><button data-v="full">Coach + training wheels</button><button data-v="coach">Coach</button><button data-v="real">Real table</button></div>
            <div class="faint" id="helpHint" style="font-size:13px;margin-top:6px"></div></div>
          <div class="opt-group"><label for="aggro">How aggressive is the table?</label>
            <div class="aggro"><input type="range" id="aggro" min="1" max="5" step="1" value="${st.aggro}" aria-describedby="aggroHint">
              <div class="aggro-ticks">${PK.Personas.AGGRO.map(l => `<button type="button" data-lv="${l.id}">${l.label}</button>`).join('')}</div></div>
            <div class="faint" id="aggroHint" style="font-size:13px;margin-top:6px"></div></div>
          <details id="more" ${S.get('setupOpen') ? 'open' : ''} style="margin-bottom:18px"><summary style="cursor:pointer;font-weight:600;color:var(--ink-2);margin-bottom:12px">More table options</summary>
            <div class="opt-group"><label>Who's at the table?</label>
              <div class="seg" id="mixSeg"><button data-v="mix">A random mix</button><button data-v="pick">Let me choose</button></div>
              <div class="typepick" id="typePick" style="margin-top:8px"></div></div>
            <div class="opt-group"><label>Opponents' playing styles</label>
              <div class="row" style="gap:12px"><button class="switch ${st.hideTypes ? 'on' : ''}" id="hideSw" aria-label="Hide styles"></button><span style="font-size:14px">${st.hideTypes ? '' : ''}<span id="hideLbl"></span></span></div></div>
            <div class="opt-group"><label>Game</label><div class="seg" id="modeSeg"><button data-v="cash">Cash game</button><button data-v="tournament">Tournament</button></div>
              <div class="faint" style="font-size:12.5px" id="modeHint"></div></div>
            <div class="opt-group"><label>Starting chips</label><div class="seg" id="stackSeg"><button data-v="100">50 big blinds</button><button data-v="200">100 big blinds</button><button data-v="400">200 big blinds</button></div>
              <div class="faint" style="font-size:12.5px">A big blind is the larger forced bet (2 chips here). 100 big blinds is standard. With fewer, players run out of chips to bet sooner, so hands have fewer big decisions.</div></div>
            <div class="opt-group"><label>Opponent brains</label><div class="seg" id="brainSeg"><button data-v="builtin">Built-in (instant, offline)</button><button data-v="ai" ${llm ? '' : 'disabled title="Add an API key in Settings"'}>AI (live characters)</button></div>
              <div class="faint" style="font-size:12.5px">${llm ? 'An AI plays each character in their own voice. A little slower, and it uses your API credits.' : 'To have an AI play the characters, add an Anthropic API key in Settings.'}</div></div>
          </details>
          <button class="btn primary lg" id="deal">Deal me in ${icon('arrow').replace('<svg', '<svg width="18" height="18"')}</button>
          ${first ? `<button class="btn ghost lg" id="lesson1" style="margin-left:6px">Or start with the first lesson (${((PK.LESSONS || []).find(l => l.id === 'how-a-hand-works') || { minutes: 6 }).minutes} min)</button>` : ''}
          <p class="faint" style="font-size:13.5px;margin-top:16px"><a href="#/home">Your path</a> always shows your next step.</p>
        </div>
        <div><div class="preview-table" id="prev"></div><p class="faint" style="text-align:center;font-size:13px;margin-top:22px" id="prevCap"></p></div>
      </div>
    </div>`;

    const state = st;
    const save = () => S.set('lastSetup', { n: state.n, mix: state.mix, types: state.types, stack: state.stack, mode: state.mode, brain: state.brain, aggro: state.aggro, skill: state.skill });
    const segs = () => {
      [['#mixSeg', 'mix'], ['#modeSeg', 'mode'], ['#stackSeg', 'stack'], ['#brainSeg', 'brain'], ['#skillSeg', 'skill']].forEach(([sel, k]) => $$(sel + ' button', view).forEach(b => b.classList.toggle('on', String(state[k]) === b.dataset.v)));
      const hm = helpMode(), rs = +S.get('realSize') || 0, seats = state.n + 1;
      $$('#helpSeg button', view).forEach(b => b.classList.toggle('on', b.dataset.v === hm));
      $('#helpHint', view).textContent = HELP[hm];
      $$('#sizeSeg button', view).forEach(b => b.classList.toggle('on', +b.dataset.v === rs));
      $('#sizeHint', view).textContent = !rs ? 'Which hands are worth playing changes with table size, so practice mostly at the size you will play.'
        : rs === seats ? `Practicing at ${rs} seats, the size you will play.`
        : `This table has ${seats} seats; you said you will play at ${rs}. ${seats < rs ? 'With fewer players, it is less likely that one of them holds a better hand, so more hands are worth playing here than there.' : 'With more players, it is likelier that one of them holds a strong hand, so fewer hands are worth playing here than there.'}`;
      $('#skillHint', view).textContent = PK.Personas.skill(state.skill).desc;
      $('#typePick', view).hidden = state.mix !== 'pick';
      $('#modeHint', view).textContent = state.mode === 'cash' ? 'Play as long as you like. Opponents who run out of chips buy back in.' : 'The blinds go up every 10 hands. The last player with chips wins.';
      $('#hideLbl', view).innerHTML = state.hideTypes ? '<b>Hidden</b>, like a real table. Guess each player\'s style from how they play; your review reveals who was who.' : '<b>Shown</b>: each player\'s style is labelled. Easier while you learn the types.';
      $('#nVal', view).textContent = state.n;
      { const A = PK.Personas.aggro(state.aggro); $('#aggro', view).value = A.id;
        $$('.aggro-ticks button', view).forEach(b => b.classList.toggle('on', +b.dataset.lv === A.id));
        $('#aggroHint', view).innerHTML = `<b>${esc(A.label)}</b>: ${esc(A.desc)}${state.mix === 'pick' ? ' You chose the players, so this only changes how often they raise and bet.' : ''}${saved ? ' Takes effect at your next new table.' : ''}`; }
      $('#nHint', view).textContent = state.n === 1 ? 'Heads-up: just you and one opponent' : state.n <= 3 ? 'Small table: with fewer opponents, it is less likely one holds a better hand, so more of your hands are worth playing' : state.n === 5 ? 'Six players in all: a good table to start at' : state.n >= 8 ? 'Full table: play fewer hands, because with more players it is likelier that one of them holds a strong hand' : '';
      typePick(); preview();
    };
    const typePick = () => {
      const box = $('#typePick', view); if (state.mix !== 'pick') return;
      box.innerHTML = Array.from({ length: state.n }, (_, i) => `<select data-i="${i}" aria-label="Opponent ${i + 1}"><option value="random">Seat ${i + 1}: anyone</option>${Object.values(ARCH).map(a => `<option value="${a.id}" ${state.types[i] === a.id ? 'selected' : ''}>${esc(a.label)} — ${esc(a.plain || a.style)}</option>`).join('')}</select>`).join('');
      $$('select', box).forEach(s => s.onchange = () => { state.types[+s.dataset.i] = s.value; save(); preview(); });
    };
    const preview = () => {
      const box = $('#prev', view); const n = state.n + 1;
      box.innerHTML = Array.from({ length: n }, (_, i) => {
        const ang = (90 + i * 360 / n) * Math.PI / 180;
        const x = 50 + 46 * Math.cos(ang), y = 50 + 44 * Math.sin(ang);
        const t = state.mix === 'pick' && i ? state.types[i - 1] : null;
        const A = t && ARCH[t];
        return `<div class="pseat" style="left:${x}%;top:${y}%;${i === 0 ? 'box-shadow:0 0 0 3px var(--accent), var(--shadow)' : ''}">${i === 0 ? U.avatar(S.get('playerName') || 'You', { me: true }) : (A && !state.hideTypes ? `<span style="width:100%;height:100%;display:grid;place-items:center;background:${A.color};color:#fff;font-size:10px;font-weight:700">${A.label.slice(0, 4)}</span>` : `<span style="width:100%;height:100%;display:grid;place-items:center;background:var(--card-2);color:var(--ink-3);font-weight:700">?</span>`)}</div>`;
      }).join('');
      $('#prevCap', view).textContent = `You + ${state.n} ${state.n === 1 ? 'opponent' : 'opponents'} · ${PK.Personas.skill(state.skill).label} · ${PK.Personas.aggro(state.aggro).label.toLowerCase()} table · ${state.mode === 'cash' ? 'cash game' : 'tournament'} · starting with ${state.stack / 2} big blinds`;
    };
    $('#nMinus', view).onclick = () => { state.n = Math.max(1, state.n - 1); save(); segs(); };
    $('#nPlus', view).onclick = () => { state.n = Math.min(8, state.n + 1); save(); segs(); };
    $$('#helpSeg button', view).forEach(b => b.onclick = () => { const v = b.dataset.v; S.set('help', v); if (v !== 'real') { S.set('confirmMistakes', v === 'full'); S.set('pauseOnMistakes', v === 'full'); } segs(); });
    $$('#sizeSeg button', view).forEach(b => b.onclick = () => { const v = +b.dataset.v; S.set('realSize', v); state.n = v - 1; save(); segs(); });
    [['#mixSeg', 'mix', String], ['#modeSeg', 'mode', String], ['#stackSeg', 'stack', Number], ['#brainSeg', 'brain', String], ['#skillSeg', 'skill', String]].forEach(([sel, k, cast]) =>
      $$(sel + ' button', view).forEach(b => b.onclick = () => { state[k] = cast(b.dataset.v); save(); segs(); }));
    $('#aggro', view).oninput = e => { state.aggro = +e.target.value; save(); segs(); };
    $$('.aggro-ticks button', view).forEach(b => b.onclick = () => { state.aggro = +b.dataset.lv; save(); segs(); });
    $('#hideSw', view).onclick = e => { state.hideTypes = !state.hideTypes; S.set('hideTypes', state.hideTypes); e.currentTarget.classList.toggle('on', state.hideTypes); segs(); };
    $('#more', view).ontoggle = e => S.set('setupOpen', e.currentTarget.open);
    if (!['builtin', 'ai'].includes(state.brain)) state.brain = 'builtin';
    if (state.brain === 'ai' && !llm) state.brain = 'builtin';
    segs();
    $('#deal', view).onclick = () => {
      if (saved) PK.Play.clearSaved();
      PK.Play.start({ n: state.n, types: state.mix === 'pick' ? state.types.slice(0, state.n) : 'mix', stack: state.stack, mode: state.mode, brain: state.brain, hideTypes: state.hideTypes, aggro: state.aggro, skill: state.skill, real: helpMode() === 'real' });
    };
    const l1 = $('#lesson1', view); if (l1) l1.onclick = () => U.go('lesson/how-a-hand-works');
    if (saved) {
      $('#contSaved', view).onclick = () => { PK.Play.resume(); U.render(); };
      $('#endSaved', view).onclick = () => { PK.Play.resume(); PK.Play.endSession(); };
    }
    $$('[data-go]', view).forEach(b => b.onclick = () => U.go(b.dataset.go));
    $$('[data-lesson]', view).forEach(b => b.onclick = () => U.go('lesson/' + b.dataset.lesson));
  }

  PK.Setup = { render };
})();
