#!/usr/bin/env node
/* HoopaDex — the picture and sets archive, kept inside the site
 * Run: node build/generate-archive.js          (download, write app/archive/ and its manifest)
 *      node build/generate-archive.js --check  (download again, exit 1 if app/archive/ is stale)
 *
 * Asked: whether HoopaDex could survive as a historical archive "if Showdown and PokéAPI vanished".
 * PokéAPI's JSON already has a backup, the willhoop/pokeapi-data fork (5.55). The pictures and the
 * Smogon sets had none: every one came from raw.githubusercontent.com/PokeAPI/sprites,
 * play.pokemonshowdown.com or data.pkmn.cc, and an outage at any of them left blank images and an
 * empty Sets section.
 *
 * This copies the small, high-value part of those sources into app/archive/, so GitHub Pages serves
 * it from the same place as the app. The app still asks the live site first; the copy is used only
 * when that fails (see "ARCHIVE COPIES" in app/index.html). What is copied, and why it stops there:
 *
 *   pokeapi-sprites/pokemon/versions/<set>/   every per-game sprite set whose files are PNG - the
 *                                             pixel sprites of Generations I-VI. The set list is
 *                                             read from the app (GEN_SPRITE_SET and the per-game
 *                                             maps) and the file types from app/dex-index.json, so
 *                                             a new set the app starts using is copied on the next run.
 *   pokeapi-sprites/pokemon/*.png             the default sprite, every picture's last fallback
 *   pokeapi-sprites/items/*.png               item icons that are not on Showdown's sheet
 *   pokeapi-sprites/pokemon/other/home/       PokeAPI's HOME render, only for a Champions Pokemon
 *                                             Showdown has not drawn
 *   pokeapi-sprites/pokemon/other/official-artwork/720.png   the logo
 *   showdown-sprites/home-centered/           Showdown's render of every Champions Pokemon and form
 *   showdown-sprites/itemicons-sheet.png      the item icon sheet
 *   pokesprite/items/mint/                    the mint icons
 *   smogon-sets/gen1.json ... gen9.json       Smogon's sets, as data.pkmn.cc serves them
 *
 * NOT copied, by size: Generation VII's animated sprites (Ultra Sun/Ultra Moon 196 MB, Let's Go 418 MB),
 * the official artwork (202 MB) and the other HOME renders (191 MB). GitHub Pages caps a site at 1 GB.
 * Those fall back to the next picture in the app's own chain (the default sprite), which is copied.
 *
 * The manifest (app/archive/manifest.json) records, per group, where it came from, the upstream
 * commit or the date, the file count, the bytes and one SHA-256 over every file's own hash.
 * tests/test-archive.js recomputes those from the files on disk.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const APP = path.join(ROOT, 'app', 'index.html');
const OUT = path.join(ROOT, 'app', 'archive');
const MANIFEST = path.join(OUT, 'manifest.json');
const SPRITES_GIT = 'https://github.com/PokeAPI/sprites.git';
const SD = 'https://play.pokemonshowdown.com/sprites/';
const SETS = 'https://pkmn.github.io/smogon/data/sets/';   // where data.pkmn.cc/sets/ redirects
const MINTS = 'https://raw.githubusercontent.com/msikma/pokesprite/master/items/mint/';

const src = fs.readFileSync(APP, 'utf8');
const dex = require(path.join(ROOT, 'app', 'dex-index.json'));

function objLiteral(name) {
  const m = src.match(new RegExp('const ' + name + '=(\\{[\\s\\S]*?\\});'));
  if (!m) throw new Error('could not find ' + name + ' in app/index.html');
  return Function('return ' + m[1])();
}
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const flat = t => String(t).toLowerCase().replace(/[^a-z0-9]/g, '');

async function get(url, tries = 5) {
  for (let t = 1; ; t++) {
    try {
      const r = await fetch(url);
      if (r.status === 404) return null;
      if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + url);
      return Buffer.from(await r.arrayBuffer());
    } catch (e) {
      if (t >= tries) throw e;
      await new Promise(res => setTimeout(res, 700 * t));
    }
  }
}
async function pool(items, n, fn) {
  let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; await fn(items[k], k); } }));
}

/* ── which files ─────────────────────────────────────────────────────────────────────────────── */
// The per-game sets the app draws: the values of its three maps, kept where the file type is PNG.
const ext = Object.fromEntries(dex.spriteSets);
const usedSets = new Set([...Object.values(objLiteral('GEN_SPRITE_SET')), ...Object.values(objLiteral('SPRITE_SET_FOR_GAME')),
  ...Object.values(objLiteral('SPRITE_SET_FOR_VERSION'))].filter(Boolean));
