#!/usr/bin/env node
/* HoopaDex — Champions regulations, derived from Showdown
 * Run: node build/generate-champions.js [--refresh]
 *
 * Writes:
 *   data/showdown-champions-extract.json   the parsed Showdown snapshot (offline, byte-identical reruns)
 *   data/champions-regulations.json        what was derived, and what it was verified against
 *   app/champions-learnsets.json           the learnset export, extended with every new regulation
 *   app/index.html                         the block between BEGIN/END-CHAMPIONS-DERIVED, and
 *                                          REG_ITEM_CHANGES
 *
 * WHERE THE DATA COMES FROM. Showdown carries each Champions regulation as its own mod. The CURRENT
 * one is `data/mods/champions`; each older one is a mod that inherits it and overrides only what
 * differed. When Regulation M-C arrived, `champions` became M-C, `championsregmb` appeared holding
 * M-B's differences, and `championsregma` was deleted upstream. So an older regulation's mod files
 * ARE its change list — the same arrangement build/generate-regulation-items.js already relies on.
 *
 * WHY THE DERIVATION IS TRUSTED. Before any of this was written into the app, the same rules were
 * run against Regulation M-B and compared with what was already in the app, typed by hand:
 *
 *   roster   208 species        derived 208, identical — 0 missing, 0 extra
 *   items    148 items          derived 148, identical — 0 missing, 0 extra
 *
 * The roster rule that reproduces it is "a species is in if ANY of its entries is legal". Floette is
 * the case that needs it: base Floette is not legal, Floette-Eternal (the Mega Floette line) is, and
 * the hand-typed roster correctly has #670. Checking only base species gives 207.
 *
 * Every run re-performs that check against the M-B still embedded in the app, and refuses to write
 * anything if it no longer holds — because a derivation that stops reproducing the known answer is
 * no longer entitled to produce the unknown one.
 *
 * WHAT IS NOT DERIVED, and why. The usable-move list (CHAMPIONS_MOVES) came from Serebii, and
 * Showdown's learnsets do not reproduce it exactly: they agree on 12,900 of 12,944 M-B
 * species-move pairs. The 44 extra pairs in the old list are all Floette-Eternal, whose movepool
 * Showdown's mod does not carry (it is carried forward below). The one real disagreement is Slash:
 * Showdown gives it to 27 legal M-B species, the old list to none. Champions REBALANCED Slash
 * (80 base power, in the same mod), which settles that it is in the game. So M-B keeps its original
 * list untouched — rewriting a past regulation from a different source would change answers
 * nobody asked to change — and M-C follows Showdown, including Slash.
 *
 * REGULATION M-D (5.74) CHANGED THE ARRANGEMENT. Showdown did not split M-C off into its own mod when
 * M-D arrived: both run on `champions`, the December balance patch was written straight into it, and
 * M-C is now `champions` with a ban list in config/formats.ts. So each regulation here names the
 * Showdown COMMIT it is read at. M-C and M-B stay at the commit HoopaDex already held (2026-09-13),
 * so nothing already published can move; M-D is read at the commit current when it was added.
 *
 * Two checks stand behind M-D, and the generator refuses to write if either fails:
 *   - M-C rebuilt from its pinned commit must equal the M-C already in the app (roster, items, usable
 *     moves, move values) - the same trust anchor M-B has always had;
 *   - M-D minus M-C must equal Showdown's own M-C ban list, read from config/formats.ts: the species
 *     and items M-D adds are exactly the ones Showdown bans to recreate M-C.
 */
const fs = require('fs');
const path = require('path');
const https = require('https');

const ROOT = path.join(__dirname, '..');
const APP = path.join(ROOT, 'app', 'index.html');
const EXPORT = path.join(ROOT, 'app', 'champions-learnsets.json');
const EXTRACT = path.join(ROOT, 'data', 'showdown-champions-extract.json');
const OUT = path.join(ROOT, 'data', 'champions-regulations.json');
const MA_ITEMS = path.join(ROOT, 'data', 'regulation-items.json');   // the M-A diff, cached before
const REFRESH = process.argv.includes('--refresh');                  // championsregma was deleted
/* --check recomputes everything from the committed snapshot and compares it with what is on disk,
   writing nothing. tests/test-champions-mc.js runs it: if anyone edits the generated block, the
   export or the record by hand, or edits this generator without rerunning it, the suite goes red. */
const CHECK = process.argv.includes('--check');
const drift = [];
/* Line endings are not content. This repository is checked out with core.autocrlf=true, so a fresh
   clone on Windows has CRLF files while this generator writes LF. Comparing them byte for byte made
   --check report drift on every fresh checkout — found by checking one out, after 5.48 had already
   been pushed, because the working copy the tests first ran in still held the LF files written here. */
const lf = s => s.replace(/\r\n/g, '\n');
function writeOrCheck(file, content) {
  if (!CHECK) { fs.writeFileSync(file, content); return; }
  const now = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
  if (now === null || lf(now) !== lf(content)) drift.push(path.relative(ROOT, file));
}
const SD = 'https://raw.githubusercontent.com/smogon/pokemon-showdown/master/';
const SD_AT = ref => 'https://raw.githubusercontent.com/smogon/pokemon-showdown/' + ref + '/';
/* The commit M-C and M-B were read at - the snapshot HoopaDex held before M-D. */
const MC_REF = 'aa6d5f0856d24679be8f5df167d1b528c2dcbd71';

/* Newest first. `mod` is the Showdown directory; `inherits` is the regulation it overrides. */
const REGS = [
  /* `window` is the one hand-entered field: no Showdown file carries a date. M-D: Bulbapedia and
     Pokemon Zone, "December 2, 2026 02:00 UTC to March 3, 2027 01:59 UTC", read 2026-12-02. M-C: read by
     the weekly regulation watch on 2026-09-14 - Serebii "September 9th 2026 - December 2nd 2026";
     Victory Road "from 9 September to 2 December 2026". `ref: 'head'` is resolved to a commit on
     --refresh and recorded in the snapshot, so a rerun reads exactly the same files. */
  { key: 'reg-md', label: 'Regulation M-D', mod: 'champions', ref: 'head', window: 'Dec 2, 2026 - Mar 3, 2027' },
  { key: 'reg-mc', label: 'Regulation M-C', mod: 'champions', ref: MC_REF, window: 'Sept 9 - Dec 2, 2026' },
  { key: 'reg-mb', label: 'Regulation M-B', mod: 'championsregmb', ref: MC_REF, inherits: 'reg-mc' },
];
const modKey = r => r.mod + '@' + (r.ref === 'head' ? 'head' : r.ref.slice(0, 7));

/* THE OFFICIAL PATCH NOTES for each regulation change - the second source.
   Showdown's two snapshots differ in more than the game changed: between 2026-09-13 and 2026-12-02 it
   also fixed its own copy of the game (Last Resort, No Retreat, Curse, Emergency Exit...). Those fixes
   make M-D's data more accurate, so M-D uses them; but they are not changes the regulation made, and
   the Regulations page must not say they are. So what M-D CHANGED is this list, and the generator
   refuses to write unless Showdown's data shows every line of it. Anything Showdown differs on that is
   not here is recorded as a Showdown correction.
   Source: the December 2, 2026 maintenance notes as listed by PokeOS, "Pokemon Champions Balance Patch
   on December 2: Every Move, Learnset and Ability Change", read 2026-12-02; they agree with Bulbapedia
   and Game8. */
/* WHAT CHAMPIONS CHANGED FROM SCARLET/VIOLET AT LAUNCH - the second source for the launch section.
   Game8, "List of Changes" (Pokemon Champions), read 2026-12-02. It lists the notable move changes, not
   every one (it leaves out PP), so the check runs one way: every move it lists must show the same change
   in Showdown's data. The battle rules are not in Showdown's move or ability tables, so they are quoted
   from Game8 alone. Of the abilities Showdown's launch mod overrides, Game8 confirms one change (Unseen
   Fist); the others are recorded in data/champions-regulations.json, not shown as changes. */
