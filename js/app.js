/* Boot: load progress, theme, celebrations, first-run welcome, router. */
(function () {
  const PK = window.PK;
  const U = PK.UI, P = PK.Progress, CU = PK.Curriculum, S = PK.Settings;
  const { esc, icon } = U;

  P.load();
  if (!S.get('look2')) { S.set('dark', 'dark'); S.set('theme', 'ultramarine'); S.set('look2', true); } // the charcoal + ultramarine redesign
  U.applyTheme();

  const SHOWS = {
    handName: 'Your hand\'s name and strength', strength: 'A strength meter', simpleAdvice: 'A suggested play, in plain words',
    position: 'Which seat you\'re in, and how many players still act after you', chart: 'Which starting hands to play from each seat',
    pairType: 'What kind of pair you have, and how good your side card is',
    outs: 'How many unseen cards would improve your hand', potOdds: 'How often a call has to win to pay for itself', rule24: 'A quick way to turn those cards into a percentage',
    equityRange: 'How often you win against the hands an opponent is likely to hold', ev: 'Whether a play wins or loses chips on average',
    texture: 'What the shared cards make possible for everyone', spr: 'How big your stack is compared with the pot', implied: 'Chips you can still win later if the card you need comes',
    reads: 'What each opponent tends to do, and how to beat it', hud: 'Each opponent\'s habits, as numbers'
  };
  const lessonTitle = id => { const l = (PK.LESSONS || []).find(x => x.id === id); return l ? l.title : id; };

  let sbQueued = false;
  const sidebarSoon = () => { if (sbQueued) return; sbQueued = true; requestAnimationFrame(() => { sbQueued = false; U.renderSidebar(); }); };

  P.on((type, d) => {
    if (type === 'xp') U.xpToast(d.n, d.reason);
    else if (type === 'level') {
      U.sound('level');
      const theme = CU.THEMES.find(t => t.level === d.level);
      U.modal(`<div style="text-align:center">${U.mascot('', 'happy').replace('<svg class=""', '<svg style="width:84px;height:84px"')}
        <div class="faint" style="font-weight:700;font-size:12.5px;margin-top:8px;letter-spacing:.04em">LEVEL ${d.level}</div><h2>${esc(d.rank)}</h2>
        <p class="muted">You levelled up.${theme ? ' New this level:' : ''}</p>
        ${theme ? `<div class="chip-tag" style="margin:3px">${icon('sparkle').replace('<svg', '<svg width="13" height="13"')} Theme: ${esc(theme.name)}</div>` : ''}
        <div class="row" style="justify-content:center;margin-top:18px">${theme ? `<button class="btn" data-close="theme">Try ${esc(theme.name)}</button>` : ''}<button class="btn primary" data-close="ok">Keep going</button></div></div>`, { confetti: true })
        .then(v => { if (v === 'theme' && theme) { S.set('theme', theme.id); U.applyTheme(); } });
    } else if (type === 'stage') {
      // a level opened the stage, but its lessons haven't been read yet
      const need = (CU.STAGE_NEEDS[d.n] || []).filter(id => !(P.data.lessons[id] && P.data.lessons[id].done));
      U.modal(`<div class="faint" style="font-weight:700;font-size:12.5px;letter-spacing:.04em">STAGE ${d.n} IS OPEN</div><h2>${esc(d.title)}</h2><p class="muted">${esc(d.blurb)}</p>
        <p>Read ${need.map(id => `the <b>${esc(lessonTitle(id))}</b> lesson`).join(' and ')}. Then the coach adds:</p>
        <ul style="margin:0 0 6px;padding-left:20px;display:grid;gap:4px">${d.shows.map(s => `<li>${esc(SHOWS[s] || s)}</li>`).join('')}</ul>
        <p class="faint" style="font-size:13px">Until then, it sticks to what you've already learned.</p>
        <div class="row" style="justify-content:flex-end;margin-top:14px"><button class="btn" data-close="later">Later</button><button class="btn primary" data-close="go">Start the lesson</button></div>`)
        .then(v => { if (v === 'go' && need[0]) U.go('lesson/' + need[0]); });
    } else if (type === 'stage-on') {
      U.modal(`<div class="faint" style="font-weight:700;font-size:12.5px;letter-spacing:.04em">STAGE ${d.n} IS ON</div><h2>${esc(d.title)}</h2><p class="muted">You've read this stage's lessons, so the coach now also shows:</p>
        <ul style="margin:0 0 6px;padding-left:20px;display:grid;gap:4px">${d.shows.map(s => `<li>${esc(SHOWS[s] || s)}</li>`).join('')}</ul>
        <p class="faint" style="font-size:13px">This stage's words start appearing at the table, one at a time.</p>
        <div class="row" style="justify-content:flex-end;margin-top:14px"><button class="btn primary" data-close="ok">Got it</button></div>`);
    } else if (type === 'achievement') {
      U.toast(`<span style="color:var(--accent)">${icon(d.icon).replace('<svg', '<svg width="22" height="22"')}</span><span><b>${esc(d.title)}</b><br><span class="muted" style="font-size:12.5px">${esc(d.desc)}</span></span>`, 4600);
      U.sound('right');
    } else if (type === 'goal') {
      U.toast(`<span style="color:var(--great)">${icon('check').replace('<svg', '<svg width="20" height="20"')}</span><span><b>Daily goal done</b> · ${esc(d.label)}</span>`, 4000);
    } else if (type === 'streak' && d.count > 1) {
      U.toast(`<span style="color:#e0603f">${icon('flame').replace('<svg', '<svg width="20" height="20"')}</span><span><b>${d.count}-day streak</b></span>`, 3600);
    } else if (type === 'reset') U.render();
    sidebarSoon();
  });


  function welcome() {
    if (P.data.seenTips.welcome) return;
    P.data.seenTips.welcome = Date.now(); P.save();
    U.modal(`<div class="row" style="gap:14px;align-items:center;flex-wrap:nowrap">${U.mascot('', 'happy').replace('<svg class=""', '<svg style="width:64px;height:64px;flex:none"')}<div><div class="faint" style="font-weight:700;font-size:12.5px;letter-spacing:.04em">WELCOME · I'M CHIP, YOUR COACH</div><h2 style="margin:0">Poker looks like luck. Over many hands, a few ideas decide who wins.</h2></div></div>
      <div style="display:grid;gap:12px;margin:18px 0">
        <div class="muted" style="font-size:15px">You'll learn them in five stages. Each one works the same way:</div>
        <div class="row" style="gap:12px;flex-wrap:nowrap;align-items:flex-start"><span class="pn">1</span><div><b>Learn one idea</b><div class="muted" style="font-size:14px">A short lesson: 6 to 10 minutes.</div></div></div>
        <div class="row" style="gap:12px;flex-wrap:nowrap;align-items:flex-start"><span class="pn">2</span><div><b>Use it at the table</b><div class="muted" style="font-size:14px">Play real hands against opponents with their own styles. On every turn, I tell you what to do and why.</div></div></div>
        <div class="row" style="gap:12px;flex-wrap:nowrap;align-items:flex-start"><span class="pn">3</span><div><b>Review and practise</b><div class="muted" style="font-size:14px">After each session, an honest review shows what cost you chips. Quick drills practise those situations.</div></div></div>
        <div class="muted" style="font-size:14px">The aim is to play a whole session without the coach and still make good decisions. “Your path”, in the sidebar, always shows your next step.</div>
      </div>
      <p class="faint" style="font-size:13px">Your progress is saved on this Mac, in this browser.</p>
      <div class="row" style="justify-content:flex-end;margin-top:8px"><button class="btn ghost" data-close="path">Show me the whole path</button><button class="btn primary" data-close="lesson">Start step 1: How a hand works</button></div>`, { locked: true })
      .then(v => { U.go(v === 'lesson' ? 'lesson/how-a-hand-works' : 'home'); });
  }

  document.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b && !b.onclick) U.go(b.dataset.go); });
  if (!location.hash) history.replaceState(null, '', '#/home');
  U.render();
  welcome();
})();
