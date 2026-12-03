/* HoopaDex — the picture and sets archive in app/archive/
 * Run: node tests/test-archive.js
 *
 * Asked: whether HoopaDex could survive as a historical archive "if Showdown and PokéAPI vanished".
 * 5.80 copies the pictures and Smogon sets that matter most into app/archive/
 * (build/generate-archive.js) and makes the app use them when the live site fails.
 *
 * This suite checks three things, all offline:
 *   1. the copies on disk are the ones the manifest records (count, bytes, SHA-256);
 *   2. they are complete: every Pokemon a generation had has its sprite (numbers derived from the
 *      National Dex, not from the files), and every Pokemon the app can show has a default sprite
 *      and, in Champions, a render;
 *   3. the app's fallback code, sliced out of index.html and run against a fake page and network,
 *      sends a failed picture or a failed sets download to the copy, and only then.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');
const ARCH = path.join(ROOT, 'app', 'archive');
const src = fs.readFileSync(process.env.HOOPADEX_SRC || path.join(ROOT, 'app', 'index.html'), 'utf8');
const man = JSON.parse(fs.readFileSync(path.join(ARCH, 'manifest.json'), 'utf8'));
const dex = JSON.parse(fs.readFileSync(path.join(ROOT, 'app', 'dex-index.json'), 'utf8'));

let pass = 0, fail = 0;
function check(ok, label, detail) {
  if (ok) { pass++; console.log('pass  ' + label); }
  else { fail++; console.log('FAIL  ' + label + '  ' + (detail === undefined ? '' : String(detail))); }
}
const has = rel => fs.existsSync(path.join(ARCH, rel));
const sha = b => crypto.createHash('sha256').update(b).digest('hex');

// --- 1. the files are the ones the manifest records ----------------------------------------------
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const onDisk = walk(ARCH).map(f => path.relative(ARCH, f).split(path.sep).join('/')).filter(f => f !== 'manifest.json');
function groupOf(rel) {   // the generator's grouping, restated
  if (rel.startsWith('pokeapi-sprites/pokemon/versions/')) return 'pokeapi-sprites: per-game sets';
  if (rel.startsWith('pokeapi-sprites/items/')) return 'pokeapi-sprites: items';
  if (rel.startsWith('pokeapi-sprites/pokemon/other/')) return 'pokeapi-sprites: renders and logo';
  if (rel.startsWith('pokeapi-sprites/pokemon/')) return 'pokeapi-sprites: default sprites';
  if (rel.startsWith('showdown-sprites/home-centered/')) return 'showdown-sprites: Champions renders';
  if (rel === 'showdown-sprites/itemicons-sheet.png') return 'showdown-sprites: item sheet';
  if (rel.startsWith('pokesprite/')) return 'pokesprite: mints';
  if (rel.startsWith('smogon-sets/')) return 'smogon-sets';
  return '(no group)';
}
const groups = {};
for (const rel of onDisk) (groups[groupOf(rel)] = groups[groupOf(rel)] || []).push(rel);
check(!groups['(no group)'], 'every file in app/archive/ belongs to a group the generator writes', (groups['(no group)'] || []).slice(0, 3));
check(Object.keys(groups).sort().join('|') === Object.keys(man.groups).sort().join('|'), 'the groups on disk are the manifest\'s groups',
  Object.keys(groups).sort().join(', '));
for (const [g, m] of Object.entries(man.groups)) {
  const list = (groups[g] || []).sort();
  const bufs = list.map(rel => fs.readFileSync(path.join(ARCH, rel)));
  const digest = sha(list.map((rel, i) => rel + ' ' + sha(bufs[i]) + '\n').join(''));
  check(list.length === m.files && bufs.reduce((s, b) => s + b.length, 0) === m.bytes && digest === m.sha256,
    g + ': ' + m.files + ' files, unchanged since the generator wrote them', list.length + ' files on disk');
}
const total = Object.values(man.groups).reduce((s, g) => s + g.bytes, 0);
check(total < 200e6, 'the archive stays under 200 MB, the size above which Will is asked first', (total / 1e6).toFixed(1) + ' MB');

// --- 2. complete ------------------------------------------------------------------------------------
// National Dex: the last Pokemon of each generation. Every one up to it has a sprite in every set of
// that generation. (PokeAPI's Black/White set goes on past #649 in the same style; those are extra.)
const LAST = { 'generation-i': 151, 'generation-ii': 251, 'generation-iii': 386, 'generation-iv': 493, 'generation-v': 649, 'generation-vi': 721 };
check(man.perGameSets.length === 14, 'the 14 pixel-sprite sets of Generations I-VI are copied', man.perGameSets.join(', '));
for (const set of man.perGameSets) {
  const last = LAST[set.split('/')[0]];
  const nums = fs.readdirSync(path.join(ARCH, 'pokeapi-sprites/pokemon/versions', set)).map(f => parseInt(f)).filter(n => n < 10000);
  const missing = []; for (let n = 1; n <= last; n++) if (!nums.includes(n)) missing.push(n);
  check(missing.length === 0, set + ': #1 to #' + last + ', every one', missing.slice(0, 5).join(','));
}
check(has('pokeapi-sprites/pokemon/versions/generation-i/red-blue/1.png') && has('pokeapi-sprites/pokemon/versions/generation-ii/gold/251.png'),
  'Bulbasaur in Red/Blue and Celebi in Gold, by name');

// What the app believes exists (dex-index spriteSets bits) is all on disk.
const setList = dex.spriteSets.map(x => x[0]);
const gaps = [];
for (const row of dex.pokemon) {
  const bits = row[7] || '';
  for (const set of man.perGameSets) {
    const i = setList.indexOf(set);
    if (parseInt(bits[Math.floor(i / 4)] || '0', 16) & (1 << (i % 4))) {
      if (!has('pokeapi-sprites/pokemon/versions/' + set + '/' + row[0] + '.png')) gaps.push(set + '/' + row[0]);
    }
  }
}
check(gaps.length === 0, 'every per-game sprite the app may ask for is copied', gaps.slice(0, 5).join(', '));
const noDefault = dex.pokemon.filter(r => r[5] === 1 && !has('pokeapi-sprites/pokemon/' + r[0] + '.png')).map(r => r[1]);
check(noDefault.length === 0, 'every Pokemon and form with a default sprite has its copy (' + dex.pokemon.filter(r => r[5] === 1).length + ')', noDefault.slice(0, 5).join(', '));

// Champions: every species on any regulation's roster has a render, Showdown's or PokeAPI's.
const roster = [src.match(/const CHAMPIONS_IDS_MA=new Set\(\[([\d,]+)\]\)/)[1], ...[...src.matchAll(/const REG_M[B-Z]_NEW=\[([\d,]+)\]/g)].map(m => m[1])]
  .join(',').split(',').map(Number);
const flat = t => String(t).toLowerCase().replace(/[^a-z0-9]/g, '');
const DEFAULT_SUFFIXES = Function('return ' + src.match(/const DEFAULT_SUFFIXES=(\[[^\]]*\]);/)[1])();
const strip = n => { for (const x of DEFAULT_SUFFIXES) if (n.endsWith(x)) return n.slice(0, -x.length); return n; };
const nameOf = {}; dex.pokemon.forEach(r => { nameOf[r[0]] = r[1]; });
const noRender = roster.filter(id => !has('showdown-sprites/home-centered/' + flat(strip(nameOf[id])) + '.png')
  && !has('pokeapi-sprites/pokemon/other/home/' + id + '.png')).map(id => nameOf[id]);
check(noRender.length === 0, 'every Champions species has a render (' + new Set(roster).size + ')', noRender.join(', '));
check(has('showdown-sprites/home-centered/venusaur.png') && has('showdown-sprites/home-centered/charizard-megax.png'),
  'Venusaur and Mega Charizard X: Showdown\'s renders');
const heatranMega = dex.pokemon.find(r => r[1] === 'heatran-mega');
check(!!heatranMega && has('pokeapi-sprites/pokemon/other/home/' + heatranMega[0] + '.png') && !has('showdown-sprites/home-centered/heatran-mega.png'),
  'Mega Heatran, which Showdown has not drawn: PokeAPI\'s render');

// Smogon sets: one file per generation, each a real set list.
const gen1 = JSON.parse(fs.readFileSync(path.join(ARCH, 'smogon-sets/gen1.json'), 'utf8'));
const gen9 = JSON.parse(fs.readFileSync(path.join(ARCH, 'smogon-sets/gen9.json'), 'utf8'));
check([1, 2, 3, 4, 5, 6, 7, 8, 9].every(g => has('smogon-sets/gen' + g + '.json')), 'Smogon sets for Generations I to IX');
check(!!(gen1.Tauros && gen1.Tauros.ou) && !!(gen9['Great Tusk'] && gen9['Great Tusk'].ou), 'Tauros has a Gen I OU set and Great Tusk a Gen IX OU set');

// --- 3. the app uses them ----------------------------------------------------------------------------
const a = src.indexOf('/* ── ARCHIVE COPIES (5.80)');
const b = src.indexOf('/* One capture-phase listener instead of an onerror on every img');
check(a > 0 && b > a, 'the ARCHIVE COPIES block is in the app');
const listeners = [];
let netMode = 'up', calls = [];
async function fakeFetch(url) {
  calls.push(url);
  if (url.indexOf('archive/') === 0) {
    const f = path.join(ARCH, url.slice('archive/'.length));
    return fs.existsSync(f) ? { ok: true, status: 200, json: async () => JSON.parse(fs.readFileSync(f, 'utf8')) } : { ok: false, status: 404 };
  }
  if (netMode === 'down') throw new TypeError('Failed to fetch');
  if (netMode === '500') return { ok: false, status: 500, json: async () => ({}) };
  return { ok: true, status: 200, json: async () => ({ live: true }) };
}
const A = new Function('document', 'fetch', src.slice(a, b) + '\nreturn {archiveCopyOf, fetchSmogonSets, ARCHIVE_ROOTS};')(
  { addEventListener(type, fn, capture) { if (type === 'error' && capture) listeners.push(fn); } }, fakeFetch);

const PA = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/';
check(A.archiveCopyOf(PA + 'pokemon/versions/generation-i/red-blue/25.png') === 'archive/pokeapi-sprites/pokemon/versions/generation-i/red-blue/25.png',
  'a PokeAPI sprite\'s copy keeps its path');
check(A.archiveCopyOf('https://play.pokemonshowdown.com/sprites/home-centered/charizard-megax.png#10034') === 'archive/showdown-sprites/home-centered/charizard-megax.png#10034',
  'a Showdown render\'s copy keeps the #id the next fallback reads');
check(A.archiveCopyOf('https://raw.githubusercontent.com/msikma/pokesprite/master/items/mint/speed.png') === 'archive/pokesprite/items/mint/speed.png',
  'a mint icon\'s copy');
check(A.archiveCopyOf('https://willhoop.github.io/hoopadex/app/archive/pokeapi-sprites/pokemon/25.png') === null, 'a copy has no copy of its own');
// Every copy the app can point at resolves to the folder the generator writes.
for (const [, copy] of A.ARCHIVE_ROOTS) check(fs.existsSync(path.join(ROOT, 'app', copy)), 'app/' + copy + ' exists');

check(listeners.length === 1, 'one capture-phase error listener');
const fire = (srcUrl, dataset) => {
  const img = { tagName: 'IMG', src: srcUrl, dataset: dataset || {} };
  const ev = { target: img, stopped: false, stopImmediatePropagation() { this.stopped = true; } };
  listeners[0](ev);
  return { img, stopped: ev.stopped };
};
let r = fire(PA + 'pokemon/6.png');
check(r.img.src === 'archive/pokeapi-sprites/pokemon/6.png' && r.stopped, 'a live sprite that fails is replaced by its copy, and no other handler runs');
r = fire('https://willhoop.github.io/hoopadex/app/archive/pokeapi-sprites/pokemon/versions/generation-i/red-blue/6.png');
check(!r.stopped && /red-blue\/6\.png$/.test(r.img.src), 'a copy that fails is passed on to the app\'s own fallbacks');
r = fire('https://willhoop.github.io/hoopadex/app/archive/pokeapi-sprites/pokemon/other/official-artwork/6.png');
check(r.stopped && r.img.src === 'archive/pokeapi-sprites/pokemon/6.png', 'artwork that is not copied falls to the copied sprite of the same Pokemon');
r = fire('https://willhoop.github.io/hoopadex/app/archive/pokeapi-sprites/pokemon/other/home/10034.png', { archiveLast: '1' });
check(!r.stopped, 'and only once');
r = fire('https://example.com/picture.png');
check(!r.stopped && r.img.src === 'https://example.com/picture.png', 'a picture from anywhere else is left alone');

check(/if\(img\.src\.indexOf\(SD_HOME\)===0\|\|img\.src\.indexOf\('\/'\+ARCHIVE_ROOTS\[1\]\[1\]\+'home-centered\/'\)>=0\)\{/.test(src),
  'a Showdown render whose copy is missing too still falls back to the PokeAPI render of the same Pokemon');
check(/const ITEM_SHEET_URL='archive\/showdown-sprites\/itemicons-sheet\.png'/.test(src) && has('showdown-sprites/itemicons-sheet.png'),
  'the item sheet is drawn from the copy, which exists');
check(!/fetch\('https:\/\/data\.pkmn\.cc\/sets\/'\+genKey/.test(src.slice(0, a) + src.slice(b)), 'nothing else fetches Smogon sets directly');

(async () => {
  netMode = 'up'; calls = [];
  let s = await A.fetchSmogonSets('gen9');
  check(s.live === true && calls.length === 1, 'sets: with data.pkmn.cc up, only data.pkmn.cc is asked');
  netMode = 'down'; calls = [];
  s = await A.fetchSmogonSets('gen1');
  check(!!s.Tauros && calls[1] === 'archive/smogon-sets/gen1.json', 'sets: with data.pkmn.cc down, the copy answers', calls.join(' , '));
  netMode = '500'; calls = [];
  s = await A.fetchSmogonSets('gen9');
  check(!!s['Great Tusk'], 'sets: a server error falls back too');
  let threw = false;
  try { await A.fetchSmogonSets('gen99'); } catch (e) { threw = true; }
  check(threw, 'sets: a generation with no copy fails as it did before, and the Sets section is dropped');

  console.log('\n' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
