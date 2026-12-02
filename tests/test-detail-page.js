/* HoopaDex — a Pokémon's page, Compare and the type calculators (5.70)
 * Run: node tests/test-detail-page.js
 *
 * Asked for on 2026-12-02:
 *   "lets allow sorting the moves on each mon's page by type, special, physical, status, power,
 *    accuracy", "you can click on it to do it but i want a dropdown selection as well";
 *   "lets make the alt forms and megas more prominent to switch to";
 *   "i want to be able to compare up to 6 pokemon at once";
 *   "lets make the bottom features of the type chart look better";
 *   "we dont show moves for megas. it should be the same as the base form pokemon".
 * Functions are sliced from the shipped page and run on small inputs written here; expected values were
 * worked out by hand.
 */
const fs = require('fs');
const path = require('path');

const SRC = process.env.HOOPADEX_SRC || path.join(__dirname, '..', 'app', 'index.html');
const src = fs.readFileSync(SRC, 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0;
function check(ok, label, detail) {
  if (ok) { pass++; console.log('pass  ' + label); }
  else { fail++; console.log('FAIL  ' + label + '  ' + (detail === undefined ? '' : String(detail))); }
}
const fn = n => { const i = src.indexOf('function ' + n + '('); if (i < 0) throw new Error('no ' + n); return src.slice(i, src.indexOf('\n}\n', i) + 3); };

// ---- the move list's menus -------------------------------------------------------------------------------
{
  /* A fake table: rows with type, category and a cell per sort key. */
  const mkRow = (name, type, cat, pow) => {
    const cells = { name, type, cat, pow: String(pow) };
    return { style: { display: '' }, attrs: { 'data-mtype': type, 'data-mcat': cat },
      getAttribute(k) { return this.attrs[k] === undefined ? null : this.attrs[k]; },
      querySelector(q) { const k = (q.match(/td\[data-(\w+)\]/) || [])[1]; return k && cells[k] !== undefined ? { getAttribute: () => cells[k] } : null; },
      closest() { return { style: { display: '' } }; } };
  };
  const rows = [mkRow('surf', 'water', 'special', 90), mkRow('aqua tail', 'water', 'physical', 90), mkRow('hydro cannon', 'water', 'special', 150),
    mkRow('ice beam', 'ice', 'special', 90), mkRow('protect', 'normal', 'status', 0)];
  const tbody = { kids: rows.slice(), appendChild(r) { this.kids = this.kids.filter(x => x !== r); this.kids.push(r); } };
  const ths = {};
  const table = { querySelectorAll(q) { return q === 'tbody tr' ? tbody.kids.slice() : Object.values(ths); }, querySelector(q) {
    if (q === 'tbody') return tbody; const k = (q.match(/data-k="(\w+)"/) || [])[1]; return ths[k] || null; } };
  ['name', 'type', 'cat', 'pow'].forEach(k => { ths[k] = { dataset: { k }, closest: () => table, classList: { add() {}, remove() {} } }; });
  const sel = { 'moves-type-filter': { value: '' }, 'moves-cat-filter': { value: '' }, 'moves-filter-count': { textContent: '' } };
  const M = (0, eval)('var moveSortKey=null,moveSortDir=1;var document={getElementById:function(i){return __sel[i]||null},querySelectorAll:function(q){return /tbody tr/.test(q)?__tbody.kids.slice():[__table]}};' +
    src.match(/const MOVE_CAT_ORDER=[^\n]*\n/)[0] + src.match(/const MOVE_SORT_CHOICES=[^\n]*\n/)[0] +
    fn('sortMovesBy') + fn('sortMovesTable') + fn('filterMovesByType') + ';({sortMovesBy,filterMovesByType})');
  global.__sel = sel; global.__tbody = tbody; global.__table = table;
  sel['moves-type-filter'].value = 'water'; sel['moves-cat-filter'].value = 'special';
  M.filterMovesByType();
  const shown = rows.filter(r => r.style.display !== 'none').map(r => r.querySelector('td[data-name]').getAttribute());
  check(shown.join() === 'surf,hydro cannon', 'Water + Special leaves Surf and Hydro Cannon', shown.join());
  check(sel['moves-filter-count'].textContent === '2 moves', 'and says how many', sel['moves-filter-count'].textContent);
  M.sortMovesBy('pow');
  check(tbody.kids.map(r => r.querySelector('td[data-pow]').getAttribute())[0] === '150', 'Sort by Power puts the strongest first (Hydro Cannon, 150)');
  M.sortMovesBy('cat');
  check(tbody.kids.map(r => r.attrs['data-mcat']).join() === 'physical,special,special,special,status', 'Sort by Category: Physical, Special, Status');
  check(/MOVE_SORT_CHOICES\.map/.test(src) && /id="moves-cat-filter"/.test(src), 'the page has the category menu and the sort menu');
}

// ---- forms as cards --------------------------------------------------------------------------------------
check(/fp-mega/.test(src) && /\.form-pill img\{width:56px/.test(src) && /const fimg=artworkFor\(f\.id\)/.test(src) && /onerror="'\+imgFallback\(fback\)/.test(src), 'each form is a card with its picture; Megas are marked');

// ---- Compare holds six -----------------------------------------------------------------------------------
check(/const COMPARE_MAX=6;/.test(src) && /compareSlots\.length>=COMPARE_MAX/.test(src) && /compareSlots\.length<COMPARE_MAX/.test(src), 'Compare holds six Pokémon');
check(((src.match(/const colors=\[([^\]]*)\];/) || [])[1] || '').split(',').length >= 6, 'with a colour for each of the six');

// ---- the type calculators' buttons -------------------------------------------------------------------------
{
  const vals = { 'dl-t1': { value: '' }, 'dl-t2': { value: '' } };
  let ran = 0;
  const T = (0, eval)('var COVERAGE_SLOTS=4;var document={getElementById:function(i){return __vals[i]||null},querySelectorAll:function(){return []}};function runDualLookup(){__ran()}function runCoverage(){}' +
    fn('tgSelects') + fn('tgToggle') + fn('tgSync') + ';({tgToggle})');
  global.__vals = vals; global.__ran = () => { ran++; };
  T.tgToggle('dl', 'water'); T.tgToggle('dl', 'ground');
  check(vals['dl-t1'].value === 'water' && vals['dl-t2'].value === 'ground' && ran === 2, 'two clicks pick Water and Ground, and the calculator runs');
  T.tgToggle('dl', 'water');
  check(vals['dl-t1'].value === 'ground' && vals['dl-t2'].value === '', 'clicking a picked type takes it off');
  T.tgToggle('dl', 'fire'); T.tgToggle('dl', 'ice');
  check(vals['dl-t1'].value === 'ground' && vals['dl-t2'].value === 'ice', 'when both are picked, the newest replaces the second');
}

// ---- a Mega's moves are its base form's -------------------------------------------------------------------
{
  const S = (0, eval)('var FORM_BATTLE_ONLY=new Set(["aegislashblade"]);' + fn('sharesBaseMoves') + ';({sharesBaseMoves})');
  check(S.sharesBaseMoves('salamence-mega') && S.sharesBaseMoves('charizard-mega-x') && S.sharesBaseMoves('groudon-primal') && S.sharesBaseMoves('charizard-gmax'),
    'Megas, Primals and Gigantamax forms take their base form\'s moves');
  check(S.sharesBaseMoves('aegislash-blade'), 'and so does a battle-only form');
  check(!S.sharesBaseMoves('raichu-alola') && !S.sharesBaseMoves('slowbro-galar'), 'a regional form keeps its own learnset');
  check(/if\(p&&p\.id>10000&&sharesBaseMoves\(p\.name\)\)\{\s*const bid=baseSpeciesId\(p\.name\);/.test(src) && /champUseableFor\(\{id:bid\}\)/.test(src),
    'getMovesForGen looks the moves up under the base species, in Champions too');
}

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
