/* UI foundation: DOM helpers, cards, avatars, icons, inline markup, glossary popovers, toasts, modals, router, sidebar, themes, sound. */
(function () {
  const PK = window.PK;
  const C = PK.Cards, CU = PK.Curriculum;

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const pct = (x, d = 0) => x == null || isNaN(x) ? '—' : `${(x * 100).toFixed(d)}%`;
  const fmt = n => Math.round(n).toLocaleString();
  function el(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }

  // ---------- glossary ----------
  const GL = {};
  (PK.GLOSSARY || []).forEach(g => GL[g.id] = g);

  // ---------- cards ----------
  const SUIT_CH = ['c', 'd', 'h', 's'];
  function cardHTML(c, cls = '') {
    if (c == null || c < 0) return `<div class="card back ${cls}"></div>`;
    const r = C.rankOf(c), s = C.suitOf(c);
    const rk = r === 8 ? '10' : PK.RANKS[r];
    const red = s === 1 || s === 2;
    const sym = PK.SUIT_SYM[s];
    return `<div class="card ${SUIT_CH[s]} ${red ? 'red' : ''} ${cls}" aria-label="${esc(C.pretty ? C.pretty(c) : rk + sym)}"><span class="r">${rk}</span><span class="s">${sym}</span><span class="pip">${sym}</span></div>`;
  }
  function miniCard(c) {
    const r = C.rankOf(c), s = C.suitOf(c);
    const rk = r === 8 ? '10' : PK.RANKS[r];
    return `<span class="mini ${SUIT_CH[s]} ${s === 1 || s === 2 ? 'red' : ''}">${rk}${PK.SUIT_SYM[s]}</span>`;
  }
  const minis = cards => (cards || []).map(miniCard).join(' ');

  // ---------- inline markup: [[term|text]] and {As} ----------
  function md(str) {
    if (str == null) return '';
    return String(str)
      .replace(/\[\[([a-z0-9-]+)(?:\|([^\]]+))?\]\]/g, (m, id, text, at, all) => {
        const g = GL[id];
        let label = text || (g ? g.term : id);
        // a bare link mid-sentence shows the term in lower case ("only preflop", not "only Preflop"); acronyms and names stay
        if (!text && g && /^[A-Z][a-z]/.test(label)) { const before = all.slice(0, at).replace(/\s+$/, ''); if (before && !/[.!?:>"“(]$/.test(before)) label = label.charAt(0).toLowerCase() + label.slice(1); }
        if (!g) return label;
        const isNew = !PK.Progress.termKnown(id);
        return `<button class="term${isNew ? ' new' : ''}" data-term="${id}" type="button">${label}</button>`;
      })
      .replace(/\{([2-9TJQKA])([shdc])\}/g, (m, r, s) => miniCard(C.parse(r + s)));
  }

  // ---------- avatars (generated from the name; never from the hidden player type) ----------
  const SKIN = ['#f6d3b3', '#e8b48f', '#c98d63', '#9c6644', '#6f4a33', '#f1c7a2'];
  const HAIR = ['#2b2118', '#5a3b22', '#a5672b', '#d9a441', '#7b7b86', '#151515', '#8e3b2e', '#e7e1d8'];
  function avatar(name, opts = {}) {
    const h = PK.Personas.hash(name || '?');
    const rnd = PK.Personas.seeded(h);
    const hue = Math.floor(rnd() * 360);
    const bg1 = `hsl(${hue} 26% 74%)`, bg2 = `hsl(${(hue + 40) % 360} 28% 60%)`; // muted, so faces sit quietly on charcoal
    const shirt = `hsl(${(hue + 180) % 360} 30% ${opts.me ? 34 : 42}%)`;
    const skin = SKIN[Math.floor(rnd() * SKIN.length)];
    const hair = HAIR[Math.floor(rnd() * HAIR.length)];
    const style = Math.floor(rnd() * 6), glasses = rnd() < 0.28, smile = rnd(), brows = rnd() < 0.5;
    const id = 'a' + h.toString(36);
    const hairs = [
      `<path d="M17 27c0-9 6-14 15-14s15 5 15 14c-2-4-6-7-15-7s-13 3-15 7z" fill="${hair}"/>`,
      `<path d="M16 30c-1-11 6-18 16-18s17 7 16 18c-1-3-3-6-5-7-3 3-9 4-15 3-5 0-9-1-10-3-1 2-2 4-2 7z" fill="${hair}"/>`,
      `<path d="M15 34c-2-13 5-22 17-22s19 9 17 22c-1-6-3-9-5-10l-1 18h4c2-4 3-9 2-14" fill="${hair}"/><path d="M15 34c-1 5 0 10 2 14h4l-1-18c-2 1-4 3-5 4z" fill="${hair}"/>`,
      `<path d="M18 22c2-6 8-9 14-9s12 3 14 9c-5-2-9-2-14-2s-9 0-14 2z" fill="${hair}"/>`,
      `<circle cx="32" cy="22" r="13" fill="${hair}"/><circle cx="20" cy="26" r="6" fill="${hair}"/><circle cx="44" cy="26" r="6" fill="${hair}"/>`,
      `<path d="M17 28c0-10 7-15 15-15 9 0 15 5 15 15 0 0-4-8-15-8s-15 8-15 8z" fill="${hair}"/><rect x="18" y="13" width="28" height="5" rx="2.5" fill="${shirt}"/><rect x="14" y="17" width="36" height="3" rx="1.5" fill="${shirt}"/>`
    ];
    const mouth = smile < 0.33 ? `<path d="M27 38q5 4 10 0" stroke="#5a2e22" stroke-width="1.8" fill="none" stroke-linecap="round"/>`
      : smile < 0.66 ? `<path d="M28 39h8" stroke="#5a2e22" stroke-width="1.8" stroke-linecap="round"/>`
        : `<path d="M27 37q5 6 10 0z" fill="#7a3324"/>`;
    return `<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${bg1}"/><stop offset="1" stop-color="${bg2}"/></linearGradient></defs>
      <rect width="64" height="64" fill="url(#${id})"/>
      <path d="M10 64c2-12 11-18 22-18s20 6 22 18z" fill="${shirt}"/>
      <rect x="28" y="40" width="8" height="8" rx="3" fill="${skin}"/>
      <ellipse cx="32" cy="30" rx="12" ry="13.5" fill="${skin}"/>
      ${hairs[style]}
      <circle cx="27.5" cy="31" r="1.6" fill="#2a1d17"/><circle cx="36.5" cy="31" r="1.6" fill="#2a1d17"/>
      ${brows ? `<path d="M25 27.5h5M34 27.5h5" stroke="${hair}" stroke-width="1.6" stroke-linecap="round"/>` : ''}
      ${glasses ? `<g fill="none" stroke="#222" stroke-width="1.3"><circle cx="27.5" cy="31" r="3.8"/><circle cx="36.5" cy="31" r="3.8"/><path d="M31.3 31h1.4"/></g>` : ''}
      ${mouth}
    </svg>`;
  }

  // ---------- icons ----------
  const I = {
    play: '<path d="M12 3c3 4 7 6 7 10a4 4 0 0 1-6.5 3.1L13.5 21h-3l1-4.9A4 4 0 0 1 5 13c0-4 4-6 7-10z"/>',
    learn: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/>',
    words: '<rect x="3" y="6" width="13" height="15" rx="2"/><path d="M8 3h11a2 2 0 0 1 2 2v13"/><path d="M7 11h5M7 15h3"/>',
    drills: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    profile: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.5 4.5-7 8-7s7 2.5 8 7"/>',
    history: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    flame: '<path d="M12 22c4 0 7-3 7-7 0-5-4-7-5-11-2 2-3 4-3 6-1-1-2-2-2-4-2 2-4 5-4 9 0 4 3 7 7 7z"/>',
    check: '<path d="M5 12.5 10 17l9-10"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
    chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
    log: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><circle cx="17" cy="9" r="2.8"/><path d="M17.5 14.5c2.2.3 3.7 2 4.2 4.5"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
    pause: '<path d="M9 5v14M15 5v14"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    cards: '<rect x="3" y="5" width="11" height="15" rx="2" transform="rotate(-8 8 12)"/><rect x="10" y="4" width="11" height="15" rx="2" transform="rotate(8 15 12)"/>',
    chip: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><path d="M12 3v4.5M12 16.5V21M3 12h4.5M16.5 12H21"/>',
    mask: '<path d="M3 8c3-2 15-2 18 0 0 6-3 10-9 10S3 14 3 8z"/><path d="M8 11h2M14 11h2"/>',
    shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/>',
    stairs: '<path d="M3 20h5v-5h5v-5h5V5h3"/>',
    stack: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v4c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 10v4c0 1.7 3.1 3 7 3s7-1.3 7-3v-4M5 14v4c0 1.7 3.1 3 7 3s7-1.3 7-3v-4"/>',
    suit: '<path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z"/>',
    hundred: '<path d="M4 8v8M8 8h4v8H8zM15 8h4v8h-4z"/>',
    book: '<path d="M2 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H2zM22 4h-7a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h8z"/>',
    star: '<path d="m12 3 2.8 5.8 6.2.9-4.5 4.4 1 6.2L12 17.4 6.5 20.3l1-6.2L3 9.7l6.2-.9z"/>',
    cap: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5M22 9v6"/>',
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    crown: '<path d="M3 18h18M4 8l4 4 4-7 4 7 4-4-2 10H6z"/>',
    sound: '<path d="M11 5 6 9H3v6h3l5 4zM16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
    upload: '<path d="M12 21V9M7 14l5-5 5 5M4 3h16"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>',
    replay: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    map: '<path d="M9 4 3 6.5v13.5L9 17.5l6 2.5 6-2.5V4l-6 2.5z"/><path d="M9 4v13.5M15 6.5V20"/>',
    sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>'
  };
  const icon = (n, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n] || ''}</svg>`;

  // Coach mascot: "Chip", an original little poker chip with a face
  function mascot(cls = 'mascot', mood = 'happy') {
    const mouth = mood === 'oh' ? '<ellipse cx="32" cy="38" rx="3" ry="3.6" fill="#1a1a1f"/>' : mood === 'hmm' ? '<path d="M27 38h10" stroke="#1a1a1f" stroke-width="2.4" stroke-linecap="round"/>' : '<path d="M26 36q6 6 12 0" stroke="#1a1a1f" stroke-width="2.6" fill="none" stroke-linecap="round"/>';
    return `<svg class="${cls}" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29" fill="var(--accent)"/>
      <g fill="#fff" opacity=".95"><rect x="29" y="3" width="6" height="9" rx="2"/><rect x="29" y="52" width="6" height="9" rx="2"/><rect x="3" y="29" width="9" height="6" rx="2"/><rect x="52" y="29" width="9" height="6" rx="2"/>
      <rect x="8.5" y="12" width="8" height="6" rx="2" transform="rotate(45 12.5 15)"/><rect x="47.5" y="46" width="8" height="6" rx="2" transform="rotate(45 51.5 49)"/><rect x="47.5" y="12" width="8" height="6" rx="2" transform="rotate(-45 51.5 15)"/><rect x="8.5" y="46" width="8" height="6" rx="2" transform="rotate(-45 12.5 49)"/></g>
      <circle cx="32" cy="32" r="19" fill="#fff"/><circle cx="25.5" cy="29" r="2.8" fill="#1a1a1f"/><circle cx="38.5" cy="29" r="2.8" fill="#1a1a1f"/>
      <circle cx="22" cy="35" r="2.6" fill="#ff9aa2" opacity=".6"/><circle cx="42" cy="35" r="2.6" fill="#ff9aa2" opacity=".6"/>${mouth}</svg>`;
  }

  function ring(frac, size = 46, stroke = 4, color = 'var(--accent)') {
    const r = (size - stroke) / 2, c = 2 * Math.PI * r;
    return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="transform:rotate(-90deg)"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--line-2)" stroke-width="${stroke}"/>
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - Math.max(0, Math.min(1, frac)))}" style="transition:stroke-dashoffset .8s var(--ease)"/></svg>`;
  }

  // ---------- glossary popover ----------
  let popEl = null;
  function closePop() { if (popEl) { popEl.remove(); popEl = null; } }
  function showTerm(id, anchor) {
    const g = GL[id]; if (!g) return;
    closePop();
    const isNew = PK.Progress.introduce(id);
    const related = (g.related || []).filter(r => GL[r]).slice(0, 4);
    popEl = el(`<div class="pop" role="dialog" aria-label="${esc(g.term)}">
      <div class="t">${esc(g.term)}</div>
      <div>${esc(g.short)}</div>
      ${g.long ? `<div class="muted" style="margin-top:6px;font-size:13px">${esc(g.long)}</div>` : ''}
      ${g.example ? `<div class="ex"><b>Example.</b> ${esc(g.example)}</div>` : ''}
      ${related.length ? `<div class="row" style="margin-top:10px;gap:6px">${related.map(r => `<button class="chip-tag term-link" data-term="${r}" style="border:0;cursor:pointer">${esc(GL[r].term)}</button>`).join('')}</div>` : ''}
      ${isNew ? `<div style="margin-top:10px;font-size:12px;color:var(--accent);font-weight:650">${icon('sparkle', '').replace('<svg', '<svg width="13" height="13" style="vertical-align:-2px"')} Added to your words</div>` : ''}
    </div>`);
    document.body.appendChild(popEl);
    const r = anchor.getBoundingClientRect(), pw = popEl.offsetWidth, ph = popEl.offsetHeight;
    let x = Math.min(window.innerWidth - pw - 12, Math.max(12, r.left + r.width / 2 - pw / 2));
    let y = r.bottom + 8; if (y + ph > window.innerHeight - 12) y = Math.max(12, r.top - ph - 8);
    popEl.style.left = x + 'px'; popEl.style.top = y + 'px';
    if (anchor.classList.contains('new')) $$(`.term[data-term="${id}"]`).forEach(b => b.classList.remove('new'));
  }
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-term]');
    if (t) { e.preventDefault(); e.stopPropagation(); showTerm(t.dataset.term, t); return; }
    if (popEl && !e.target.closest('.pop')) closePop();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { closePop(); } });
  window.addEventListener('resize', closePop);

  // ---------- toasts ----------
  let xpBuf = null;
  function toast(html, ms = 3600) {
    let box = $('#toasts'); if (!box) { box = el('<div id="toasts" aria-live="polite"></div>'); document.body.appendChild(box); }
    const t = el(`<div class="toast">${html}</div>`);
    t.style.animationDuration = ms + 'ms';
    box.appendChild(t);
    // gone when its fade ends; hovering pauses the fade so it can be read (fallback timer in case animations are off)
    const still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still) { t.style.animation = 'none'; setTimeout(() => t.remove(), ms); }
    else { t.addEventListener('animationend', () => t.remove()); setTimeout(() => t.remove(), ms + 60000); }
    while (box.children.length > 4) box.firstElementChild.remove();
  }
  function xpToast(n, reason) {
    if (xpBuf) { xpBuf.n += n; if (reason && !xpBuf.reasons.includes(reason)) xpBuf.reasons.push(reason); return; }
    xpBuf = { n, reasons: reason ? [reason] : [] };
    setTimeout(() => { const b = xpBuf; xpBuf = null; if (b.n > 0) toast(`<span class="xp">+${b.n} XP</span><span class="muted">${esc(b.reasons.slice(0, 2).join(' · '))}</span>`, 2600); }, 700);
  }

  // ---------- modals (queued) ----------
  const mq = []; let mOpen = false;
  function modal(html, opts = {}) {
    return new Promise(resolve => { mq.push({ html, opts, resolve }); if (!mOpen) nextModal(); });
  }
  function nextModal() {
    const m = mq.shift(); if (!m) { mOpen = false; return; }
    mOpen = true;
    const bg = el(`<div class="modal-bg"><div class="modal ${m.opts.wide ? 'wide' : ''}" role="dialog" aria-modal="true">${m.opts.confetti ? '<div class="confetti"></div>' : ''}${m.html}</div></div>`);
    document.body.appendChild(bg);
    if (m.opts.confetti) confetti(bg.querySelector('.confetti'));
    const close = v => { bg.remove(); document.removeEventListener('keydown', onKey); m.resolve(v); setTimeout(nextModal, 120); };
    const onKey = e => { if (e.key === 'Escape' && !m.opts.locked) close(null); };
    document.addEventListener('keydown', onKey);
    bg.addEventListener('click', e => {
      const b = e.target.closest('[data-close]');
      if (b) { close(b.dataset.close); return; }
      if (e.target === bg && !m.opts.locked) close(null);
    });
    if (m.opts.onOpen) m.opts.onOpen(bg.querySelector('.modal'), close);
    const f = bg.querySelector('[autofocus], .btn.primary'); if (f) setTimeout(() => f.focus(), 50);
  }
  function confetti(box) {
    const colors = ['#e2b84f', '#5a6cff', '#ebe9e4', '#35b88f', '#ee6a44', '#8da2c0'];
    for (let i = 0; i < 70; i++) {
      const c = document.createElement('i');
      c.style.left = Math.random() * 100 + '%'; c.style.background = colors[i % colors.length];
      c.style.animationDelay = (Math.random() * 0.6) + 's'; c.style.animationDuration = (1.8 + Math.random() * 1.4) + 's';
      c.style.transform = `rotate(${Math.random() * 360}deg)`;
      box.appendChild(c);
    }
  }
  const confirmBox = (title, body, yes = 'Confirm', no = 'Cancel', danger) => modal(`<h2>${esc(title)}</h2><p class="muted">${body}</p>
    <div class="row" style="justify-content:flex-end;margin-top:18px"><button class="btn ghost" data-close="no">${esc(no)}</button><button class="btn ${danger ? 'accent' : 'primary'}" data-close="yes" ${danger ? 'style="background:var(--blunder)"' : ''}>${esc(yes)}</button></div>`).then(v => v === 'yes');

  // ---------- sound (tiny synthesized clicks) ----------
  let actx = null;
  function sound(kind) {
    if (!PK.Settings.get('sound')) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const t = actx.currentTime;
      const g = actx.createGain(); g.connect(actx.destination);
      if (kind === 'chip' || kind === 'card') {
        const len = kind === 'chip' ? 0.05 : 0.09;
        const buf = actx.createBuffer(1, actx.sampleRate * len, actx.sampleRate), d = buf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, kind === 'chip' ? 6 : 2.5);
        const src = actx.createBufferSource(); src.buffer = buf;
        const f = actx.createBiquadFilter(); f.type = kind === 'chip' ? 'bandpass' : 'highpass'; f.frequency.value = kind === 'chip' ? 3800 : 2200;
        src.connect(f); f.connect(g); g.gain.value = kind === 'chip' ? 0.35 : 0.18; src.start(t);
      } else {
        const notes = kind === 'win' ? [660, 880, 1320] : kind === 'level' ? [523, 659, 784, 1046] : kind === 'right' ? [740, 988] : kind === 'turn' ? [880] : [330, 262];
        notes.forEach((fq, i) => {
          const o = actx.createOscillator(), og = actx.createGain();
          o.type = 'sine'; o.frequency.value = fq; o.connect(og); og.connect(g);
          const st = t + i * 0.09; og.gain.setValueAtTime(0.0001, st); og.gain.exponentialRampToValueAtTime(0.12, st + 0.02); og.gain.exponentialRampToValueAtTime(0.0001, st + 0.28);
          o.start(st); o.stop(st + 0.3);
        });
      }
    } catch (e) { }
  }

  // ---------- theme ----------
  function applyTheme() {
    const S = PK.Settings;
    const th = CU.THEMES.find(t => t.id === S.get('theme')) || CU.THEMES[0];
    const pref = S.get('dark');
    const dark = pref === 'dark' || (pref === 'system' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    const root = document.documentElement;
    root.dataset.dark = dark ? '1' : '0';
    root.style.setProperty('--felt', th.felt); root.style.setProperty('--felt2', th.felt2);
    root.style.setProperty('--accent', dark ? th.accent : th.accentL);
    document.body.classList.toggle('fourc', !!S.get('fourColor'));
  }
  if (window.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);

  // ---------- router ----------
  const routes = {};
  let current = null, cleanup = null;
  function route(name, fn) { routes[name] = fn; }
  function go(path) { if (location.hash !== '#/' + path) location.hash = '#/' + path; else render(); }
  function parse() { const p = (location.hash || '#/home').replace(/^#\/?/, '').split('/'); return { name: p[0] || 'home', arg: p.slice(1).join('/') }; }
  function render() {
    const { name, arg } = parse();
    const fn = routes[name] || routes.home || routes.play;
    closePop();
    if (cleanup) { try { cleanup(); } catch (e) { console.error(e); } cleanup = null; }
    const view = $('#view');
    view.innerHTML = '';
    view.className = 'view';
    void view.offsetWidth; // restart entry animation
    current = name;
    const res = fn(view, arg);
    if (typeof res === 'function') cleanup = res;
    view.scrollTop = 0;
    renderSidebar();
  }
  window.addEventListener('hashchange', render);

  // ---------- sidebar ----------
  // Grouped by what you're trying to do: know what's next, play, practice, learn, see how you're doing.
  const NAV = [
    { id: 'home', label: 'Your path', icon: 'map', tip: 'Where you are and what to do next' },
    { id: 'play', label: 'Play', icon: 'play', tip: 'Sit at a table and play hands with the coach' },
    { h: 'Practice' },
    { id: 'drills', label: 'Drills', icon: 'drills', tip: 'Ten quick questions on one skill' },
    { id: 'words', label: 'Word review', icon: 'words', tip: 'Words you met at the table, and the full glossary' },
    { h: 'Learn' },
    { id: 'learn', label: 'Lessons', icon: 'learn', tip: 'Short lessons, in path order' },
    { h: 'Your progress' },
    { id: 'profile', label: 'Your game', icon: 'profile', tip: 'What kind of player you are, and where you win and lose chips' },
    { id: 'history', label: 'Past sessions', icon: 'history', tip: 'Every session and hand, with replays' },
    { id: 'settings', label: 'Settings', icon: 'settings', tip: 'Coach, opponents, API key, look and sound' }
  ];
  function renderSidebar() {
    const sb = $('#sidebar'); if (!sb) return;
    const P = PK.Progress, D = P.data;
    const due = P.dueTerms(99).length;
    const active = current === 'lesson' ? 'learn' : current === 'review' ? 'history' : current;
    const nx = PK.Path ? PK.Path.state().next : null;
    sb.innerHTML = `
      <div class="brand">${logo()}<div>Poker Coach<small>Texas Hold'em trainer</small></div></div>
      <nav class="nav">${NAV.map(n => n.h ? `<div class="nav-h">${n.h}</div>` : `<button class="${active === n.id ? 'on' : ''}" data-go="${n.id}" title="${esc(n.tip)}">${icon(n.icon)}<span>${n.label}</span>${n.id === 'words' && due ? `<span class="badge">${due}</span>` : ''}${n.id === 'play' && PK.Play && PK.Play.live() ? '<span class="badge" style="background:#e0603f">Live</span>' : ''}</button>`).join('')}</nav>
      ${nx && current !== 'home' ? `<button class="side-block nextup" data-go="home" title="Open your path"><h4>Next step</h4><div class="nl">${esc(nx.label)}</div><span class="faint" style="font-size:12px">See your path →</span></button>` : ''}`;
    sb.querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go));
  }
  function logo() {
    return `<svg viewBox="0 0 40 40" aria-hidden="true"><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--accent)"/><stop offset="1" stop-color="var(--felt2)"/></linearGradient></defs>
      <rect width="40" height="40" rx="11" fill="url(#lg)"/><path d="M20 8c3.4 4.4 8 6.8 8 11.2a4.6 4.6 0 0 1-7.4 3.6L21.8 30h-3.6l1.2-7.2A4.6 4.6 0 0 1 12 19.2C12 14.8 16.6 12.4 20 8z" fill="#fff"/></svg>`;
  }

  // ---------- charts ----------
  function lineChart(series, opts = {}) {
    // series: [{values:[...], color, label}], shared x index
    const W = opts.w || 640, H = opts.h || 180, P = { l: 36, r: 12, t: 12, b: 22 };
    const all = series.flatMap(s => s.values).filter(v => v != null);
    if (!all.length) return '';
    let lo = Math.min(...all, opts.min != null ? opts.min : Infinity), hi = Math.max(...all, opts.max != null ? opts.max : -Infinity);
    if (opts.zero) { lo = Math.min(lo, 0); hi = Math.max(hi, 0); }
    if (hi === lo) { hi += 1; lo -= 1; }
    const n = Math.max(...series.map(s => s.values.length));
    const x = i => P.l + (n <= 1 ? (W - P.l - P.r) / 2 : i * (W - P.l - P.r) / (n - 1));
    const y = v => P.t + (hi - v) * (H - P.t - P.b) / (hi - lo);
    const ticks = [lo, (lo + hi) / 2, hi];
    const fmtT = opts.fmt || (v => Math.round(v));
    let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(opts.label || 'chart')}">`;
    for (const t of ticks) svg += `<line x1="${P.l}" x2="${W - P.r}" y1="${y(t)}" y2="${y(t)}" stroke="var(--line)" stroke-width="1"/><text x="${P.l - 6}" y="${y(t) + 4}" text-anchor="end" font-size="10.5" fill="var(--ink-3)">${esc(fmtT(t))}</text>`;
    if (opts.zero && lo < 0) svg += `<line x1="${P.l}" x2="${W - P.r}" y1="${y(0)}" y2="${y(0)}" stroke="var(--ink-3)" stroke-dasharray="3 3"/>`;
    for (const s of series) {
      const pts = s.values.map((v, i) => v == null ? null : [x(i), y(v)]).filter(Boolean);
      if (!pts.length) continue;
      const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
      if (opts.area) svg += `<path d="${d} L${pts[pts.length - 1][0]} ${H - P.b} L${pts[0][0]} ${H - P.b}Z" fill="${s.color}" opacity=".1"/>`;
      svg += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>`;
      const last = pts[pts.length - 1];
      svg += `<circle cx="${last[0]}" cy="${last[1]}" r="3.5" fill="${s.color}"/>`;
    }
    if (opts.xlabels) opts.xlabels.forEach((l, i) => { if (l) svg += `<text x="${x(i)}" y="${H - 6}" text-anchor="middle" font-size="10.5" fill="var(--ink-3)">${esc(l)}</text>`; });
    return svg + '</svg>';
  }

  // ---------- seat map: who sits where, which way play goes, who acts after you ----------
  // n players, you = your seat label ('HJ'). opts.mode 'pre' | 'post' (whose turn order to number), opts.raiser = a seat label to mark,
  // opts.order = false hides the turn numbers, opts.caption = false hides the caption.
  function seatMap(n, you, opts = {}) {
    const Pos = PK.Pos; if (!Pos) return '';
    const mode = opts.mode || 'pre';
    const order = Pos.seatOrder(n);
    if (you && !order.includes(you)) you = null;
    const iYou = you ? order.indexOf(you) : order.indexOf('BTN') + Math.min(3, n - 1) ; // no seat given: put under the gun at the bottom
    const turn = mode === 'post' ? Pos.postOrder(n) : Pos.preOrder(n);
    const after = you ? (mode === 'post' ? Pos.afterPost(you, n) : Pos.behindNames(you, n)) : [];
    const before = you ? turn.slice(0, turn.indexOf(you)) : [];
    const W = 420, H = 300, cx = 210, cy = 142, rx = 160, ry = 100;
    let seats = '', dealer = '';
    for (let k = 0; k < n; k++) {
      const lab = order[(iYou + k) % n];
      const ang = (90 + k * 360 / n) * Math.PI / 180;
      const x = cx + rx * Math.cos(ang), y = cy + ry * Math.sin(ang);
      const isYou = lab === you, isAfter = after.includes(lab), isBefore = opts.dimBefore !== false && before.includes(lab);
      const nameY = y > cy + 5 ? y + 32 : y - 25;
      const num = turn.indexOf(lab) + 1;
      seats += `<g class="sm-seat${isYou ? ' you' : ''}${isAfter ? ' after' : ''}${isBefore ? ' before' : ''}">
        <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="18"/>
        <text class="lab" x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="middle">${esc(lab)}</text>
        <text class="nm" x="${x.toFixed(1)}" y="${nameY.toFixed(1)}" text-anchor="middle">${isYou ? 'You · ' : ''}${esc(Pos.name(lab))}</text>
        ${opts.order === false ? '' : `<circle class="ord" cx="${(x + 15).toFixed(1)}" cy="${(y - 14).toFixed(1)}" r="8"/><text class="ordt" x="${(x + 15).toFixed(1)}" y="${(y - 10.6).toFixed(1)}" text-anchor="middle">${num}</text>`}
        ${opts.raiser === lab ? `<text class="rz" x="${x.toFixed(1)}" y="${(y > cy + 5 ? y - 24 : y + 33).toFixed(1)}" text-anchor="middle">raised</text>` : ''}
      </g>`;
      if (lab === 'BTN') { const dx = cx + (x - cx) * 0.72, dy = cy + (y - cy) * 0.66; dealer = `<g class="sm-dealer"><circle cx="${dx.toFixed(1)}" cy="${dy.toFixed(1)}" r="9"/><text x="${dx.toFixed(1)}" y="${(dy + 3.6).toFixed(1)}" text-anchor="middle">D</text></g>`; }
    }
    // clockwise arrow across the top of the felt: left → right is clockwise when you sit at the bottom
    const arc = `<path class="sm-arrow" d="M ${cx - 74} ${cy - 14} A 86 46 0 0 1 ${cx + 74} ${cy - 14}" marker-end="url(#smArrow)"/>`;
    const firstLab = turn[0], lastLab = turn[turn.length - 1];
    const cap = opts.caption === false ? '' : `<figcaption>${mode === 'post'
      ? `After the flop the first player still in the hand to the left of the button acts first (1), and the button acts last (${n}). If the button has folded, the last player still in before it acts last.`
      : `Play moves clockwise, to each player's left. Before the flop the player left of the big blind acts first (1: ${esc(Pos.name(firstLab))}) and the ${esc(Pos.name(lastLab))} acts last (${n})${lastLab === 'BB' ? ': the blinds count as bets already made, so betting starts with the player after them and comes round to them last' : ''}.`}${you && after.length ? ` <b>Outlined seats</b> act after you${mode === 'post' ? ' on every round after the flop' : ' before the flop'}.` : ''}${you && before.length && opts.dimBefore !== false ? ' Faded seats act before you.' : ''}</figcaption>`;
    return `<figure class="seatmap"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Table seats for ${n} players, play moves clockwise">
      <defs><marker id="smArrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" class="sm-arrowhead"/></marker></defs>
      <ellipse class="sm-felt" cx="${cx}" cy="${cy}" rx="${rx - 34}" ry="${ry - 30}"/>
      ${arc}<text class="sm-cw" x="${cx}" y="${cy + 4}" text-anchor="middle">play moves clockwise</text>
      <text class="sm-cw2" x="${cx}" y="${cy + 20}" text-anchor="middle">numbers = order ${mode === 'post' ? 'after' : 'before'} the flop</text>
      ${dealer}${seats}</svg>${cap}</figure>`;
  }
  // Plain-words facts about a seat, for the seat-map popup.
  function seatFacts(pos, n) {
    const Pos = PK.Pos;
    const k = Pos.behind(pos, n), names = Pos.behindNames(pos, n).map(Pos.name);
    const post = Pos.afterPost(pos, n).map(Pos.name);
    const line = PK.Reads ? Math.round(PK.Reads.rfiPct(pos, n) * 100) : null;
    const lst = xs => xs.length <= 1 ? (xs[0] || '') : xs.slice(0, -1).join(', ') + ' and ' + xs[xs.length - 1];
    const out = [];
    out.push(pos === 'BB' ? `Before the flop you act <b>last</b>, after everyone else has decided.` : `Before the flop, <b>${k}</b> player${k === 1 ? ' still acts' : 's still act'} after you${k ? ` (${lst(names)})` : ''}.`);
    out.push(post.length ? `After the flop, ${post.length === 1 ? 'the ' + lst(post) + ' acts' : lst(post.map(x => 'the ' + x)) + ' act'} after you on every round.` : `After the flop you act <b>last</b> on every round. That is the best seat, because you see what everyone else does before you choose.`);
    const taughtLine = PK.Progress && (PK.Progress.stage() >= 2 || PK.Progress.lessonRead('starting-hands'));
    if (line && pos !== 'BB' && taughtLine) out.push(`When everyone before you folds, the coach raises with about the <b>top ${line}%</b> of hands from here (about 1 hand in ${Math.max(2, Math.round(100 / line))}). Every player after you still gets to look at their cards and raise you back. The fewer of them there are, the less likely one holds something better, so this share grows as you sit closer to the button.`);
    if (pos === 'SB' || pos === 'BB') out.push(`You put in a forced bet (${pos === 'SB' ? 'the small blind' : 'the big blind'}) before seeing your cards.`);
    return out;
  }
  function seatModal(pos, n) {
    const Pos = PK.Pos; if (!Pos || !pos) return;
    modal(`<h2 style="margin-bottom:2px">${md(`[[${Pos.TERM[pos] || 'position'}|${Pos.name(pos).replace(/^./, c => c.toUpperCase())}]] (${pos})`)}</h2>
      <p class="muted" style="margin-top:0">Your seat at this ${n}-player table.</p>
      ${seatMap(n, pos)}
      <ul class="whylist">${seatFacts(pos, n).map(x => `<li>${x}</li>`).join('')}</ul>
      <p class="faint" style="font-size:12.5px">The button moves one seat to the left after every hand, so everyone takes a turn in every seat.</p>
      <div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn primary" data-close="ok">Got it</button></div>`, { wide: true });
  }
  // A bar of all starting hands, best on the left: the line for this spot, the close-call zone around it, and where your hand sits.
  // opts.seats = n draws every seat's raise-first line; opts.noLine shows only your hand.
  function rangeBar(p, thr, opts = {}) {
    const max = Math.min(1, Math.max(0.6, (p || 0) + 0.08, (thr || 0) + 0.12));
    const st = PK.Progress ? PK.Progress.stage() : 1;
    const W = 400, X0 = 14, X1 = W - 14, BH = 14;
    const X = v => X0 + (X1 - X0) * Math.min(1, v / max);
    // seat ticks: labels placed in rows so none overlap
    const ticks = [];
    if (opts.seats && PK.Pos && PK.Reads) {
      PK.Pos.preOrder(opts.seats).filter(x => x !== 'BB').forEach(seat => {
        const v = PK.Reads.rfiPct(seat, opts.seats);
        const lab = st >= 2 || ['BTN', 'SB'].includes(seat) ? `${seat} ${Math.round(v * 100)}%` : `${PK.Pos.behind(seat, opts.seats)} after you: ${Math.round(v * 100)}%`;
        ticks.push({ seat, v, x: X(v), lab, w: lab.length * 6.2 });
      });
      ticks.sort((a, b) => a.x - b.x);
      const rowEnd = [];
      for (const t of ticks) { let r = 0; while (rowEnd[r] != null && rowEnd[r] > t.x - t.w / 2 - 4) r++; t.row = r; rowEnd[r] = t.x + t.w / 2; }
    }
    const rows = ticks.length ? Math.max(...ticks.map(t => t.row)) + 1 : 0;
    const BY = ticks.length ? 10 + rows * 13 : thr && !opts.noLine ? 24 : 6;
    let s = `<svg class="rangebar" viewBox="0 0 ${W} ${BY + 46}" role="img" aria-label="Where your hand ranks among all starting hands">`;
    s += `<rect class="rb-all" x="${X0}" y="${BY}" width="${X1 - X0}" height="${BH}" rx="7"/>`;
    if (opts.noLine && p != null) s += `<rect class="rb-better" x="${X0}" y="${BY}" width="${(X(p) - X0).toFixed(1)}" height="${BH}" rx="7"/>`;
    if (thr && !opts.noLine) {
      const band = PK.Coach && PK.Coach.closeBand ? PK.Coach.closeBand(thr) : 0.05, lo = Math.max(0, thr - band), hi = Math.min(max, thr + band);
      s += `<rect class="rb-in" x="${X0}" y="${BY}" width="${(X(thr) - X0).toFixed(1)}" height="${BH}" rx="7"/>`;
      s += `<rect class="rb-close" x="${X(lo).toFixed(1)}" y="${BY}" width="${(X(hi) - X(lo)).toFixed(1)}" height="${BH}"/>`;
      s += `<line class="rb-line" x1="${X(thr).toFixed(1)}" x2="${X(thr).toFixed(1)}" y1="${BY - 5}" y2="${BY + BH + 5}"/>`;
      if (!ticks.length) s += `<text class="rb-t" x="${X(thr).toFixed(1)}" y="${BY - 9}" text-anchor="middle">line: top ${Math.round(thr * 100)}%</text>`;
    }
    for (const t of ticks) {
      const y = BY - 6 - t.row * 13, me = t.seat === opts.you ? ' me' : '';
      s += `<line class="rb-tick${me}" x1="${t.x.toFixed(1)}" x2="${t.x.toFixed(1)}" y1="${y + 2}" y2="${BY}"/><text class="rb-st${me}" x="${Math.min(X1 - t.w / 2, Math.max(X0 + t.w / 2, t.x)).toFixed(1)}" y="${y}" text-anchor="middle">${esc(t.lab)}</text>`;
    }
    if (p != null) {
      const x = X(p);
      s += `<path class="rb-you" d="M ${x.toFixed(1)} ${BY + BH + 2} l -6 9 h 12 z"/><text class="rb-yt" x="${Math.min(X1 - 52, Math.max(X0 + 52, x)).toFixed(1)}" y="${BY + BH + 25}" text-anchor="middle">${esc(opts.label || 'your hand')}: top ${Math.max(1, Math.round(p * 100))}%</text>`;
    }
    s += `<text class="rb-end" x="${X0}" y="${BY + BH + 40}">← best hands (A-A)</text><text class="rb-end" x="${X1}" y="${BY + BH + 40}" text-anchor="end">${max >= 1 ? 'worst (7-2 offsuit) →' : `top ${Math.round(max * 100)}% of hands →`}</text>`;
    s += '</svg>';
    const key = opts.noLine ? 'The shaded part is every hand as good as yours or better.'
      : thr ? `<span class="sw in"></span> hands worth playing here (the line marks the weakest one) &nbsp; <span class="sw cl"></span> close calls, near the line${ticks.length ? ' &nbsp; ticks: the line from each seat when everyone before has folded' : ''}` : '';
    return `<figure class="rbfig">${s}${key ? `<figcaption>${key}</figcaption>` : ''}</figure>`;
  }
  // the "follow the logic" steps behind a number, with a picture where one helps
  // small pictures for the at-the-table estimate: the cards that help you, their likely hands sorted, and your chance against the price
  function estViz(st) {
    const d = st.d || {}, P100 = x => Math.round(x * 100);
    if (st.viz === 'outs' && d.groups) return `<figure class="lzfig"><div class="lz-outs">${Object.entries(d.groups).map(([k, cs]) => `<div><span class="lz-k">${esc((PK.Coach.OUT_LABEL || {})[k] || k)}</span><span class="lz-cards">${cs.map(miniCard).join('')}</span></div>`).join('')}</div></figure>`;
    if (st.viz === 'split' && d.k) {
      const [A, D, B] = d.k, seg = (n, cls) => n ? `<i class="${cls}" style="flex:${n}">${n}</i>` : '';
      return `<figure class="lzfig"><div class="lz-bar">${seg(A, 'bad')}${seg(D, 'mid')}${seg(B, 'good')}</div><figcaption>${A ? '<span class="sw bad"></span> beat you ' : ''}${D ? '<span class="sw mid"></span> worse, but drawing ' : ''}${B ? '<span class="sw good"></span> you beat' : ''} <span class="faint">(out of 10 hands they'd play this way)</span></figcaption></figure>`;
    }
    if (st.viz === 'compare' && d.est != null) {
      const ok = d.need == null || d.est >= d.need;
      return `<figure class="lzfig"><div class="eqbar lz-cmp"><div class="fill${ok ? '' : ' short'}" style="width:${P100(d.est)}%"></div>${d.sim != null && Math.abs(d.sim - d.est) >= 0.02 ? `<div class="sim" style="left:${P100(d.sim)}%" title="simulation"></div>` : ''}${d.need != null ? `<div class="need" style="left:${P100(d.need)}%"><span>need ${P100(d.need)}%</span></div>` : ''}</div><figcaption><span class="sw ${ok ? 'good' : 'bad'}"></span> your estimate ${P100(d.est)}%${d.sim != null && Math.abs(d.sim - d.est) >= 0.02 ? ` &nbsp; <span class="sw tick"></span> simulation ${P100(d.sim)}%` : ''}</figcaption></figure>`;
    }
    return '';
  }
  function ladderHTML(L, opts = {}) {
    if (!L || !L.steps || !L.steps.length) return '';
    const viz = st => st.viz === 'seats' && L.pos && L.n ? seatMap(L.n, L.pos)
      : st.viz === 'rank' && L.p != null ? rangeBar(L.p, null, { noLine: true })
      : st.viz === 'line' && L.p != null ? rangeBar(L.p, L.thr, { seats: L.seatsLine ? L.n : 0, you: L.pos }) : estViz(st);
    return `<details class="logic${L.post ? ' est' : ''}"${opts.open || L.open ? ' open' : ''}><summary>${esc(L.title || 'Why? Follow the logic')}</summary><ol>${L.steps.map(st => `<li><div class="lq">${esc(st.q)}</div><div class="la">${md(st.a)}</div>${viz(st)}</li>`).join('')}</ol></details>`;
  }

  PK.UI = { $, $$, esc, el, sleep, pct, fmt, GL, cardHTML, miniCard, minis, md, avatar, icon, mascot, ring, showTerm, closePop, toast, xpToast,
    modal, confirmBox, confetti, sound, applyTheme, route, go, render, renderSidebar, lineChart, logo, current: () => current,
    seatMap, seatFacts, seatModal, rangeBar, ladderHTML };
})();
