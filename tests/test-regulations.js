/* HoopaDex — regulation diff tests
 * Run: node tests/test-regulations.js
 *
 * Slices the REAL regulationDiffs() out of app/index.html so the tests cannot drift from shipped
 * code.
 *
 * The point of this feature is that it is DERIVED. "What changed between Regulation M-A and M-B"
 * is a set difference over the roster the Pokédex already filters by, so the page cannot disagree
 * with the dex it describes, and adding a regulation to CHAMPIONS_REGS is the only edit needed —
 * the diff page and the "recently added" sort both fall out of it. An article typed by hand would
 * be wrong the first time the roster changed and nobody would notice.
 */
const fs = require('fs');
const path = require('path');

const lines = fs.readFileSync(process.env.HOOPADEX_SRC || path.join(__dirname, '..', 'app', 'index.html'), 'utf8').split(/\r?\n/);
const start = lines.findIndex(l => l.startsWith('function regulationDiffs()'));
const end = lines.findIndex((l, i) => i > start && l.startsWith('function regRosterName'));
if (start < 0 || end < 0) throw new Error('could not locate regulationDiffs in index.html');

let CHAMPIONS_REGS = [];
const app = eval(lines.slice(start, end).join('\n') + '\n;({regulationDiffs})');

let pass = 0, fail = 0;
function check(ok, label, detail) {
  if (ok) { pass++; console.log('pass  ' + label); }
  else { fail++; console.log('FAIL  ' + label + '  ' + (detail === undefined ? '' : JSON.stringify(detail))); }
}

// --- the ordinary case: a regulation that only adds ------------------------------------
CHAMPIONS_REGS = [
  { label: 'Reg B', short: 'b', ids: () => new Set([1, 2, 3, 45, 211]) },
  { label: 'Reg A', short: 'a', ids: () => new Set([1, 2, 3]) },
];
let d = app.regulationDiffs();
check(d.length === 1, 'one transition between two regulations', d.length);
check(d[0].from.label === 'Reg A' && d[0].to.label === 'Reg B', 'the diff runs older → newer', '');
check(JSON.stringify(d[0].added) === '[45,211]', 'additions found and sorted by dex number', d[0].added);
check(d[0].removed.length === 0, 'nothing removed when a regulation only adds', d[0].removed);
check(d[0].prevSize === 3 && d[0].size === 5, 'roster sizes reported from the sets themselves', '');

// --- removals, which a hand-written article is most likely to miss ----------------------
CHAMPIONS_REGS = [
  { label: 'Reg B', short: 'b', ids: () => new Set([1, 3, 99]) },
  { label: 'Reg A', short: 'a', ids: () => new Set([1, 2, 3]) },
];
d = app.regulationDiffs();
check(JSON.stringify(d[0].added) === '[99]', 'additions found alongside removals', d[0].added);
check(JSON.stringify(d[0].removed) === '[2]', 'removals are found, not just additions', d[0].removed);
check(d[0].size - d[0].prevSize === 0, 'a like-for-like swap nets to zero', '');

// --- three regulations produce two transitions, each against its own predecessor ---------
CHAMPIONS_REGS = [
  { label: 'C', short: 'c', ids: () => new Set([1, 2, 3, 4]) },
  { label: 'B', short: 'b', ids: () => new Set([1, 2, 3]) },
  { label: 'A', short: 'a', ids: () => new Set([1]) },
];
d = app.regulationDiffs();
check(d.length === 2, 'three regulations give two transitions', d.length);
check(d[0].from.label === 'B' && d[0].to.label === 'C', 'newest transition comes first', '');
check(JSON.stringify(d[0].added) === '[4]', 'the newest transition diffs against B, not A', d[0].added);
check(JSON.stringify(d[1].added) === '[2,3]', 'the older transition diffs A → B', d[1].added);

// --- degenerate cases -------------------------------------------------------------------
CHAMPIONS_REGS = [{ label: 'Only', short: 'o', ids: () => new Set([1, 2]) }];
check(app.regulationDiffs().length === 0, 'a single regulation has nothing to compare', '');
CHAMPIONS_REGS = [];
check(app.regulationDiffs().length === 0, 'an empty registry does not throw', '');

// An unchanged regulation must report an empty diff rather than being omitted — "nothing changed"
// is itself the answer someone is looking for.
CHAMPIONS_REGS = [
  { label: 'B', short: 'b', ids: () => new Set([1, 2]) },
  { label: 'A', short: 'a', ids: () => new Set([1, 2]) },
];
d = app.regulationDiffs();
check(d.length === 1, 'an unchanged regulation still produces a transition', d.length);
check(d[0].added.length === 0 && d[0].removed.length === 0, 'and reports it as empty on both sides', '');