const pngSets = [...usedSets].filter(s => ext[s] === 'png').sort();

// Champions: every Pokemon (species and form) whose species is on any regulation's roster. The
// newest regulation's roster contains the older ones.
const rosterLine = src.match(/const CHAMPIONS_IDS_MA=new Set\(\[([\d,]+)\]\)/);
const newLines = [...src.matchAll(/const REG_M[B-Z]_NEW=\[([\d,]+)\]/g)];
const champSpecies = new Set([rosterLine[1], ...newLines.map(m => m[1])].join(',').split(',').map(Number));
const DEFAULT_SUFFIXES = Function('return ' + src.match(/const DEFAULT_SUFFIXES=(\[[^\]]*\]);/)[1])();
const strip = n => { for (const s of DEFAULT_SUFFIXES) if (n.endsWith(s)) return n.slice(0, -s.length); return n; };
const speciesName = {};
dex.pokemon.forEach(r => { if (r[0] <= 10000) speciesName[r[0]] = r[1]; });
const byLength = Object.entries(speciesName).sort((a, b) => b[1].length - a[1].length);
function baseOf(name) {   // a form's species: the longest species name it starts with
  for (const [id, n] of byLength) if (name === n || name.indexOf(n + '-') === 0) return [+id, n];
  return null;
}
// The Showdown name the app asks for: species, a hyphen, the forme run together ("charizard-megax").
function showdownName(id, name) {
  if (id <= 10000) return flat(strip(name));
  const b = baseOf(name); if (!b) return null;
  return flat(strip(b[1])) + '-' + flat(name.slice(b[1].length + 1));
}
// Forms Champions never shows (Gigantamax, Totem...) are left out: the newest regulation's list of them.
const illegal = new Set(objLiteral('CHAMPIONS_ILLEGAL_FORMS_BY_REG')[Object.keys(objLiteral('CHAMPIONS_ILLEGAL_FORMS_BY_REG'))[0]]);
const champMons = dex.pokemon.filter(r => {
  if (r[0] <= 10000) return champSpecies.has(r[0]);
  const b = baseOf(r[1]);
  return !!b && champSpecies.has(b[0]) && !illegal.has(flat(showdownName(r[0], r[1]) || ''));
});

/* ── download ────────────────────────────────────────────────────────────────────────────────── */
const files = {};   // group -> { meta, items: [[relPath, Buffer]] }
function put(group, meta, rel, buf) { (files[group] = files[group] || { meta, items: [] }).items.push([rel, buf]); }

async function spritesFromGit(homeIds) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hoopadex-sprites-'));
  const git = (...a) => execFileSync('git', a, { cwd: tmp, stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 28 }).toString().trim();
  try {
    execFileSync('git', ['clone', '-q', '--depth', '1', '--filter=blob:none', '--no-checkout', SPRITES_GIT, tmp], { stdio: 'ignore' });
    const patterns = ['/sprites/pokemon/*.png', '/sprites/items/*.png', '/sprites/pokemon/other/official-artwork/720.png',
      ...pngSets.map(s => '/sprites/pokemon/versions/' + s + '/*.png'),
      ...homeIds.map(id => '/sprites/pokemon/other/home/' + id + '.png')];
    git('sparse-checkout', 'set', '--no-cone', ...patterns);
    git('checkout', '-q', 'HEAD');
    const commit = git('rev-parse', 'HEAD');
    const meta = { source: 'https://github.com/PokeAPI/sprites', commit };
    const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
    for (const f of walk(path.join(tmp, 'sprites'))) {
      const rel = path.relative(path.join(tmp, 'sprites'), f).split(path.sep).join('/');
      const group = rel.startsWith('pokemon/versions/') ? 'pokeapi-sprites: per-game sets'
        : rel.startsWith('items/') ? 'pokeapi-sprites: items'
        : rel.startsWith('pokemon/other/') ? 'pokeapi-sprites: renders and logo'
        : 'pokeapi-sprites: default sprites';
      put(group, meta, 'pokeapi-sprites/' + rel, fs.readFileSync(f));
    }
    return commit;
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}