const LAUNCH_NOTES = {
  moves: {
    appleacid: { bp: 90 }, beakblast: { bp: 120 }, bonerush: { bp: 30 }, firelash: { bp: 90 }, firstimpression: { bp: 100 },
    gravapple: { bp: 90 }, infernalparade: { bp: 65 }, nightdaze: { bp: 90 }, mountaingale: { bp: 120 }, psyshieldbash: { bp: 90 },
    spiritshackle: { bp: 90 }, tropkick: { bp: 85 }, crabhammer: { acc: 95 }, syrupbomb: { acc: 90 }, growth: { type: 'Grass' },
    snaptrap: { type: 'Steel' }, dragonclaw: { tag: 'slicing' }, shadowclaw: { tag: 'slicing' }, toxicthread: { effect: true },
    direclaw: { effect: true }, freezedry: { effect: true }, moonblast: { effect: true }, ironhead: { effect: true }, saltcure: { effect: true },
  },
  abilities: { unseenfist: 'Contact moves still hit through Protect and similar moves, but deal only 1/4 damage.' },
  rules: [
    'Paralysis: a paralysed Pok\u00e9mon cannot move 12.5% of the time, down from 25%.',
    'Freeze: a frozen Pok\u00e9mon always thaws by its third turn.',
    /* Game8 also says Rest now sleeps 3 turns, up from 2. Showdown's Champions code leaves Rest as it was, and
       so do Pokebase and the in-game text as players report it, so that line is not used. The general sleep
       change is in both Showdown's code (conditions.ts: slp startTime sample([2,3,3]), so 1 or 2 turns asleep - the
       Pokemon moves when the count reaches 0) and Bulbapedia, which counts the waking turn too ("2-3"). */
    'Sleep: a sleeping Pokémon misses at most 2 turns, down from 3, and wakes by its third. Rest still sleeps exactly 2.',
    'Timer: a battle that runs out of time is a draw; remaining Pok\u00e9mon and HP no longer decide it.',
  ],
};
const PATCH_NOTES = {
  'reg-mc->reg-md': {
    accuracy: { screech: [85, 100], rockslide: [90, 95], steelwing: [90, 100], metalsound: [85, 100], frostbreath: [90, 100] },
    effects: { rockslide: 'Flinch chance 30% \u2192 20%' },
    learnsets: {
      psychup: ['Alakazam', 'Starmie', 'Mr. Mime', 'Mawile', 'Altaria', 'Castform', 'Absol', 'Roserade', 'Weavile', 'Rotom', 'Rotom-Heat',
        'Rotom-Wash', 'Rotom-Frost', 'Rotom-Fan', 'Rotom-Mow', 'Liepard', 'Musharna', 'Audino', 'Cofagrigus', 'Slurpuff', 'Drampa', 'Annihilape'],
      playrough: ['Vaporeon', 'Jolteon', 'Flareon', 'Espeon', 'Umbreon', 'Leafeon', 'Glaceon'],
      roost: ['Beedrill', 'Hydreigon'],
      slackoff: ['Emboar'],
      wonderroom: ['Umbreon'],
      tailwind: ['Emolga'],
    },
    abilities: {
      flashfire: 'The Fire boost now stays after the Pok\u00e9mon Mega Evolves.',
      stalwart: 'Its moves now also ignore the target\u2019s Substitute.',
    },
  },
};
const regOf = key => REGS.find(x => x.key === key);
const modOf = (extract, key) => extract.mods[modKey(regOf(key))];

const toID = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');

// --- fetching -------------------------------------------------------------------------------------
function get(url) {
  return new Promise((res, rej) => {
    https.get(url, { headers: { 'User-Agent': 'hoopadex-build' } }, r => {
      if (r.statusCode >= 300 && r.statusCode < 400 && r.headers.location) return res(get(r.headers.location));
      if (r.statusCode === 404) return res(null);
      if (r.statusCode !== 200) return rej(new Error('HTTP ' + r.statusCode + ' ' + url));
      let b = ''; r.setEncoding('utf8'); r.on('data', c => b += c); r.on('end', () => res(b));
    }).on('error', rej);
  });
}

// --- parsing Showdown's TypeScript tables -----------------------------------------------------------
/* Top-level entries are one tab in and close with `\t},`. Every table below uses that shape. */
function entries(ts) {
  const out = {}, re = /^\t([a-z0-9]+): \{([\s\S]*?)^\t\},/gm;
  let m;
  while ((m = re.exec(ts))) out[m[1]] = m[2];
  return out;
}
/* undefined = the file does not mention it (inherit), null = explicitly legal, string = the reason
   it is not. The distinction matters: an override file saying nothing is not the same as saying yes. */