// --- the shipped registry ----------------------------------------------------------------
// Re-slice with the real registry to confirm the page describes the roster the dex actually uses.
const realSrc = lines.join('\n');
const regStart = lines.findIndex(l => l.startsWith('const CHAMPIONS_IDS_MA='));
const regEnd = lines.findIndex((l, i) => i > regStart && l.startsWith('const LATEST_REG='));
const realRegs = eval(lines.slice(regStart, regEnd).join('\n') + '\n;({CHAMPIONS_REGS,REG_MB_NEW,REG_MC_NEW,REG_MD_NEW})');
CHAMPIONS_REGS = realRegs.CHAMPIONS_REGS;
d = app.regulationDiffs();
/* Newest first, one transition per adjacent pair. Each transition's additions must equal the list
   that DEFINES that regulation's roster, so the page reports exactly what the dex filters by for every
   transition, not only the latest. This used to be hard-wired to M-B; when M-C arrived it failed on
   the right answer — the test doing its job, in the wrong shape. */
const sorted = a => JSON.stringify(a.slice().sort((x, y) => x - y));
check(d.length === 3, 'four regulations on record make three transitions', d.length);
[['reg-mc', 'reg-md', 'REG_MD_NEW'], ['reg-mb', 'reg-mc', 'REG_MC_NEW'], ['reg-ma', 'reg-mb', 'REG_MB_NEW']].forEach(([f, t, list], i) => {
  check(d[i] && d[i].from.key === f && d[i].to.key === t, 'transition ' + (i + 1) + ' is ' + f + ' to ' + t, d[i] && d[i].from.key + ' -> ' + d[i].to.key);
  check(d[i] && JSON.stringify(d[i].added) === sorted(realRegs[list]), 'and its additions equal ' + list + ' exactly - the page is computed, not transcribed', d[i] && d[i].added);
  check(d[i] && d[i].removed.length === 0, 'and it removed nobody', d[i] && d[i].removed);
});

