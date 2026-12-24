// Minimal stand-ins for the browser features the game-logic files touch, then loads those files in page order.
var window = this;
var console = { log: print, warn: print, error: print, info: print };
var localStorage = (function () {
  const store = {};
  return { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
})();
window.PK = {};
['cards', 'preflop-data', 'equity', 'engine', 'personas', 'reads', 'stats', 'curriculum', 'settings', 'progress', 'coach', 'bots']
  .forEach(f => load('js/' + f + '.js'));
var failures = 0, passes = 0;
function report(name, err) {
  if (err) { failures++; print('FAIL ' + name + '\n     ' + err.message); }
  else { passes++; print('ok   ' + name); }
}
