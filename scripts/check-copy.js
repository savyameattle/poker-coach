/* Copy checker: the mechanical half of COPY-STYLE.md, run before every commit (scripts/pre-commit).
   Run from the app folder:
     /System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc scripts/check-copy.js
   It can't judge whether an explanation is intuitive; a cold read by someone new to poker does that.
   It catches what slipped through before: lesson screens with no explanation, charts with no title,
   answers that give no reason, questions the screen already answers, British spellings and banned phrases.
   Errors stop the commit. Warnings are printed for a person to look at. */
const errors = [], warnings = [];
const err = (where, msg) => errors.push(`${where}: ${msg}`);
const warn = (where, msg) => warnings.push(`${where}: ${msg}`);
const plain = s => String(s || '').replace(/\[\[[^|\]]+\|([^\]]+)\]\]/g, '$1').replace(/\[\[([^\]]+)\]\]/g, '$1').replace(/\{([2-9TJQKA][cdhs])\}/g, '$1').replace(/<[^>]+>/g, '');
const sentences = s => plain(s).split(/(?<=[.!?])\s+(?=[A-Z0-9"'(])/).filter(x => x.trim()).length;
const words = s => plain(s).split(/\s+/).filter(Boolean).length;

/* ---------- lesson screens ---------- */
var window = this; this.PK = { LESSONS: [] };
load('js/content-steps.js');
const CHART = { bars: 1, sim: 1, versus: 1 }; // pictures whose numbers mean nothing without a title
for (const [id, steps] of Object.entries(PK.STEPS)) {
  steps.forEach((s, i) => {
    const at = `${id} #${i + 1}`, text = plain(s.say) + ' ' + plain(s.body);
    if (!s.say) err(at, 'no headline (say)');
    if (s.more) err(at, '`more` is retired: put the explanation in `body`, which is always shown');
    if (s.v && !s.body && !s.try) err(at, 'a picture with no explanation (body)');
    if (s.body && sentences(s.body) > 4) warn(at, `explanation runs to ${sentences(s.body)} sentences; three is the target`);
    if (plain(s.say).length > 230) warn(at, 'headline is long; say one idea');
    if (CHART[s.v] && !s.title) err(at, `a ${s.v} chart with no title saying what it measures`);
    if (s.v === 'potbar' && !s.tries && !s.title) err(at, 'a pot chart with no title');
    if (s.v === 'handgrid' && s.top != null && !s.legend && !s.sets && !s.label) warn(at, 'a lit hand grid with no legend for the color');
    const t = s.try;
    if (t) {
      if (!t.why) err(at, 'question with no explanation of the answer (why)');
      else {
        if (sentences(t.why) < 2 && words(t.why) < 14) err(at, `answer explanation gives no reason: "${plain(t.why)}"`);
        if (!/[.!?]$/.test(plain(t.why).trim())) warn(at, 'answer explanation should be full sentences');
      }
      if (!t.tap) {
        if (!t.options || t.options.length < 2) err(at, 'question needs options');
        const ans = t.options && plain(t.options[t.answer]).toLowerCase().trim();
        if (ans && ans.length > 6 && text.toLowerCase().includes(ans)) warn(at, `the headline or explanation already contains the answer ("${plain(t.options[t.answer])}")`);
      }
    }
  });
}

/* ---------- every user-facing file: spelling and banned phrases ---------- */
const FILES = ['index.html', 'js/app.js', 'js/coach.js', 'js/content-glossary.js', 'js/content-lessons.js', 'js/content-steps.js', 'js/curriculum.js', 'js/personas.js', 'js/progress.js', 'js/reads.js', 'js/ui-core.js', 'js/ui-home.js', 'js/ui-learn.js', 'js/ui-play.js', 'js/ui-profile.js', 'js/ui-review.js', 'js/ui-scene.js', 'js/ui-setup.js', 'js/ui-words.js', 'js/bots.js', 'js/stats.js'];
const BRITISH = /\b(practis(e|es|ed|ing)|colour(s|ed|ful|ing)?|favourite?s?|behaviours?|analys(e|ed|es|ing)|organis(e|ed|es|ing)|recognis(e|ed|es|ing)|realis(e|ed|es|ing)|summaris(e|ed|es|ing)|prioritis(e|ed|es|ing)|emphasis(e|ed|es|ing)|minimis(e|ed|es|ing)|maximis(e|ed|es|ing)|criticis(e|ed|es|ing)|apologis(e|ed|es|ing)|centre[sd]?|defence|licence|judgement|maths|grey|travell(ed|ing)|cancell(ed|ing)|whilst|amongst|learnt|programme)\b/i;
const BANNED = [
  [/win(s|ning)? the blinds/i, 'say what happens to the chips: "if everyone folds, you take the chips already in the pot"'],
  [/steal(s|ing)? the blinds/i, 'say what happens to the chips'],
  [/great job|well done!|nice work/i, 'no praise'],
  [/\b(crucial|powerful|game-?changer|unlock your)\b/i, 'no hype words'],
  [/Practi[cs]e next[^'"`]{0,40}(calling bets with|folding too|playing too many|limping)/i, 'name the skill to build, never the mistake'],
];
const CODEISH = /(class=|className|classList|querySelector|var\(--|\.css|style=|data-|addEventListener|\bconst\b|\blet\b|=>)/;
for (const f of FILES) {
  let src; try { src = readFile(f); } catch (e) { continue; }
  src.split('\n').forEach((line, n) => {
    const at = `${f}:${n + 1}`;
    // only text inside quotes or template strings is shown to people
    const strs = line.match(/'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`/g) || [];
    for (const raw of strs) {
      const s = raw.slice(1, -1);
      if (s.length < 4 || !/[a-z] [a-z]/i.test(s) || CODEISH.test(s) && !/[a-z]{3,} [a-z]{3,} [a-z]{3,}/i.test(s)) continue;
      if (f === 'js/llm.js') continue;
      const m = s.match(BRITISH); if (m) err(at, `British spelling "${m[0]}" (use American)`);
      for (const [re, why] of BANNED) if (re.test(s)) err(at, `${why}: "${s.match(re)[0]}"`);
    }
  });
}

warnings.forEach(w => print('warning  ' + w));
errors.forEach(e => print('ERROR    ' + e));
print(`\n${errors.length} error${errors.length === 1 ? '' : 's'}, ${warnings.length} warning${warnings.length === 1 ? '' : 's'}.`);
if (errors.length) throw new Error('copy check failed: fix the errors above (see COPY-STYLE.md)');