/* The Regulations tab (5.69): "lets make the regulation changes its own tab and make it much easier to
   read with simple bullet points and less text", "for each regulation". */
{
  const src = lines.join('\n');
  const all = JSON.parse(src.match(/const ALL_TABS=(\[[^\]]*\]);/)[1].replace(/'/g, '"'));
  check(all.includes('regs') && /regs:\{championsOnly:true\}/.test(src) && /if\(rule\.championsOnly&&!isChampionsMode\)return false;/.test(src),
    'Regulations is a tab of its own, shown only for Champions');
  check(!/id="other-sub-regs"/.test(src) && !/'priority','split','regs'/.test(src), 'and it is no longer under Other');
  const fn = n => { const i = src.indexOf('function ' + n + '('); return src.slice(i, src.indexOf('\n}\n', i) + 3); };
  const R = (0, eval)('(' + src.match(/function regShort\(label\)\{[^\n]*\}/)[0] + ')');
  check(R('Regulation M-C') === 'M-C', 'a card is headed with the short names: M-B → M-C');
  const body = fn('renderRegulationChanges');
  check(!/regulationArticle|<p>'\+t\+'<\/p>/.test(body) && !/function regulationArticle\(/.test(src), 'the paragraphs are gone, and so is the code that wrote them');
  check(/regSection\('Moves'/.test(body) && /regSection\('Abilities'/.test(body) && /regItemChips\(idiff\.added/.test(body) && /regMonChips\(d\.added\)/.test(body),
    'each card lists Pokémon, items, moves and abilities');
}
/* The type chart's axes, in words (5.69): "label the axes offense and defense very clearly". */
{
  const src = lines.join('\n');
  check(/DEFENSE: the type being hit/.test(src) && /OFFENSE: the attacking type/.test(src), 'the type chart names its axes: Offense down the side, Defense across the top');
}

// --- the page's two levels (5.74) -------------------------------------------------------------------------
/* "maybe have a high level section for items and mons added each regulation then have a hidden more
   detailed log of move changes, pp changes, ability changes". */
{
  const page = realSrc.slice(realSrc.indexOf('function renderRegulationChanges('), realSrc.indexOf('\n}\n', realSrc.indexOf('function renderRegulationChanges(')));
  check(/<details class="rg-more"><summary>Full change log/.test(page), 'moves, learnsets and abilities sit in a folded Full change log');
  check(page.indexOf("regSection('+'+d.added.length+' Pokémon'") < page.indexOf('<details class="rg-more">') &&
        page.indexOf("regSection('+'+idiff.added.length+' items'") < page.indexOf('<details class="rg-more">'),
    'Pokémon and items added stay above it, always open');
  check(/REG_MOVE_EFFECT_CHANGES\[key\]\)\|\|\[\]\)\.forEach\(function\(e\)\{mv\.push/.test(page), 'a change to what a move does is listed in words');
  const fx = (realSrc.match(/const REG_MOVE_EFFECT_CHANGES=(\{[^\n]*\});/) || [])[1];
  check(fx && JSON.parse(fx)['reg-mc->reg-md'].some(e => e.move === 'Rock Slide' && /30% \u2192 20%/.test(e.change)), 'M-D: Rock Slide flinch chance 30% to 20%');
  const ab = (realSrc.match(/const REG_ABILITY_CHANGES=(\{[^\n]*\});/) || [])[1];
  check(ab && JSON.parse(ab)['reg-mc->reg-md'].map(a => a.name).join() === 'Flash Fire,Stalwart', 'M-D: Flash Fire and Stalwart, as the patch notes list them');
}

// --- 5.75: forms and Megas, clickable items, the launch card --------------------------------------------------
{
  /* "werent all the tatsugiris added? lets show the megas too in the additions". */
  const forms = JSON.parse((realSrc.match(/const REG_FORMS_ADDED=(\{[^\n]*\});/) || [])[1] || '{}');
  check(['Tatsugiri-Droopy', 'Tatsugiri-Stretchy', 'Tatsugiri-Curly-Mega', 'Heatran-Mega', 'Greninja-Bond'].every(f => (forms['reg-mc->reg-md'] || []).includes(f)),
    'M-D lists its forms and Megas: every Tatsugiri, Mega Heatran, Battle Bond Greninja', (forms['reg-mc->reg-md'] || []).join());
  const R = (0, eval)('var formsIndex=[{id:10340,name:"tatsugiri-droopy"},{id:10116,name:"greninja-battle-bond"},{id:10186,name:"indeedee-female"},{id:10200,name:"squawkabilly-blue-plumage"}];' +
    realSrc.match(/const REG_FORM_ALIAS=[^\n]*\n/)[0] + realSrc.slice(realSrc.indexOf('function regFormRecord('), realSrc.indexOf('\n}\n', realSrc.indexOf('function regFormRecord(')) + 3) + ';regFormRecord');
  check(R('Tatsugiri-Droopy').id === 10340 && R('Greninja-Bond').id === 10116 && R('Indeedee-F').id === 10186 && R('Squawkabilly-Blue').id === 10200,
    'a Showdown form name finds its Pokédex form, including the ones spelled differently');
  check(R('Nonexistent-Form') === null, 'and an unknown one finds nothing rather than a wrong Pokémon');
  /* "make the items clickable". */
  check(/<a class="rg-item '\+cls\+'" href="#items" onclick="event\.preventDefault\(\);goToItem\(\\''\+slug\+'\\'\)">/.test(realSrc), 'each item opens its own page');
  /* The launch card: what Champions changed from Scarlet/Violet, which no regulation card can show. */
  const L = JSON.parse((realSrc.match(/const CHAMP_LAUNCH_CHANGES=(\{[^\n]*\});/) || [])[1] || '{}');
  const mi = (L.moves || []).find(c => c.move === 'Make It Rain' && c.field === 'accuracy');
  check(mi && mi.from === 100 && mi.to === 95, 'Make It Rain: 100 to 95% accuracy, at launch');
  check((L.effects || []).includes('makeitrain'), 'and its Sp. Atk drop is listed as an effect change');
  check((L.abilitiesNew || []).join() === 'Dragonize,Eelevate,Fire Mane,Mega Sol,Piercing Drill,Spicy Spray', 'six abilities new in Champions');
  check((L.abilitiesChanged || []).map(a => a.name).join() === 'Unseen Fist', 'one changed ability Game8 confirms: Unseen Fist');
  check((L.rules || []).length === 4 && /12\.5%/.test(L.rules[0]), 'four battle rules, paralysis first: 12.5%');
/* "champions sleep is max 2 turns now", "is rest really 3 turns now?" - Showdown: asleep 1 or 2 turns; Rest unchanged. */
check((L.rules || []).some(r => /misses at most 2 turns, down from 3/.test(r) && /Rest still sleeps exactly 2/.test(r)) && !(L.rules || []).some(r => /Rest: the user sleeps for 3 turns/.test(r)),
  'sleep: at most 2 turns; Rest still 2, not the 3 one source claimed');
  check(/h\+=regLaunchCard\(\);\n  el\.innerHTML=h;/.test(realSrc), 'the launch card closes the Regulations page');
  check(/\(c\.field==='accuracy'&&v===true\)\?'never misses'/.test(realSrc), 'a move that never misses says so, not "true% accuracy"');
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
