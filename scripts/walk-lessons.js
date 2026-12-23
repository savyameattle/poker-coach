/* Screen walker: steps through every screen of every step-by-step lesson and reports layout problems.
   Run it in the browser console with the app open (any page):
     const s = document.createElement('script'); s.src = 'scripts/walk-lessons.js'; document.head.appendChild(s);
   then read window.__walk when window.__walk.done is true. Try it at desktop width and again at phone width (375px).
   It answers each question correctly, checks the screen before and after, and never presses Finish.
   Saved progress is put back exactly as it was afterwards.
   Flags: text cut off inside its box, bars too narrow for their label, anything wider than the page or the lesson card,
   a picture that drew nothing, a screen with a picture but no explanation, and console errors. */
(async function () {
  const PK = window.PK, out = window.__walk = { done: false, width: innerWidth, screens: 0, issues: [], errors: [] };
  const saved = {}; for (let k = 0; k < localStorage.length; k++) { const key = localStorage.key(k); saved[key] = localStorage.getItem(key); }
  const wait = ms => new Promise(r => setTimeout(r, ms));
  // draw end states straight away, as with reduced motion, so nothing is measured mid-animation
  const mm = window.matchMedia; window.matchMedia = q => /reduce/.test(q) ? { matches: true, addEventListener() {}, removeEventListener() {} } : mm.call(window, q);
  const ce = console.error; console.error = (...a) => { out.errors.push(a.map(String).join(' ').slice(0, 300)); ce.apply(console, a); };
  const onErr = e => out.errors.push(String(e.message || e).slice(0, 300)); window.addEventListener('error', onErr);
  const vis = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; };
  function check(at, s, phase) {
    const add = (kind, el, extra) => out.issues.push({ at, phase, kind, el: el ? (el.className || el.tagName).toString().slice(0, 60) : '', text: el ? (el.textContent || '').trim().slice(0, 70) : '', extra: extra || '' });
    const card = document.querySelector('.lx-card'); if (!card) { add('no lesson card'); return; }
    if (document.documentElement.scrollWidth > innerWidth + 1) add('page wider than window', null, `${document.documentElement.scrollWidth} > ${innerWidth}`);
    const cr = card.getBoundingClientRect();
    card.querySelectorAll('*').forEach(el => {
      if (!vis(el)) return;
      const cs = getComputedStyle(el), r = el.getBoundingClientRect();
      if (cs.position !== 'absolute' && cs.position !== 'fixed' && (r.right > cr.right + 2 || r.left < cr.left - 2)) add('sticks out of the card', el, `${Math.round(r.left)}–${Math.round(r.right)} vs ${Math.round(cr.left)}–${Math.round(cr.right)}`);
      if (/hidden|clip/.test(cs.overflowX) && el.scrollWidth > el.clientWidth + 2 && el.textContent.trim()) add('text cut off', el, `${el.scrollWidth} > ${el.clientWidth}`);
    });
    // a label inside a bar segment must fit the segment
    card.querySelectorAll('.vs-bar i, .br-bar i, .sp-bar i, .pb-blk').forEach(seg => {
      if (!vis(seg)) return;
      const w = seg.getBoundingClientRect().width;
      seg.querySelectorAll('b, em, span').forEach(t => { if (vis(t) && t.textContent.trim() && t.getBoundingClientRect().width > w + 2) add('bar too narrow for its label', t, `${Math.round(t.getBoundingClientRect().width)} > ${Math.round(w)}`); });
      if (w > 0 && w < 6) add('bar squashed', seg, `${Math.round(w)}px`);
    });
    const o = s.try && phase === 'answered' && s.try.reveal ? Object.assign({}, s, s.try.reveal) : s;
    const v = card.querySelector('.lx-vis');
    if (o.v && v && !v.innerHTML.trim()) add('picture drew nothing', null, o.v);
    if (s.v && !s.body && !s.try) add('picture with no explanation');
  }
  try {
    for (const l of PK.LESSONS || []) {
      const steps = PK.STEPS && PK.STEPS[l.id]; if (!steps) continue;
      location.hash = '#/lesson/' + l.id; await wait(500);
      for (let i = 0; i < steps.length; i++) {
        const s = steps[i], at = `${l.id} #${i + 1}`; await wait(160);
        out.screens++;
        check(at, s, 'shown');
        if (s.try) {
          if (s.try.tap) {
            const seat = [...document.querySelectorAll('.lx-vis .sc-seat')].find(el => (el.querySelector('.sc-ava b') || {}).textContent === s.try.answer);
            if (seat) seat.click(); else out.issues.push({ at, kind: 'tap answer seat not found', extra: s.try.answer });
          } else {
            const b = document.querySelector(`.lx-opts button[data-k="${s.try.answer}"]`);
            if (b) b.click(); else out.issues.push({ at, kind: 'answer button not found' });
          }
          await wait(200);
          check(at, s, 'answered');
        }
        if (i < steps.length - 1) { const n = document.querySelector('#lx-next'); if (n.disabled) out.issues.push({ at, kind: 'Next stayed disabled' }); n.click(); }
      }
    }
  } catch (e) { out.errors.push('walker: ' + e.message); }
  window.matchMedia = mm; console.error = ce; window.removeEventListener('error', onErr);
  localStorage.clear(); Object.entries(saved).forEach(([k, v]) => localStorage.setItem(k, v));
  out.done = true;
})();