function nonstandard(body) {
  const m = body.match(/isNonstandard: (null|"[A-Za-z]+")/);
  return m ? (m[1] === 'null' ? null : m[1].replace(/"/g, '')) : undefined;
}
function flagsOf(body) {
  const m = body.match(/^\t\tflags: \{([^}]*)\}/m);
  return m ? m[1].split(',').map(s => s.trim().split(':')[0]).filter(Boolean).sort() : undefined;
}
const BEHAVIOUR_KEYS = ['secondary', 'self', 'condition', 'boosts', 'target', 'onDisableMove', 'onHit',
  'onTry', 'onModifyMove', 'volatileStatus', 'drain', 'recoil', 'heal', 'priority'];

function parseMoveOverrides(ts) {
  const out = {};
  for (const [id, b] of Object.entries(entries(ts))) {
    const r = {};
    const ns = nonstandard(b); if (ns !== undefined) r.isNonstandard = ns;
    const bp = b.match(/^\t\tbasePower: (\d+)/m); if (bp) r.basePower = +bp[1];
    const pp = b.match(/^\t\tpp: (\d+)/m); if (pp) r.pp = +pp[1];
    const acc = b.match(/^\t\taccuracy: (\d+|true)/m); if (acc) r.accuracy = acc[1] === 'true' ? true : +acc[1];
    const ty = b.match(/^\t\ttype: "([A-Za-z]+)"/m); if (ty) r.type = ty[1];
    const fl = flagsOf(b); if (fl) r.flags = fl;
    const beh = BEHAVIOUR_KEYS.filter(k => new RegExp('^\\t\\t' + k + ':', 'm').test(b));
    if (beh.length) r.behaviour = beh;
    out[id] = r;
  }
  return out;
}
/* What a regulation does to an ability. Showdown changes abilities in CODE, not text, so the record is
   whether it is made available (isNonstandard: null) and the override's code, normalised, so two
   regulations can be compared: if the code differs, the ability changed. */
function parseAbilityOverrides(ts) {
  const out = {};
  for (const [id, b] of Object.entries(entries(ts || ''))) {
    const ns = nonstandard(b);
    const code = b.split('\n').map(l => l.trim()).filter(l => l && !/^isNonstandard:|^inherit: true,?$/.test(l)).join('\n');
    out[id] = { available: ns === null, code };
  }
  return out;
}
function parseLearnsets(ts) {
  const out = {}, re = /^\t([a-z0-9]+): \{\n\t\tlearnset: \{([\s\S]*?)^\t\t\},/gm;
  let m;
  while ((m = re.exec(ts))) out[m[1]] = [...m[2].matchAll(/^\t\t\t([a-z0-9]+):/gm)].map(x => x[1]).sort();
  return out;
}

async function refresh() {
  console.log('downloading Showdown\'s Champions mods…');
  const extract = { note: 'Parsed from Pokémon Showdown by build/generate-champions.js --refresh. Do not edit by hand.',
                    source: SD + 'data/mods/', mods: {} };
  const commit = await get('https://api.github.com/repos/smogon/pokemon-showdown/commits?path=data/mods/champions&per_page=1')
    .then(j => { try { const c = JSON.parse(j)[0]; return { sha: c.sha, date: c.commit.committer.date }; } catch { return null; } });
  if (!commit) throw new Error('could not resolve the current Showdown commit');
  extract.showdownCommit = commit;
  extract.refs = {};
  for (const r of REGS) {
    const ref = r.ref === 'head' ? commit.sha : r.ref;
    extract.refs[r.key] = ref;
    const f = {};
    for (const name of ['formats-data', 'items', 'moves', 'learnsets', 'abilities']) {
      f[name] = await get(SD_AT(ref) + 'data/mods/' + r.mod + '/' + name + '.ts');
    }
    if (!f['formats-data']) throw new Error(r.mod + '/formats-data.ts is missing at ' + ref.slice(0, 7) + ' — Showdown has restructured the Champions mods');
    extract.mods[modKey(r)] = {
      formats: Object.fromEntries(Object.entries(entries(f['formats-data'])).map(([k, b]) => [k, nonstandard(b) === undefined])),
      items: f.items ? Object.fromEntries(Object.entries(entries(f.items)).map(([k, b]) => [k, nonstandard(b)]).filter(([, v]) => v !== undefined)) : {},
      moves: f.moves ? parseMoveOverrides(f.moves) : {},
      learnsets: f.learnsets ? parseLearnsets(f.learnsets) : {},
      abilities: parseAbilityOverrides(f.abilities),
    };
  }
  /* Showdown's own definition of M-C: the M-D mod minus this ban list. Read so the generator can check
     that what it derives for M-D adds exactly these. */
  /* Read at the formats file's own latest commit: Showdown wrote M-C's species bans there two hours after
     the last change to the Champions mod ("Champions: Fix Reg M-C banlist", 2026-12-02). */
  const fmtCommit = await get('https://api.github.com/repos/smogon/pokemon-showdown/commits?path=config/formats.ts&per_page=1')
    .then(j => { try { return JSON.parse(j)[0].sha; } catch { return null; } });
  if (!fmtCommit) throw new Error('could not resolve the formats commit');
  extract.refs.formats = fmtCommit;
  const formatsTs = await get(SD_AT(fmtCommit) + 'config/formats.ts');
  const mcFormat = (formatsTs || '').match(/name: "\[Gen 9 Champions\] VGC 2026 Reg M-C",[\s\S]*?banlist: \[([\s\S]*?)\]/);
  if (!mcFormat) throw new Error('could not find the VGC 2026 Reg M-C format in config/formats.ts');
  extract.mcBanlist = [...mcFormat[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
  /* Ability names and their Scarlet/Violet one-line text, for the abilities the mods touch. */
  const abilTs = entries(await get(SD + 'data/abilities.ts'));
  const abilText = await get(SD + 'data/text/abilities.ts');
  const wantedAbil = new Set(Object.values(extract.mods).flatMap(m => Object.keys(m.abilities || {})));
  extract.abilities = {};
  for (const k of wantedAbil) {
    const b = abilTs[k];
    const t = (entries(abilText || '')[k] || '');
    extract.abilities[k] = { name: (b && (b.match(/name: "([^"]+)"/) || [])[1]) || k,
      shortDesc: (t.match(/shortDesc: "((?:[^"\\]|\\.)*)"/) || [])[1] || null };
  }

  // Base tables, trimmed to what the derivation touches, so the snapshot stays small.
  const dexTs = entries(await get(SD + 'data/pokedex.ts'));
  const wanted = new Set(Object.values(extract.mods).flatMap(m => Object.keys(m.formats)));
  extract.dex = {};
  for (const k of wanted) {
    const b = dexTs[k]; if (!b) continue;
    // Base stats as [hp, atk, def, spa, spd, spe] — the order Showdown and PokeAPI both list them in.
    const bs = b.match(/baseStats: \{ hp: (\d+), atk: (\d+), def: (\d+), spa: (\d+), spd: (\d+), spe: (\d+) \}/);
    extract.dex[k] = { num: +((b.match(/\bnum: (-?\d+)/) || [])[1]), name: (b.match(/name: "([^"]+)"/) || [])[1],
      base: (b.match(/baseSpecies: "([^"]+)"/) || [])[1] || null, forme: (b.match(/forme: "([^"]+)"/) || [])[1] || null,
      bs: bs ? bs.slice(1).map(Number) : null };
  }
  const itemTs = entries(await get(SD + 'data/items.ts'));
  extract.items = Object.fromEntries(Object.entries(itemTs).map(([k, b]) =>
    [k, { name: (b.match(/name: "([^"]+)"/) || [])[1] || k, ns: nonstandard(b) === undefined ? null : nonstandard(b) }]));
  const moveTs = entries(await get(SD + 'data/moves.ts'));
  const wantedMoves = new Set(Object.values(extract.mods).flatMap(m => [...Object.keys(m.moves), ...Object.values(m.learnsets).flat()]));
  extract.moves = {};
  for (const k of wantedMoves) {
    const b = moveTs[k]; if (!b) continue;
    extract.moves[k] = {
      name: (b.match(/name: "([^"]+)"/) || [])[1], type: (b.match(/^\t\ttype: "([A-Za-z]+)"/m) || [])[1],
      category: (b.match(/category: "([A-Za-z]+)"/) || [])[1],
      basePower: +((b.match(/^\t\tbasePower: (\d+)/m) || [])[1] || 0),
      accuracy: (m => m ? (m[1] === 'true' ? true : +m[1]) : null)(b.match(/^\t\taccuracy: (\d+|true)/m)),
      pp: +((b.match(/^\t\tpp: (\d+)/m) || [])[1] || 0), flags: flagsOf(b) || [],
    };
  }

  /* What an item DOES, read off its code, for checking the Items tab's groups against. The group
     names are presentation and are written by hand in the app; these are the facts they must agree
     with. Four signals, each a thing the engine's own code does:
       usesUp       the item calls useItem() or eatItem() - it is gone after it triggers
       terrainSeed  it reacts to a terrain change (onTerrainChange) - the four Seeds
       typeBoost    it raises the power of one type's moves (onBasePower testing move.type)
       extends      a weather, terrain, screen or trap checks for it in its durationCallback
     `extends` is not visible on the item at all - Heat Rock's code is nothing but a fling entry. It
     lives in the effect that lasts longer, so it is found by reading those instead. */
  const condTs = await get(SD + 'data/conditions.ts');
  const moveSrc = await get(SD + 'data/moves.ts');
  const extendedBy = new Set();
  for (const src of [condTs, moveSrc]) {
    /* The body ends at the closing brace on the SAME indentation as the declaration. conditions.ts
       and moves.ts nest these at different depths; an earlier pattern assumed one depth, overran the
       end of partiallytrapped's durationCallback into its onStart, and reported Binding Band - which
       makes trapping hit harder, not last longer - as an extender. */
    for (const m of src.matchAll(/^(\t+)durationCallback\([^)]*\)\s*\{\n([\s\S]*?)\n\1\}/gm)) {
      for (const h of m[2].matchAll(/hasItem\('([a-z0-9]+)'\)/g)) extendedBy.add(h[1]);
    }
  }
  extract.itemTraits = {};
  for (const [k, b] of Object.entries(itemTs)) {
    const t = {};
    if (/\.useItem\(|\.eatItem\(/.test(b)) t.usesUp = true;
    if (/^\t\tonTerrainChange\b/m.test(b)) t.terrainSeed = true;
    if (/^\t\tonBasePower\b/m.test(b) && /move\.type === '/.test(b)) t.typeBoost = true;
    if (extendedBy.has(k)) t.extends = true;
    if (Object.keys(t).length) extract.itemTraits[k] = t;
  }
  fs.writeFileSync(EXTRACT, JSON.stringify(extract, null, 1) + '\n');
  return extract;
}

// --- deriving ---------------------------------------------------------------------------------------
function modChain(extract, key) {
  const chain = []; let r = regOf(key);
  while (r) { chain.unshift(extract.mods[modKey(r)]); r = r.inherits && regOf(r.inherits); }
  return chain;   // oldest ancestor first; later entries override earlier ones
}
/* formats-data is a FULL table in every mod (not a diff), so the regulation's own file decides. */
function legalEntries(extract, key) {
  const f = modOf(extract, key).formats;
  return Object.keys(f).filter(k => f[k] && extract.dex[k] && extract.dex[k].num > 0);
}
function roster(extract, key) { return new Set(legalEntries(extract, key).map(k => extract.dex[k].num)); }
function items(extract, key) {
  const res = Object.fromEntries(Object.entries(extract.items).map(([k, v]) => [k, v.ns]));
  for (const m of modChain(extract, key)) for (const [k, v] of Object.entries(m.items)) res[k] = v;
  return new Set(Object.keys(res).filter(k => res[k] === null));
}
function learnsetsFor(extract, key) {
  const ls = {};
  for (const m of modChain(extract, key)) Object.assign(ls, m.learnsets);
  return ls;
}
/* The overrides that make a regulation's move differ from Scarlet/Violet. Only fields that actually
   differ are kept: championsregmb sets Strength Sap back to 10 PP, which IS the SV value, so in M-B
   Strength Sap has no override at all. */
function moveOverrides(extract, key) {
  const merged = {};
  for (const m of modChain(extract, key)) for (const [k, v] of Object.entries(m.moves)) merged[k] = Object.assign({}, merged[k], v);
  const out = {};
  for (const [k, o] of Object.entries(merged)) {
    const sv = extract.moves[k]; if (!sv) continue;
    const d = {};
    if (o.basePower !== undefined && o.basePower !== sv.basePower) d.bp = o.basePower;
    if (o.pp !== undefined && o.pp !== sv.pp) d.pp = o.pp;
    if (o.accuracy !== undefined && o.accuracy !== sv.accuracy) d.acc = o.accuracy;
    if (o.type && o.type !== sv.type) d.type = o.type;
    if (o.flags) {
      const add = o.flags.filter(f => !sv.flags.includes(f)), rem = sv.flags.filter(f => !o.flags.includes(f));
      if (add.length) d.flagsAdd = add;
      if (rem.length) d.flagsRemove = rem;
    }
    if (o.behaviour) d.behaviour = true;
    if (Object.keys(d).length) out[k] = d;
  }
  return out;
}
/* Each field that differs between two regulations' view of a move, as {move, field, from, to}. A
   regulation with no override for a field has Scarlet/Violet's value, so that is the "from" or "to". */
let regMoveChanges;
function makeRegMoveChanges(extract) {
  regMoveChanges = (fromKey, toKey) => {
    const a = moveOverrides(extract, fromKey), b = moveOverrides(extract, toKey), out = [];
    const FIELD = { bp: 'basePower', pp: 'pp', acc: 'accuracy', type: 'type' };
    for (const k of [...new Set([...Object.keys(a), ...Object.keys(b)])].sort()) {
      const sv = extract.moves[k]; if (!sv) continue;
      for (const f of Object.keys(FIELD)) {
        const from = (a[k] && a[k][f] !== undefined) ? a[k][f] : sv[FIELD[f]];
        const to = (b[k] && b[k][f] !== undefined) ? b[k][f] : sv[FIELD[f]];
        if (from !== to) out.push({ move: sv.name, field: FIELD[f], from, to });
      }
    }
    return out;
  };
}
/* The ability overrides in force in a regulation: its mod over everything it inherits. */
function abilityOverrides(extract, key) {
  const out = {};
  for (const m of modChain(extract, key)) for (const [k, v] of Object.entries(m.abilities || {})) out[k] = v;
  return out;
}
/* What changed for abilities between two regulations: an ability made available, a change to how one
   works, or a change taken back. */
function abilityChanges(extract, fromKey, toKey) {
  const a = abilityOverrides(extract, fromKey), b = abilityOverrides(extract, toKey), out = [];
  for (const k of [...new Set([...Object.keys(a), ...Object.keys(b)])].sort()) {
    const nm = (extract.abilities[k] || {}).name || k;
    const x = a[k], y = b[k];
    if (y && y.available && !(x && x.available)) { out.push({ ability: nm, id: k, kind: 'available' }); continue; }
    if (x && x.available && !(y && y.available)) { out.push({ ability: nm, id: k, kind: 'unavailable' }); continue; }
    const cx = x ? x.code : '', cy = y ? y.code : '';
    if (cx !== cy) out.push({ ability: nm, id: k, kind: cy ? 'changed' : 'reverted' });
  }
  return out;
}
function sidOf(extract, k) { const d = extract.dex[k]; return d.base ? toID(d.base) + '-' + toID(d.forme) : toID(d.name); }

function readApp() {
  const src = lf(fs.readFileSync(APP, 'utf8'));   // see writeOrCheck: a Windows checkout is CRLF
  const MA = eval('[' + src.match(/const CHAMPIONS_IDS_MA=new Set\(\[([^\]]*)\]\)/)[1] + ']');
  const NEW = eval('[' + src.match(/const REG_MB_NEW=\[([^\]]*)\]/)[1] + ']');
  // The M-B item and move sets live either as the original hand-typed Set or, after the first run,
  // inside CHAMPIONS_*_BY_REG. Read whichever is present.
  const byReg = (name) => { const m = src.match(new RegExp('const ' + name + '=(\\{[^\\n]*\\});')); return m ? JSON.parse(m[1]) : null; };
  const itemsByReg = byReg('CHAMPIONS_ITEMS_BY_REG'), movesByReg = byReg('CHAMPIONS_MOVES_BY_REG');
  const hand = (name) => { const m = src.match(new RegExp('const ' + name + "=new Set\\('([^']*)'")); return m ? m[1].split(',') : null; };
  const mcNew = src.match(/const REG_MC_NEW=\[([^\]]*)\]/);
  const ovByReg = byReg('CHAMP_MOVE_OVERRIDES');
  return {
    src, rosterMB: new Set([...MA, ...NEW]),
    rosterMC: mcNew ? new Set([...MA, ...NEW, ...eval('[' + mcNew[1] + ']')]) : null,
    itemsMC: itemsByReg && itemsByReg['reg-mc'] ? new Set(itemsByReg['reg-mc'].split(',')) : null,
    movesMC: movesByReg && movesByReg['reg-mc'] ? new Set(movesByReg['reg-mc'].split(',')) : null,
    ovMC: ovByReg ? ovByReg['reg-mc'] : null,
    itemsMB: new Set(itemsByReg ? itemsByReg['reg-mb'].split(',') : hand('CHAMPIONS_ITEMS')),
    movesMB: new Set(movesByReg ? movesByReg['reg-mb'].split(',') : hand('CHAMPIONS_MOVES')),
  };
}

const setEq = (a, b) => a.size === b.size && [...a].every(x => b.has(x));
const minus = (a, b) => [...a].filter(x => !b.has(x)).sort((x, y) => (typeof x === 'number' ? x - y : String(x).localeCompare(String(y))));

(async () => {
  if (CHECK && !fs.existsSync(EXTRACT)) throw new Error('--check needs the committed snapshot, data/showdown-champions-extract.json');
  // --check never refreshes: it answers "does what is committed still follow from what is committed".
  const extract = (!CHECK && (REFRESH || !fs.existsSync(EXTRACT))) ? await refresh() : JSON.parse(fs.readFileSync(EXTRACT, 'utf8'));
  const app = readApp();
  makeRegMoveChanges(extract);

  // --- the trust anchor: M-B must reproduce what the app already holds ---------------------------
  const rMB = roster(extract, 'reg-mb'), iMB = items(extract, 'reg-mb');
  if (!setEq(rMB, app.rosterMB)) {
    throw new Error('REFUSING TO WRITE: the derived M-B roster no longer matches the one in the app.\n' +
      '  in the app only: ' + minus(app.rosterMB, rMB).join(',') + '\n  derived only: ' + minus(rMB, app.rosterMB).join(','));
  }
  if (!setEq(iMB, app.itemsMB)) {
    throw new Error('REFUSING TO WRITE: the derived M-B items no longer match the ones in the app.\n' +
      '  in the app only: ' + minus(app.itemsMB, iMB).join(',') + '\n  derived only: ' + minus(iMB, app.itemsMB).join(','));
  }
  console.log('verified: derived M-B roster (' + rMB.size + ') and items (' + iMB.size + ') match the app exactly');

  // --- M-C ------------------------------------------------------------------------------------------
  const rMC = roster(extract, 'reg-mc'), iMC = items(extract, 'reg-mc');
  const removedSpecies = minus(rMB, rMC);
  if (removedSpecies.length) {
    throw new Error('Regulation M-C REMOVES species (' + removedSpecies.join(',') + '). The app builds each roster by adding\n' +
      '  to the one before it, so this needs a full set rather than REG_MC_NEW — extend the generator.');
  }
  const addedSpecies = minus(rMC, rMB);

  // Items: M-A is M-B minus what the cached M-A diff says arrived in M-B.
  const maDiff = JSON.parse(fs.readFileSync(MA_ITEMS, 'utf8'));
  const iMA = new Set([...iMB].filter(k => !maDiff.added.some(a => a.key === k)).concat(maDiff.removed.map(r => r.key)));
  const itemsAdded = minus(iMC, iMB), itemsRemoved = minus(iMB, iMC);

  // Usable moves: M-B keeps its original list; M-C adds everything Showdown says an M-C Pokemon learns.
  const lsMC = learnsetsFor(extract, 'reg-mc');
  const usableMC = new Set(app.movesMB);
  for (const k of legalEntries(extract, 'reg-mc')) (lsMC[k] || []).forEach(m => usableMC.add(m));
  const movesAdded = minus(usableMC, app.movesMB);

  const ovMC = moveOverrides(extract, 'reg-mc'), ovMB = moveOverrides(extract, 'reg-mb');
  const moveChangesMBtoMC = Object.keys(Object.assign({}, ovMC, ovMB)).filter(k => JSON.stringify(ovMC[k]) !== JSON.stringify(ovMB[k])).sort();

  // --- the learnset export ---------------------------------------------------------------------------
  const EX = JSON.parse(fs.readFileSync(EXPORT, 'utf8'));
  // Strip any reg-mc and reg-md from a previous run so reruns are idempotent rather than cumulative.
  for (const rec of Object.values(EX)) {
    rec.learnedBy.forEach(e => { e.legalIn = e.legalIn.filter(r => r !== 'reg-mc' && r !== 'reg-md'); });
    rec.learnedBy = rec.learnedBy.filter(e => e.legalIn.length);
  }
  for (const k of Object.keys(EX)) if (!EX[k].learnedBy.length) delete EX[k];

  // Existing rows, by sid, with the moves they had in M-B — the carry-forward for Floette-Eternal.
  const rowsMB = {};
  for (const [mv, rec] of Object.entries(EX)) for (const e of rec.learnedBy) {
    if (!e.legalIn.includes('reg-mb')) continue;
    (rowsMB[e.sid] = rowsMB[e.sid] || { species: e.species, num: e.num, moves: new Set() }).moves.add(mv);
  }
  const legalMC = legalEntries(extract, 'reg-mc');
  const carried = [];
  const rowsMC = {};
  /* A row exists for every legal entry with a movepool of its OWN. Megas and battle formes share
     their base's and have no row — the existing export was already built that way (verified: the
     83 legal M-B entries without a row are exactly the ones with no learnset of their own). */
  for (const k of legalMC) {
    const sid = sidOf(extract, k), d = extract.dex[k];
    if (lsMC[k]) rowsMC[sid] = { species: d.name, num: d.num, moves: new Set(lsMC[k]) };
  }
  // Rows Showdown cannot give a movepool for, but which are still legal: carry M-B forward unchanged.
  for (const [sid, row] of Object.entries(rowsMB)) {
    if (rowsMC[sid]) continue;
    if (!rMC.has(row.num)) continue;
    rowsMC[sid] = { species: row.species, num: row.num, moves: new Set(row.moves) };
    carried.push(row.species);
  }
  for (const [sid, row] of Object.entries(rowsMC)) {
    for (const mv of row.moves) {
      if (!EX[mv]) {
        const info = extract.moves[mv];
        if (!info) continue;   // a move the base table does not know cannot be described; skip it
        EX[mv] = { name: info.name, type: info.type, category: info.category, learnedBy: [] };
      }
      let e = EX[mv].learnedBy.find(x => x.sid === sid);
      if (!e) { e = { species: row.species, num: row.num, sid, methods: ['TM'], legalIn: [] }; EX[mv].learnedBy.push(e); }
      if (!e.legalIn.includes('reg-mc')) e.legalIn.push('reg-mc');
    }
  }
  // --- M-D -------------------------------------------------------------------------------------------
  /* Trust anchor 2: M-C, rebuilt from its pinned commit, must be what the app already holds. */
  if (app.rosterMC) {
    const bad = [];
    if (!setEq(rMC, app.rosterMC)) bad.push('roster');
    if (app.itemsMC && !setEq(iMC, app.itemsMC)) bad.push('items');
    if (app.movesMC && !setEq(usableMC, app.movesMC)) bad.push('usable moves');
    if (app.ovMC && JSON.stringify(app.ovMC) !== JSON.stringify(ovMC)) bad.push('move values');
    if (bad.length) throw new Error('REFUSING TO WRITE: M-C rebuilt from ' + MC_REF.slice(0, 7) + ' no longer matches the app: ' + bad.join(', '));
    console.log('verified: M-C rebuilt from its pinned commit matches the app (roster, items, usable moves, move values)');
  }
  const rMD = roster(extract, 'reg-md'), iMD = items(extract, 'reg-md');
  const lostMD = minus(rMC, rMD);
  if (lostMD.length) throw new Error('Regulation M-D REMOVES species (' + lostMD.join(',') + '): the app adds to the roster before; extend the generator.');
  const addedMD = minus(rMD, rMC);
  const itemsAddedMD = minus(iMD, iMC), itemsRemovedMD = minus(iMC, iMD);
  /* Trust anchor 3: what M-D adds must be exactly Showdown's M-C ban list. */
  {
    const ban = (extract.mcBanlist || []).map(toID);
    const banSpeciesNums = new Set(ban.filter(k => extract.dex[k]).map(k => extract.dex[k].num).filter(n => !rMC.has(n)));
    const banItems = new Set(ban.filter(k => extract.items[k]));
    const sp = setEq(new Set(addedMD), banSpeciesNums), it = setEq(new Set(itemsAddedMD), banItems);
    if (!sp || !it) throw new Error('REFUSING TO WRITE: M-D minus M-C is not Showdown\'s M-C ban list.\n' +
      '  species derived ' + addedMD.join(',') + ' vs banned ' + [...banSpeciesNums].sort((a, b) => a - b).join(',') + '\n' +
      '  items derived ' + itemsAddedMD.join(',') + ' vs banned ' + [...banItems].sort().join(','));
    console.log('verified: M-D adds exactly Showdown\'s M-C ban list (' + addedMD.length + ' species, ' + itemsAddedMD.length + ' items)');
  }
  const lsMD = learnsetsFor(extract, 'reg-md');
  const legalMD = legalEntries(extract, 'reg-md');
  const rowsMD = {}, carriedMD = [];
  for (const k of legalMD) {
    const sid = sidOf(extract, k), d = extract.dex[k];
    if (lsMD[k]) rowsMD[sid] = { species: d.name, num: d.num, moves: new Set(lsMD[k]) };
  }
  for (const [sid, row] of Object.entries(rowsMC)) {
    if (rowsMD[sid] || !rMD.has(row.num)) continue;
    rowsMD[sid] = { species: row.species, num: row.num, moves: new Set(row.moves) };
    carriedMD.push(row.species);
  }
  for (const [sid, row] of Object.entries(rowsMD)) {
    for (const mv of row.moves) {
      if (!EX[mv]) {
        const info = extract.moves[mv];
        if (!info) continue;
        EX[mv] = { name: info.name, type: info.type, category: info.category, learnedBy: [] };
      }
      let e = EX[mv].learnedBy.find(x => x.sid === sid);
      if (!e) { e = { species: row.species, num: row.num, sid, methods: ['TM'], legalIn: [] }; EX[mv].learnedBy.push(e); }
      if (!e.legalIn.includes('reg-md')) e.legalIn.push('reg-md');
    }
  }
  /* The same rule M-C used: everything usable before, plus what M-D's Pokemon learn. A move with no
     learner in Showdown's M-D data is not taken out of the game on that evidence alone - Spore and
     Soft-Boiled came from M-B's older list, which Showdown's learnsets never matched exactly. */
  const usableMD = new Set([...usableMC, ...Object.values(rowsMD).flatMap(r => [...r.moves]).filter(m => extract.moves[m])]);
  const ovMD = moveOverrides(extract, 'reg-md');
  /* Learnset changes M-C -> M-D, for Pokemon in both. Both ends are Showdown's, so a difference is a
     change between the two commits. */
  const learnsetChangesMD = [];
  for (const [sid, row] of Object.entries(rowsMD)) {
    const before = rowsMC[sid]; if (!before) continue;
    const gained = [...row.moves].filter(m => !before.moves.has(m)).sort(), lost = [...before.moves].filter(m => !row.moves.has(m)).sort();
    if (gained.length || lost.length) learnsetChangesMD.push({ species: row.species, sid, gained, lost });
  }

  /* Trust anchor 4: every line of the official patch notes is in Showdown's data. */
  const notes = PATCH_NOTES['reg-mc->reg-md'];
  const sidByName = n => { const k = Object.keys(extract.dex).find(x => extract.dex[x].name === n); return k ? sidOf(extract, k) : null; };
  const moveValChanges = regMoveChanges('reg-mc', 'reg-md');
  const ovMCx = moveOverrides(extract, 'reg-mc');
  const abChanges = abilityChanges(extract, 'reg-mc', 'reg-md');
  const missing = [];
  for (const [mv, [from, to]] of Object.entries(notes.accuracy)) {
    const nm = (extract.moves[mv] || {}).name;
    if (!moveValChanges.some(c => c.move === nm && c.field === 'accuracy' && c.from === from && c.to === to)) missing.push(nm + ' accuracy ' + from + '->' + to);
  }
  for (const mv of Object.keys(notes.effects)) {
    const a = JSON.stringify((ovMCx[mv] || {}).behaviour || null), b = JSON.stringify((ovMD[mv] || {}).behaviour || null);
    if (a === b) missing.push((extract.moves[mv] || {}).name + ' effect');
  }
  const declaredPairs = new Set();
  for (const [mv, names] of Object.entries(notes.learnsets)) for (const n of names) {
    const sid = sidByName(n);
    if (!sid || !rowsMD[sid] || !rowsMD[sid].moves.has(mv) || (rowsMC[sid] && rowsMC[sid].moves.has(mv))) missing.push(n + ' gains ' + mv);
    else declaredPairs.add(sid + '|' + mv);
  }
  for (const ab of Object.keys(notes.abilities)) if (!abChanges.some(c => c.id === ab && c.kind === 'changed')) missing.push(ab + ' rework');
  if (missing.length) throw new Error('REFUSING TO WRITE: the official M-D patch notes say these changed, and Showdown\'s data does not show it:\n  ' + missing.join('\n  '));
  console.log('verified: every line of the official M-D patch notes is in Showdown\'s data');
  const declaredMoveVals = moveValChanges.filter(c => Object.keys(notes.accuracy).some(k => (extract.moves[k] || {}).name === c.move && c.field === 'accuracy'));
  const corrections = {
    moveValues: moveValChanges.filter(c => !declaredMoveVals.includes(c)),
    moveEffects: [...new Set([...Object.keys(ovMCx), ...Object.keys(ovMD)])].filter(k => !notes.effects[k] &&
      JSON.stringify((ovMCx[k] || {}).behaviour || null) !== JSON.stringify((ovMD[k] || {}).behaviour || null)).sort().map(k => (extract.moves[k] || {}).name || k),
    abilities: abChanges.filter(c => !notes.abilities[c.id]).map(c => c.ability + ' (' + c.kind + ')'),
    learnsets: [],
  };
  const undeclaredLearnKeys = [];
  for (const ch of learnsetChangesMD) {
    const row = rowsMD[ch.sid];
    ch.gained.filter(m => !declaredPairs.has(ch.sid + '|' + m)).forEach(m => { corrections.learnsets.push(ch.species + ' +' + m); undeclaredLearnKeys.push(row.num + '|' + m); });
    ch.lost.forEach(m => { corrections.learnsets.push(ch.species + ' -' + m); undeclaredLearnKeys.push(row.num + '|' + m); });
  }

  /* Trust anchor 5: every launch change Game8 lists is in Showdown's launch-era data (M-B's view). */
  const ovLaunch = moveOverrides(extract, 'reg-mb');
  const launchMissing = [];
  for (const [k, want] of Object.entries(LAUNCH_NOTES.moves)) {
    const o = ovLaunch[k] || {}, nm = (extract.moves[k] || {}).name || k;
    if (want.bp !== undefined && o.bp !== want.bp) launchMissing.push(nm + ' power ' + want.bp);
    if (want.acc !== undefined && o.acc !== want.acc) launchMissing.push(nm + ' accuracy ' + want.acc);
    if (want.type !== undefined && o.type !== want.type) launchMissing.push(nm + ' type ' + want.type);
    if (want.tag && !(o.flagsAdd || []).includes(want.tag)) launchMissing.push(nm + ' ' + want.tag);
    if (want.effect && !o.behaviour) launchMissing.push(nm + ' effect');
  }
  const abLaunch = abilityOverrides(extract, 'reg-mb');
  for (const k of Object.keys(LAUNCH_NOTES.abilities)) if (!abLaunch[k] || !abLaunch[k].code) launchMissing.push(k + ' ability');
  if (launchMissing.length) throw new Error('REFUSING TO WRITE: Game8 lists these launch changes and Showdown\'s data does not show them:\n  ' + launchMissing.join('\n  '));
  console.log('verified: all ' + Object.keys(LAUNCH_NOTES.moves).length + ' launch move changes Game8 lists are in Showdown\'s data');
  const FIELDS = { bp: 'basePower', pp: 'pp', acc: 'accuracy', type: 'type' };
  const launch = { moves: [], tags: [], effects: [], abilitiesNew: [], abilitiesChanged: [], rules: LAUNCH_NOTES.rules };
  for (const k of Object.keys(ovLaunch).sort()) {
    const o = ovLaunch[k], sv = extract.moves[k]; if (!sv) continue;
    for (const f of Object.keys(FIELDS)) if (o[f] !== undefined) launch.moves.push({ move: sv.name, field: FIELDS[f], from: sv[FIELDS[f]], to: o[f] });
    if (o.flagsAdd || o.flagsRemove) launch.tags.push({ move: sv.name, add: o.flagsAdd || [], remove: o.flagsRemove || [] });
    if (o.behaviour) launch.effects.push(k);
  }
  for (const [k, v] of Object.entries(abLaunch).sort()) {
    const nm = (extract.abilities[k] || {}).name || k;
    if (v.available) launch.abilitiesNew.push(nm);
    else if (LAUNCH_NOTES.abilities[k]) launch.abilitiesChanged.push({ name: nm, change: LAUNCH_NOTES.abilities[k] });
  }
  const launchUnconfirmed = Object.entries(abLaunch).filter(([k, v]) => !v.available && !LAUNCH_NOTES.abilities[k]).map(([k]) => (extract.abilities[k] || {}).name || k).sort();

  const order = ['reg-ma', 'reg-mb', 'reg-mc', 'reg-md'];
  for (const rec of Object.values(EX)) {
    rec.learnedBy.forEach(e => e.legalIn.sort((a, b) => order.indexOf(a) - order.indexOf(b)));
    rec.learnedBy.sort((a, b) => a.num - b.num || a.sid.localeCompare(b.sid));
  }
  const sorted = Object.fromEntries(Object.keys(EX).sort().map(k => [k, EX[k]]));
  writeOrCheck(EXPORT, JSON.stringify(sorted));

  /* Which M-B -> M-C learnset differences are NOT changes M-C made. M-B's rows came from a different
     source (see the header), so for a species in both regulations, any pair that differs and that
     Showdown did not DECLARE as a change (the only declared learnset change is the championsregmb
     override file) is the two sources disagreeing, not the regulation changing. These are recorded
     separately so they can never be reported as rule changes. */
  const declared = new Set(Object.keys(modOf(extract, 'reg-mb').learnsets));
  const sourceDiff = { onlyShowdown: {}, onlyOldList: {} }, sourceDiffKeys = [];
  for (const [sid, row] of Object.entries(rowsMC)) {
    const before = rowsMB[sid]; if (!before) continue;
    if (declared.has(toID(sid))) continue;
    for (const m of row.moves) if (!before.moves.has(m)) {
      (sourceDiff.onlyShowdown[m] = sourceDiff.onlyShowdown[m] || []).push(row.species); sourceDiffKeys.push(row.num + '|' + m);
    }
    for (const m of before.moves) if (!row.moves.has(m)) {
      (sourceDiff.onlyOldList[m] = sourceDiff.onlyOldList[m] || []).push(row.species); sourceDiffKeys.push(row.num + '|' + m);
    }
  }

  // --- what was derived, for the tests and the changelog ------------------------------------------------
  const nameOf = n => { const e = Object.values(extract.dex).find(d => d.num === n && !d.base); return e ? e.name : '#' + n; };
  const record = {
    note: 'Generated by build/generate-champions.js. Do not edit by hand.',
    showdownCommit: extract.showdownCommit,
    verification: {
      rosterMB: { derived: rMB.size, app: app.rosterMB.size, identical: true },
      itemsMB: { derived: iMB.size, app: app.itemsMB.size, identical: true },
    },
    'reg-mc': {
      size: rMC.size,
      speciesAdded: addedSpecies.map(n => ({ id: n, name: nameOf(n) })),
      speciesRemoved: [],
      formesAdded: legalMC.filter(k => extract.dex[k].base && !modOf(extract, 'reg-mb').formats[k]).map(k => extract.dex[k].name).sort(),
      itemsAdded: itemsAdded.map(k => (extract.items[k] || {}).name || k),
      itemsRemoved: itemsRemoved.map(k => (extract.items[k] || {}).name || k),
      movesNowUsable: movesAdded.map(k => (extract.moves[k] || {}).name || k),
      moveChangesFromMB: moveChangesMBtoMC.map(k => ({ move: (extract.moves[k] || {}).name || k, mb: ovMB[k] || null, mc: ovMC[k] || null })),
      learnsetRowsCarriedForward: carried,
      abilityChangesFromMB: abilityChanges(extract, 'reg-mb', 'reg-mc'),
      declaredLearnsetChanges: [...declared].map(k => ({ species: (extract.dex[k] || {}).name || k,
        gained: (lsMC[k] || []).filter(m => !(modOf(extract, 'reg-mb').learnsets[k] || []).includes(m)),
        lost: (modOf(extract, 'reg-mb').learnsets[k] || []).filter(m => !(lsMC[k] || []).includes(m)) })),
      sourceDifferencesNotRuleChanges: {
        why: 'M-B learnsets came from an older list; M-C follows Showdown. These differ between the two SOURCES, not between the regulations.',
        onlyInShowdown: sourceDiff.onlyShowdown,
        onlyInOldList: sourceDiff.onlyOldList,
      },
    },
  };
  record.verification.rosterMC = { rebuiltFrom: MC_REF, identical: true };
  record.verification.mdAddsMcBanlist = { banlist: extract.mcBanlist, identical: true };
  record.showdownRefs = extract.refs;
  record.launch = { source: 'Game8, List of Changes (Pokemon Champions), read 2026-12-02', checked: LAUNCH_NOTES.moves,
    abilityOverridesNotConfirmed: { why: 'Showdown\'s launch mod overrides these abilities, but no second source lists a change. Not shown as changes.', abilities: launchUnconfirmed } };
  record['reg-md'] = {
    size: rMD.size,
    window: REGS[0].window,
    speciesAdded: addedMD.map(n => ({ id: n, name: nameOf(n) })),
    formesAdded: legalMD.filter(k => extract.dex[k].base && !modOf(extract, 'reg-mc').formats[k]).map(k => extract.dex[k].name).sort(),
    itemsAdded: itemsAddedMD.map(k => (extract.items[k] || {}).name || k),
    itemsRemoved: itemsRemovedMD.map(k => (extract.items[k] || {}).name || k),
    movesNowUsable: minus(usableMD, usableMC).map(k => (extract.moves[k] || {}).name || k),
    movesNoLongerUsable: minus(usableMC, usableMD).map(k => (extract.moves[k] || {}).name || k),
    patchNotes: PATCH_NOTES['reg-mc->reg-md'],
    showdownCorrectionsNotRuleChanges: {
      why: 'Showdown fixed its own copy of the game between the M-C and M-D snapshots. M-D uses these fixes, but the regulation did not make them.',
      moveValues: corrections.moveValues, moveEffects: corrections.moveEffects, abilities: corrections.abilities, learnsets: corrections.learnsets,
    },
    learnsetRowsCarriedForward: carriedMD,
  };
  writeOrCheck(OUT, JSON.stringify(record, null, 1) + '\n');

  function baseStatsTable() {
    const keys = new Set([...legalEntries(extract, 'reg-md'), ...legalEntries(extract, 'reg-mc'), ...legalEntries(extract, 'reg-mb')]);
    const out = {};
    for (const k of [...keys].sort()) {
      const d = extract.dex[k];
      if (!d || !d.bs) throw new Error('no base stats for legal entry ' + k + ' - rerun with --refresh');
      out[k] = d.bs;
    }
    return out;
  }

  function illegalForms(regKey) {
    const f = modOf(extract, regKey).formats;
    const legalSpecies = new Set(legalEntries(extract, regKey).map(k => extract.dex[k].num));
    return Object.keys(f).filter(k => !f[k] && extract.dex[k] && legalSpecies.has(extract.dex[k].num)).sort();
  }

  // --- embed ---------------------------------------------------------------------------------------------
  const q = s => [...s].sort().join(',');
  const block =
    '/*BEGIN-CHAMPIONS-DERIVED*/\n' +
    '/* Everything between these markers is generated by build/generate-champions.js from Showdown\'s\n' +
    '   Champions mods. Do not edit by hand; rerun the generator. REG_MC_NEW is what M-C added to M-B. */\n' +
    'const REG_MC_NEW=' + JSON.stringify(addedSpecies) + '; // Added in Regulation M-C (' + regOf('reg-mc').window + ')\n' +
    'const CHAMPIONS_IDS_MC=new Set([...CHAMPIONS_IDS_MB,...REG_MC_NEW]);\n' +
    'const REG_MD_NEW=' + JSON.stringify(addedMD) + '; // Added in Regulation M-D (' + regOf('reg-md').window + ')\n' +
    'const CHAMPIONS_IDS_MD=new Set([...CHAMPIONS_IDS_MC,...REG_MD_NEW]);\n' +
    'const CHAMPIONS_ITEMS_BY_REG=' + JSON.stringify({ 'reg-md': q(iMD), 'reg-mc': q(iMC), 'reg-mb': q(iMB), 'reg-ma': q(iMA) }) + ';\n' +
    'const CHAMPIONS_MOVES_BY_REG=' + JSON.stringify({ 'reg-md': q(usableMD), 'reg-mc': q(usableMC), 'reg-mb': q(app.movesMB), 'reg-ma': q(app.movesMB) }) + ';\n' +
    'const CHAMP_MOVE_OVERRIDES=' + JSON.stringify({ 'reg-md': ovMD, 'reg-mc': ovMC, 'reg-mb': ovMB, 'reg-ma': ovMB }) + ';\n' +
    '/* Learnset pairs ("dex|move") that differ between M-B and M-C because the two regulations\' learnsets\n' +
    '   came from DIFFERENT SOURCES, not because M-C changed them. The Regulation Changes page must not\n' +
    '   report these as rule changes. See data/champions-regulations.json for the named list. */\n' +
    'const REG_LEARNSET_SOURCE_DIFFS=' + JSON.stringify({ 'reg-mb->reg-mc': [...new Set(sourceDiffKeys)].sort(), 'reg-mc->reg-md': [...new Set(undeclaredLearnKeys)].sort() }) + ';\n' +
    '/* Move values that changed between regulations, with BOTH ends stated. The page cannot work the\n' +
    '   "before" out for itself: an override only exists where a value differs from Scarlet/Violet. */\n' +
    'const REG_MOVE_CHANGES=' + JSON.stringify({ 'reg-ma->reg-mb': [], 'reg-mb->reg-mc': regMoveChanges('reg-mb', 'reg-mc'), 'reg-mc->reg-md': declaredMoveVals }) + ';\n' +
    '/* What a move does differently, in words, from the official patch notes (PATCH_NOTES in the generator). */\n' +
    'const REG_MOVE_EFFECT_CHANGES=' + JSON.stringify({ 'reg-mc->reg-md': Object.entries(notes.effects).map(([k, t]) => ({ move: (extract.moves[k] || {}).name || k, change: t })) }) + ';\n' +
    '/* Abilities a regulation changed, in words, from the official patch notes. Showdown records an ability\n' +
    '   change as code; the generator checks each of these against it. */\n' +
    'const REG_ABILITY_CHANGES=' + JSON.stringify({ 'reg-ma->reg-mb': [], 'reg-mb->reg-mc': [],
      'reg-mc->reg-md': Object.entries(notes.abilities).map(([k, t]) => ({ name: (extract.abilities[k] || {}).name || k, change: t })) }) + ';\n' +
    '/* What Champions changed from Scarlet/Violet at launch, for the Regulations page. Move numbers, tags and the\n' +
    '   moves whose effect changed come from Showdown (the words for an effect are CHAMP_MOVE_TEXT); the battle rules\n' +
    '   and the one ability change come from Game8 (LAUNCH_NOTES in the generator), checked against Showdown. */\n' +
    'const CHAMP_LAUNCH_CHANGES=' + JSON.stringify(launch) + ';\n' +
    '/* Forms and Megas each regulation added, by Showdown name: a new Mega of an existing species, or another\n' +
    '   form of a new one (all three Tatsugiri), which the species roster alone does not show. */\n' +
    'const REG_FORMS_ADDED=' + JSON.stringify({ 'reg-mb->reg-mc': record['reg-mc'].formesAdded, 'reg-mc->reg-md': record['reg-md'].formesAdded }) + ';\n' +
    '/* Base stats for every entry legal in any Champions regulation, keyed by Showdown id, as\n' +
    '   [hp,atk,def,spa,spd,spe]. Speed Tiers and Bulk read only these six numbers, and used to fetch each\n' +
    '   Pokemon\'s full PokeAPI record to get them - 100 to 360 KB apiece, about 70 MB for 351 entries. */\n' +
    'const CHAMP_BASE_STATS=' + JSON.stringify(baseStatsTable()) + ';\n' +
    '/* Entries Showdown EXPLICITLY marks illegal although their species is legal: base Floette (only\n' +
    '   Floette-Eternal is), Pikachu\'s costume and cap forms, Battle Bond Greninja, Galarian Farfetch\'d\n' +
    '   and Mr. Mime, Hisuian Qwilfish and so on. The roster names species, so without this every form of\n' +
    '   a legal species passed formAllowed. Only explicit rulings are listed; a form Showdown does not\n' +
    '   mention is left exactly as it was. */\n' +
    'const CHAMPIONS_ILLEGAL_FORMS_BY_REG=' + JSON.stringify({ 'reg-md': illegalForms('reg-md'), 'reg-mc': illegalForms('reg-mc'), 'reg-mb': illegalForms('reg-mb') }) + ';\n' +
    '/*END-CHAMPIONS-DERIVED*/';
  let src = app.src;
  if (/\/\*BEGIN-CHAMPIONS-DERIVED\*\/[\s\S]*?\/\*END-CHAMPIONS-DERIVED\*\//.test(src)) {
    src = src.replace(/\/\*BEGIN-CHAMPIONS-DERIVED\*\/[\s\S]*?\/\*END-CHAMPIONS-DERIVED\*\//, () => block);
  } else {
    const anchor = src.match(/^const CHAMPIONS_IDS_MB=.*$/m);
    if (!anchor) throw new Error('could not find CHAMPIONS_IDS_MB to insert after');
    src = src.replace(anchor[0], () => anchor[0] + '\n' + block);
  }
  // REG_ITEM_CHANGES: both transitions. M-A->M-B comes from the cache, because championsregma no longer
  // exists upstream and cannot be re-derived; M-B->M-C is derived here.
  const nm = k => JSON.stringify((extract.items[k] || {}).name || k);
  const itemLiteral = '{"reg-ma->reg-mb":{added:[' + maDiff.added.map(a => JSON.stringify(a.name)).join(',') +
    '],removed:[' + maDiff.removed.map(r => JSON.stringify(r.name)).join(',') + ']},' +
    '"reg-mb->reg-mc":{added:[' + itemsAdded.map(nm).join(',') + '],removed:[' + itemsRemoved.map(nm).join(',') + ']},' +
    '"reg-mc->reg-md":{added:[' + itemsAddedMD.map(nm).join(',') + '],removed:[' + itemsRemovedMD.map(nm).join(',') + ']}}';
  if (!/^const REG_ITEM_CHANGES=\{.*?\};$/m.test(src)) throw new Error('REG_ITEM_CHANGES not found');
  src = src.replace(/^const REG_ITEM_CHANGES=\{.*?\};$/m, () => 'const REG_ITEM_CHANGES=' + itemLiteral + ';');
  writeOrCheck(APP, src);
  if (CHECK) {
    if (drift.length) {
      console.error('DRIFT: ' + drift.join(', ') + ' no longer match what the generator produces from the snapshot.\n' +
        '  Rerun: node build/generate-champions.js');
      process.exit(1);
    }
    console.log('check: the generated block, the learnset export and the record all match the snapshot');
    return;
  }

  console.log('Regulation M-C: ' + rMC.size + ' species (+' + addedSpecies.length + '), ' + iMC.size + ' items (+' + itemsAdded.length +
    '), ' + usableMC.size + ' usable moves (+' + movesAdded.length + '), ' + Object.keys(ovMC).length + ' moves differ from Scarlet/Violet');
  console.log('M-B -> M-C move changes: ' + moveChangesMBtoMC.join(', '));
  console.log('learnset rows carried forward (no Showdown movepool): ' + (carried.join(', ') || 'none'));
  console.log('Regulation M-D: ' + rMD.size + ' species (+' + addedMD.length + '), ' + iMD.size + ' items (+' + itemsAddedMD.length +
    '), ' + usableMD.size + ' usable moves, ' + Object.keys(ovMD).length + ' moves differ from Scarlet/Violet');
  console.log('M-C -> M-D (official): ' + declaredMoveVals.length + ' move value changes, ' + Object.keys(notes.effects).length + ' effect changes, ' +
    Object.keys(notes.abilities).length + ' ability changes, ' + declaredPairs.size + ' new learnset pairs');
  console.log('Showdown corrections, not rule changes: moves ' + corrections.moveEffects.join(', ') + '; abilities ' + corrections.abilities.join(', ') +
    '; learnsets ' + corrections.learnsets.length + '; carried forward: ' + (carriedMD.join(', ') || 'none'));
})().catch(e => { console.error(e.message); process.exit(1); });