async function build() {
  const today = new Date().toISOString().slice(0, 10);

  // Showdown's renders: the directory listing says which exist.
  const listing = (await get(SD + 'home-centered/')).toString();
  const sdHave = new Set([...listing.matchAll(/href="(?:\.\/)?([a-z0-9-]+)\.png"/g)].map(m => m[1]));
  const sdWant = [], homeIds = [], unmatched = [];
  for (const [id, name] of champMons) {
    const n = showdownName(id, name);
    if (n && sdHave.has(n)) sdWant.push(n); else homeIds.push(id);
    if (!n) unmatched.push(name);
  }
  const sdMeta = { source: SD, fetched: today };
  await pool([...new Set(sdWant)].sort(), 12, async n => {
    const b = await get(SD + 'home-centered/' + n + '.png');
    if (b) put('showdown-sprites: Champions renders', sdMeta, 'showdown-sprites/home-centered/' + n + '.png', b);
  });
  put('showdown-sprites: item sheet', sdMeta, 'showdown-sprites/itemicons-sheet.png', await get(SD + 'itemicons-sheet.png'));

  await spritesFromGit(homeIds);

  const mintStats = [...new Set(Object.values(Function('return ' + src.match(/const MINT_STAT=(\{[^}]*\});/)[1])()))].sort();
  const mintMeta = { source: 'https://github.com/msikma/pokesprite', fetched: today };
  for (const s of mintStats) {
    const b = await get(MINTS + s + '.png');
    if (b) put('pokesprite: mints', mintMeta, 'pokesprite/items/mint/' + s + '.png', b);
  }

  const setMeta = { source: 'https://data.pkmn.cc/sets/ (served from ' + SETS + ')', fetched: today };
  for (let g = 1; g <= 9; g++) {
    const b = await get(SETS + 'gen' + g + '.json');
    if (!b) throw new Error('no Smogon sets for gen' + g);
    JSON.parse(b.toString());   // refuse to archive a file that does not parse
    put('smogon-sets', setMeta, 'smogon-sets/gen' + g + '.json', b);
  }
  return { pngSets, champions: champMons.length, showdown: new Set(sdWant).size, pokeapiHome: homeIds.length, unmatched };
}

function digestOf(items) {
  return sha(items.slice().sort((a, b) => a[0] < b[0] ? -1 : 1).map(([p, b]) => p + ' ' + sha(b) + '\n').join(''));
}
function manifestFor(info) {
  const groups = {};
  for (const g of Object.keys(files).sort()) {
    const { meta, items } = files[g];
    groups[g] = Object.assign({}, meta, { files: items.length, bytes: items.reduce((s, [, b]) => s + b.length, 0), sha256: digestOf(items) });
  }
  return {
    about: 'Generated by build/generate-archive.js. Do not edit by hand. The app asks the live site first and uses these copies only when it fails.',
    perGameSets: info.pngSets,
    champions: { pokemon: info.champions, showdownRenders: info.showdown, pokeapiHomeRenders: info.pokeapiHome },
    groups,
  };
}

(async () => {
  const check = process.argv.includes('--check');
  const info = await build();
  const man = manifestFor(info);
  const total = Object.values(man.groups).reduce((s, g) => s + g.bytes, 0);
  if (check) {
    const old = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
    const stale = Object.keys(man.groups).filter(g => !old.groups[g] || old.groups[g].sha256 !== man.groups[g].sha256);
    const gone = Object.keys(old.groups).filter(g => !man.groups[g]);
    if (stale.length || gone.length) {
      console.log('STALE: ' + [...stale, ...gone].join('; ') + ' - rerun without --check');
      process.exit(1);
    }
    console.log('app/archive/ is current: ' + Object.values(man.groups).reduce((s, g) => s + g.files, 0) + ' files, ' + (total / 1e6).toFixed(1) + ' MB');
    return;
  }
  fs.rmSync(OUT, { recursive: true, force: true });
  for (const { items } of Object.values(files)) {
    for (const [rel, b] of items) { const f = path.join(OUT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, b); }
  }
  fs.writeFileSync(MANIFEST, JSON.stringify(man, null, 1) + '\n');
  for (const [g, m] of Object.entries(man.groups)) console.log(String(m.files).padStart(6) + ' files ' + (m.bytes / 1e6).toFixed(2).padStart(7) + ' MB  ' + g);
  console.log('total ' + (total / 1e6).toFixed(1) + ' MB. Champions: ' + info.champions + ' Pokemon, ' + info.showdown + ' Showdown renders, ' + info.pokeapiHome + ' PokeAPI HOME renders' + (info.unmatched.length ? '; no Showdown name for ' + info.unmatched.join(', ') : ''));
})().catch(e => { console.error(e); process.exit(1); });
