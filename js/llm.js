/* Optional AI opponents and coach, using your own Anthropic API key (stored only in this browser).
   Without a key, everything falls back to the built-in bots and coach. */
(function () {
  const PK = window.PK;
  const C = PK.Cards;
  const API = 'https://api.anthropic.com/v1/messages';
  let noStructured = false;

  function mode() { return PK.Settings.get('apiKey') ? 'api' : null; }

  function headers(model) {
    const h = {
      'content-type': 'application/json',
      'x-api-key': PK.Settings.get('apiKey'),
      'anthropic-version': '2026-10-21',
      'anthropic-dangerous-direct-browser-access': 'true'
    };
    if (/opus|sonnet/.test(model)) h['anthropic-beta'] = 'server-side-fallback-2026-07-01';
    return h;
  }

  function errorFrom(status, body) {
    const msg = body && body.error && body.error.message || '';
    if (status === 401) return Object.assign(new Error('Your API key was rejected. Check it in Settings.'), { code: 'auth' });
    if (status === 429) return Object.assign(new Error('The API is limiting how fast you can send requests. Try again shortly.'), { code: 'rate' });
    if (status === 400 && /credit|balance/i.test(msg)) return Object.assign(new Error('Your API account is out of credits.'), { code: 'credits' });
    return Object.assign(new Error(msg || `API error ${status}`), { code: 'api', status, msg });
  }

  // Core call. opts: {model, system, user, maxTokens, effort, schema, onText, signal, fast}
  async function call(opts) {
    const m = mode();
    if (m !== 'api') throw Object.assign(new Error('No API key. Add one in Settings.'), { code: 'none' });
    const model = opts.model;
    const body = { model, max_tokens: opts.maxTokens || 1200, messages: [{ role: 'user', content: opts.user }] };
    if (opts.system) body.system = opts.system;
    body.output_config = { effort: opts.effort || 'low' };
    if (opts.fast && /haiku/.test(model)) body.thinking = { type: 'disabled' };
    if (opts.schema && !noStructured) body.output_config.format = { type: 'json_schema', schema: opts.schema };
    if (/opus|sonnet/.test(model)) body.fallbacks = 'default';
    if (opts.onText) body.stream = true;
    const res = await fetch(API, { method: 'POST', headers: headers(model), body: JSON.stringify(body), signal: opts.signal });
    if (!res.ok) {
      let j = null; try { j = await res.json(); } catch (e) { }
      const err = errorFrom(res.status, j);
      if (res.status === 400 && opts.schema && !noStructured && /output_config|format|schema/i.test(err.msg || '')) { noStructured = true; return call(opts); }
      throw err;
    }
    if (opts.onText) return readStream(res, opts.onText);
    const j = await res.json();
    if (j.stop_reason === 'refusal') throw Object.assign(new Error('The AI declined this request.'), { code: 'refusal' });
    return (j.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
  }

  async function readStream(res, onText) {
    const reader = res.body.getReader(), dec = new TextDecoder();
    let buf = '', text = '';
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
        if (!line.startsWith('data:')) continue;
        const data = line.slice(5).trim();
        if (!data || data === '[DONE]') continue;
        try {
          const ev = JSON.parse(data);
          if (ev.type === 'content_block_delta' && ev.delta && ev.delta.type === 'text_delta') { text += ev.delta.text; onText(text); }
          if (ev.type === 'message_delta' && ev.delta && ev.delta.stop_reason === 'refusal') throw Object.assign(new Error('The AI declined.'), { code: 'refusal' });
          if (ev.type === 'error') throw new Error(ev.error && ev.error.message || 'Stream error');
        } catch (e) { if (e.code === 'refusal' || /Stream error/.test(e.message)) throw e; }
      }
    }
    return text;
  }

  function parseJSON(t) {
    try { return JSON.parse(t); } catch (e) { }
    const m = t.match(/\{[\s\S]*\}/); if (m) { try { return JSON.parse(m[0]); } catch (e) { } }
    return null;
  }

  // ---------- opponents ----------
  const DECISION_SCHEMA = {
    type: 'object', additionalProperties: false,
    properties: {
      thought: { type: 'string' },
      action: { type: 'string', enum: ['fold', 'check', 'call', 'bet', 'raise', 'allin'] },
      amount: { type: 'integer' },
      say: { type: 'string' }
    },
    required: ['thought', 'action', 'amount', 'say']
  };

  function strategyText(p) {
    const lines = [];
    lines.push(`You voluntarily play about ${Math.round(p.vpip * 100)}% of hands and raise preflop with about ${Math.round(p.pfr * 100)}%.`);
    lines.push(p.aggr > 0.7 ? 'You are aggressive: you bet and raise far more than you call.' : p.aggr < 0.35 ? 'You are passive: you prefer checking and calling to betting and raising.' : 'You mix calls and raises.');
    lines.push(p.bluff > 0.45 ? 'You bluff a lot.' : p.bluff < 0.1 ? 'You almost never bluff.' : 'You bluff sometimes.');
    lines.push(p.callDown > 0.75 ? 'You hate folding once you have put chips in; you call down with weak pairs and draws.' : p.callDown < 0.3 ? 'You fold easily to pressure unless you hold a strong hand.' : 'You call when the price seems reasonable.');
    if (p.slowplay > 0.4) lines.push('You love to trap: check strong hands and check-raise.');
    return lines.join(' ');
  }

  function situation(g, seat) {
    const h = g.hand, L = PK.Engine.legal(g), me = g.players[seat], hp = h.players[seat];
    const nm = s => g.players[s].isHuman ? `${g.players[s].name} (the student)` : g.players[s].name;
    const streetActs = st => h.actions.filter(a => a.street === st).map(a => {
      if (a.type === 'sb' || a.type === 'bb') return `${nm(a.seat)} posts ${a.type.toUpperCase()} ${a.amount}`;
      if (a.type === 'bet' || a.type === 'raise') return `${nm(a.seat)} ${a.type}s to ${a.to}${a.allIn ? ' (all-in)' : ''}`;
      if (a.type === 'call') return `${nm(a.seat)} calls ${a.amount}${a.allIn ? ' (all-in)' : ''}`;
      return `${nm(a.seat)} ${a.type}s`;
    }).join('; ');
    const lines = [];
    lines.push(`Hand #${h.id}. Blinds ${h.sb}/${h.bb}. No-Limit Texas Hold'em.`);
    lines.push(`You are ${me.name}, seat ${seat}, position ${h.pos[seat]}. Your cards: ${hp.hole.map(C.pretty).join(' ')}.`);
    lines.push(`Board: ${h.board.length ? h.board.map(C.pretty).join(' ') + ` (${h.street})` : 'none yet (preflop)'}.`);
    lines.push('Players in this hand: ' + h.players.filter(Boolean).map(x => `${nm(x.seat)} [${h.pos[x.seat]}] stack ${g.players[x.seat].stack}${x.folded ? ' (folded)' : x.allIn ? ' (all-in)' : ''}`).join(', ') + '.');
    for (const st of ['preflop', 'flop', 'turn', 'river']) { const s = streetActs(st); if (s) lines.push(`${st[0].toUpperCase() + st.slice(1)}: ${s}.`); }
    lines.push(`Pot now: ${L.pot}. To call: ${L.toCall}. Your stack: ${L.stack}.`);
    const legal = [];
    if (L.canCheck) legal.push('check'); else legal.push('fold', `call ${L.callAmt}`);
    if (L.canRaise) legal.push(`${L.isBet ? 'bet' : 'raise'} to between ${L.minTo} and ${L.maxTo} (the amount is your TOTAL bet for this street)`, 'allin');
    lines.push(`Legal actions: ${legal.join('; ')}.`);
    const info = C.classify(hp.hole, h.board);
    const eq = h.board.length ? PK.Equity.vsRandom(hp.hole, h.board, Math.max(1, h.players.filter(x => x && !x.folded && x.seat !== seat).length), { iters: 600, maxMs: 25 }).equity : null;
    lines.push(`Your hand right now: ${info.detail || info.name}.${eq != null ? ` Rough equity vs random hands: ${Math.round(eq * 100)}%.` : ''}${L.toCall ? ` Pot odds: you need ${Math.round(L.toCall / (L.pot + L.toCall) * 100)}% equity to call.` : ''}`);
    const notes = noticed(g, seat, nm);
    if (notes.length) lines.push(`What you have noticed about the others this session (adjust to them if your character would):\n- ${notes.join('\n- ')}`);
    return { text: lines.join('\n'), L };
  }
  // session habits of the other players still in the hand, in plain words, for AI opponents to adapt to
  function noticed(g, seat, nm) {
    const out = [], h = g.hand, pc = x => Math.round(x * 100) + '%';
    for (const x of h.players) {
      if (!x || x.folded || x.seat === seat) continue;
      const acc = g.obs && g.obs[x.seat], bits = [];
      if (acc && acc.hands >= 10) {
        const r = PK.Stats.rates(acc);
        bits.push(`over ${r.hands} hands plays ${pc(r.vpip)} of hands and raises first with ${pc(r.pfr)}`);
        if (acc.f2cbOpp >= 4) bits.push(`folds to a bet after the flop ${pc(r.f2cb)} of the time`);
        if (acc.sawFlop >= 6) bits.push(`goes all the way to showdown ${pc(r.wtsd)} of the times they see a flop`);
        if (acc.aggr + acc.passive >= 6) bits.push(r.af >= 2.5 ? 'bets and raises far more than they call' : r.af < 1 ? 'calls far more than they bet' : 'mixes bets and calls');
      }
      const im = g.image && g.image[x.seat];
      if (im && g.handNo - im.hand <= 15) bits.push(`was caught bluffing ${g.handNo - im.hand <= 1 ? 'last hand' : (g.handNo - im.hand) + ' hands ago'}`);
      if (bits.length) out.push(`${nm(x.seat)}: ${bits.join('; ')}.`);
    }
    return out;
  }

  async function decide(g, seat, signal) {
    const me = g.players[seat], A = PK.Personas.ARCHETYPES[me.persona.archetype];
    const P = PK.Bots.params(me, g), T = PK.Personas.aggro(g.cfg && g.cfg.aggro), K = PK.Personas.skill(g.cfg && g.cfg.skill); // table temperament and skill shift the style
    const ch = me.persona;
    const { text, L } = situation(g, seat);
    const system = `You are role-playing ${me.name}, a character at a poker table inside a poker-training game. ${ch.bio} You speak in a ${ch.voice} way.
Your playing style is "${A.style}": ${A.short} ${strategyText(P)}${T.llm ? '\n' + T.llm + ' Keep your own personality while doing so.' : ''}${K.llm ? '\n' + K.llm : ''}
Stay in character and play the way this person would, including their typical mistakes. Do not reveal your cards or name your own style.
Reply with JSON only: {"thought": one or two sentences of private reasoning in character, in plain words a complete beginner understands (a learner reads it later; no poker shorthand like "value", "range", "equity" or "steal" — say what happens to the chips and cards), "action": one of fold|check|call|bet|raise|allin, "amount": your total bet for this street when betting or raising (otherwise 0), "say": a short line of table talk, or "" — talk only now and then}.`;
    const model = PK.Settings.get('oppModel');
    const raw = await call({ model, system, user: text + '\n\nWhat do you do?', maxTokens: 400, effort: 'low', schema: DECISION_SCHEMA, fast: true, signal });
    const j = parseJSON(raw);
    if (!j || !j.action) throw new Error('Unreadable decision');
    let type = j.action, to = j.amount | 0;
    if (type === 'call' && L.canCheck) type = 'check';
    if (type === 'check' && !L.canCheck) type = (L.toCall <= L.pot * 0.15) ? 'call' : 'fold';
    if ((type === 'bet' || type === 'raise') && !L.canRaise) type = L.canCall ? 'call' : 'check';
    if (type === 'bet' || type === 'raise') { if (!to || to < L.minTo) to = L.minTo; if (to > L.maxTo) to = L.maxTo; }
    return { type, to, thought: String(j.thought || '').slice(0, 300), say: String(j.say || '').slice(0, 120), llm: true };
  }

  // ---------- coach ----------
  async function askCoach(question, contextText, stageTitle, onText, signal) {
    const system = `You are a poker coach in a training app. The student is a complete beginner; their current stage: "${stageTitle}". Answer in plain English, in short sentences, under 150 words. Give the answer first, then the reason, tied to the chips and cards in this hand. Use the numbers given; they are computed exactly. No praise, pep talk, exclamation marks, rhetorical questions, em-dashes or closing summary. No poker shorthand (range, equity, value, steal, "the blinds" as a prize): say who puts in chips, who folds and who wins the pot. If the student asks about a term, define it in one sentence with an example from this hand.`;
    return call({ model: PK.Settings.get('coachModel'), system, user: `Current situation:\n${contextText}\n\nStudent's question: ${question}`, maxTokens: 1500, effort: 'low', onText, signal });
  }

  async function reflect(summaryText, onText, signal) {
    const system = `You are a poker coach writing a post-game review for a complete beginner, in second person. Be plain and specific: name the hand, the decision and the chips it won or cost. No praise words, pep talk, exclamation marks, em-dashes or closing moral. No poker shorthand: say what happened to the chips and cards. Use these headings exactly, each followed by 2-4 sentences: "Where your chips went", "Since last session" (only if a previous session is given), "How you played", "What cost you", "What went well", "Against each opponent", "One thing to practice next". Refer to hands by their number ("hand #14") and name the cards. Separate luck from decisions: say when a big loss was a sound decision the cards beat. When a previous session is given, say whether its habit improved. Never repeat a sentence or a tip. Under 450 words. No markdown other than the headings on their own lines.`;
    return call({ model: PK.Settings.get('coachModel'), system, user: summaryText, maxTokens: 3000, effort: 'medium', onText, signal });
  }

  async function test() {
    const t = await call({ model: PK.Settings.get('oppModel'), user: 'Reply with the single word: ready', maxTokens: 20, effort: 'low', fast: true });
    return t.trim();
  }

  PK.LLM = { mode, call, decide, askCoach, reflect, test, situation };
})();
