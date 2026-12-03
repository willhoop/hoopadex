#!/usr/bin/env node
/* HoopaDex — mutation check
 * Run: node build/mutation-check.js
 *
 * Breaks the shipped app on purpose, one bug at a time, and asserts that the suite which claims to
 * cover that bug actually goes red. Exits non-zero if any mutation survives.
 *
 * WHY THIS EXISTS
 * ---------------
 * On 2026-08-03 the app had 23 suites and 778 assertions, all green. An architecture review applied
 * ten deliberate bugs and ran the whole battery against each one. FIVE SURVIVED:
 *
 *   critical hits at 2.5x instead of 1.5x            all 23 green
 *   STAB at 1.9x instead of 1.5x                     all 23 green
 *   the spread-move reduction deleted                all 23 green
 *   Zacian's historical Attack changed               all 23 green
 *   Venusaur deleted from the Reg M-A roster         all 23 green
 *   Mega Barbaracle given the wrong ability          all 23 green
 *
 * A green suite is evidence that the code has not changed. It is not evidence that the code is
 * right. The only way to know a test defends something is to break that thing and watch the test
 * fail — and having done that once by hand, the check belongs in CI, or it rots.
 *
 * This is a fixed, curated set rather than a general mutation engine. A real engine mutates every
 * operator and reports a percentage; that is a much bigger tool and most of its output would be
 * noise on a 645 KB single-file app. Each entry here is a bug shape that has actually occurred or
 * that would put a wrong number in front of a reader.
 *
 * ADDING ONE: pick a real defect, name the suite that should catch it, and check that it does.
 * If no suite catches it, that is the finding — write the test, do not delete the mutation.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const APP = path.join(ROOT, 'app', 'index.html');
const PRISTINE = fs.readFileSync(APP, 'utf8');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'hoopadex-mutation-'));

// [id, description, find, replace, expected match count, suite that must catch it]
const MUTATIONS = [
  ['M1', 'PAST_STATS: wrong Gen IX Attack for an unpinned species (Zacian)',
    '888:{9:{attack:130}}', '888:{9:{attack:170}}', 1, 'test-past-stats.js'],
  ['M2', 'POKEMON_PAST_TYPES: Mawile was Steel in Gen VI, claim Fire',
    "303:{6:['steel']}", "303:{6:['fire']}", 1, 'test-past-types.js'],
  ['M3', 'GEN1_SPECIAL: Ivysaur Special 80 -> 81',
    'const GEN1_SPECIAL={1:65,2:80,', 'const GEN1_SPECIAL={1:65,2:81,', 1, 'test-gen1-special.js'],
  ['M4', 'ITEM_INTRO_GEN: Absolite is Gen VI, claim Gen V',
    "'absolite':6,", "'absolite':5,", 1, 'test-generation-tables.js'],
  ['M8', 'Type chart: Normal no longer resists through Steel',
    'const CM={normal:{rock:.5,ghost:0,steel:.5}', 'const CM={normal:{rock:.5,ghost:0}', 1, 'test-coverage.js'],
  ['M9', 'Champions: drop Venusaur from the Regulation M-A roster',
    'const CHAMPIONS_IDS_MA=new Set([3,6,9,', 'const CHAMPIONS_IDS_MA=new Set([6,9,', 1, 'test-champions-roster.js'],
  ['M10', 'CHAMP_MEGA_ABILITIES: Mega Barbaracle given the wrong ability',
    "{pokemon:'Mega Barbaracle',ability:'Tough Claws'}",
    "{pokemon:'Mega Barbaracle',ability:'Levitate'}", 1, 'test-mega-abilities.js'],
  ['M11', 'Version stamp disagrees with the newest CHANGELOG entry',
    '<!-- HOOPADEX VERSION: ', '<!-- HOOPADEX VERSION: 9.9 ', 1, 'test-syntax.js'],

  /* Added 2026-08-03 by the engineering review. The eleven above covered 9 of the 27 suites;
     the other 18 had never been proven to fail. Mutating them one at a time found two real
     holes (M12 and M13 below) and confirmed the rest. */
  ['M13', "Routing: restoreHash goes back to its own copy of the '#' strip",
    '  const h=hashPath();', "  const h=(location.hash||'').replace(/^#/,'');", 1, 'test-hash-routing.js'],
  ['M14', 'Bulk: the HP constant changes from 75 to 70',
    'return isHP ? base+75+sp', 'return isHP ? base+70+sp', 1, 'test-bulk-split.js'],
  /* M15, M80 and M120 guarded HoopaDex's own calculator, removed in 5.73; they now guard what replaced it. */
  ['M15', "Champions opens Showdown's Generation IX calculator instead of its Champions one",
    "  if(isChampionsMode)return 'https://calc.pokemonshowdown.com/champions.html';\n", "", 1, 'test-site-design.js'],
  ['M16', 'Team editor: EVs typed into Sp. Atk land on Sp. Def',
    "const EDIT_STAT_KEY={hp:'hp',atk:'attack',def:'defense',spa:'special-attack'",
    "const EDIT_STAT_KEY={hp:'hp',atk:'attack',def:'defense',spa:'special-defense'", 1, 'test-team-edit-stats.js'],
  ['M17', 'Paste import: an imported Sp. Def EV lands on Sp. Atk',
    "const PASTE_STATKEY={hp:'hp',atk:'attack',def:'defense',spa:'special-attack',spd:'special-defense'",
    "const PASTE_STATKEY={hp:'hp',atk:'attack',def:'defense',spa:'special-attack',spd:'special-attack'",
    1, 'test-paste-import.js'],
  ['M18', 'Weather: Sand Stream names the wrong extending item',
    "'sand-stream':  {weather:'a sandstorm', rock:'Smooth Rock'}",
    "'sand-stream':  {weather:'a sandstorm', rock:'Icy Rock'}", 1, 'test-weather-duration.js'],
  ['M19', 'Search: DEX_TYPES loses a type',
    "const DEX_TYPES=['normal','fire',", "const DEX_TYPES=['fire',", 1, 'test-dex-search.js'],
  ['M20', 'Forms: baseSpeciesId stops splitting on hyphens',
    "const parts=String(formName).toLowerCase().split('-');",
    'const parts=[String(formName).toLowerCase()];', 1, 'test-form-names.js'],
  ['M21', 'Regulation items: an item is dropped from the M-A to M-B diff',
    '{added:["Barbaracite","Big Root",', '{added:["Big Root",', 1, 'test-regulation-items.js'],
  ['M22', 'Ability text: the restatement threshold drops from 0.7 to 0.3',
    'return hit.length/short.length>=(threshold===undefined?0.7:threshold);',
    'return hit.length/short.length>=(threshold===undefined?0.3:threshold);', 1, 'test-ability-desc.js'],
  ['M23', 'Palette: colourblind mode loses its distinct up colour',
    '--eff-up-solid:#3987e5', '--eff-up-solid:#ff0000', 1, 'test-viz-palette.js'],
  ['M24', 'Speed tiers: the neutral-nature Scarf column is computed from the boosting figure',
    "{key:'scarfn', label:'32 SP + Scarf', hint:'neutral nature, 32 SP, Choice Scarf', f:b=>Math.floor((b+20+32)*1.5)}",
    "{key:'scarfn', label:'32 SP + Scarf', hint:'neutral nature, 32 SP, Choice Scarf', f:b=>Math.floor(Math.floor((b+20+32)*1.1)*1.5)}",
    1, 'test-stat-formula-doc.js'],
  ['M25', 'Speed tiers: the roster goes back to species only, dropping every Mega and form',
    '  const roster=calcRoster();\n  const _spCount',
    '  const roster=master.filter(function(p){return CHAMPIONS_IDS.has(p.id)});\n  const _spCount',
    1, 'test-speed-tiers.js'],
  ['M26', 'Bulk: the roster goes back to species only, dropping every Mega and form',
    '  const roster=calcRoster();\n  const _bkCount',
    '  const roster=master.filter(function(m){return CHAMPIONS_IDS.has(m.id)});\n  const _bkCount',
    1, 'test-speed-tiers.js'],
  ['M27', 'Forms: the Legends Z-A mega suffix loses its case, so two Pokémon share one name',
    ":name.includes('-mega-z')?' Z-A'", ":name.includes('-mega-zzz')?' Z-A'", 1, 'test-form-names.js'],
  ['M28', 'Forms: a Mega no longer has to have a legal Mega Stone, so Z-A megas return',
    'if(need&&isChampionsMode&&!CHAMPIONS_ITEMS.has(need))return false;',
    'if(false)return false;', 1, 'test-form-names.js'],
  ['M29', 'Forms: battle-only formes become selectable, so Ash-Greninja returns',
    'if(FORM_BATTLE_ONLY.has(flat))return false;', 'if(false)return false;', 1, 'test-form-names.js'],
  ['M30', 'Typing list: formes are dropped at the source again, so Fire/Dragon answers nothing',
    'const set=new Set(list.filter(n=>n>0));', 'const set=new Set(list.filter(n=>n>0&&n<=10000));',
    1, 'test-dual-typing.js'],
  ['M31', 'Typing list: genMax is re-applied to the forme id, which rejects every forme',
    '      return _tcRoster.has(id);', '      return id<=genMax&&_tcRoster.has(id);',
    1, 'test-dual-typing.js'],
  ['M36', 'Learnsets: a failed load is cached again, so Champions legality can never recover',
    '      _champLSLoading=null;   // let the next call try again instead of replaying the failure',
    '      /* cache the failure */', 1, 'test-champions-roster.js'],

  /* Interactions. These are the bug shapes that would put a WRONG statement about a mechanic in
     front of a reader while every page still rendered and every other suite stayed green — which
     is the whole reason this table exists rather than a regex that checks the functions are
     present. */
  ['M37', 'Ability text: the generation filter is dropped, so every generation gets the newest wording',
    '  const within=en.filter(function(e){return VG_GEN[e.version_group.name]<=genNum});',
    '  const within=en;', 1, 'test-interactions.js'],
  ['M38', 'Ability text: the newest matching wording is replaced by the oldest',
    'pool.forEach(function(e){if(VG_GEN[e.version_group.name]>=VG_GEN[best.version_group.name])best=e});',
    'pool.forEach(function(e){if(VG_GEN[e.version_group.name]<=VG_GEN[best.version_group.name])best=e});',
    1, 'test-interactions.js'],
  ['M39', 'Flag members stop being cut to the generation — Mega Launcher boosts Terrain Pulse in Gen VI',
    '  return (IX.flagMoves[flag]||[]).filter(function(x){return x[1]<=genNum});',
    '  return (IX.flagMoves[flag]||[]);', 1, 'test-interactions.js'],
  ['M40', 'Mega Launcher boosts pulse moves by 1.2 instead of 1.5',
    '"mega-launcher":{"rules":[{"flag":"pulse","kind":"boost","mult":1.5}]',
    '"mega-launcher":{"rules":[{"flag":"pulse","kind":"boost","mult":1.2}]', 1, 'test-interactions.js'],
  ['M41', 'Intimidate immunity loses its start generation, so Gen VII is told Scrappy resists it',
    'if(rec.intimidate===\'blocks\'&&(!rec.intimidateFrom||genNum>=rec.intimidateFrom)){',
    'if(rec.intimidate===\'blocks\'){', 1, 'test-interactions.js'],
  ['M42', 'A resist is printed as its raw factor, so Punk Rock "takes 50% MORE damage"',
    "case 'resist':  return 'Takes '+(r.mult?Math.round((1-r.mult)*100)+'% less':'less')+' damage from '+f.noun;",
    "case 'resist':  return 'Takes '+(r.mult?Math.round(r.mult*100)+'% less':'less')+' damage from '+f.noun;",
    1, 'test-interactions.js'],
  ['M43', 'The stale-multiplier guard inverts, so PokeAPI\'s 1.33x sits next to the derived 1.3',
    '    return !mults.some(function(m){return Math.abs(m-n)<0.02});',
    '    return mults.some(function(m){return Math.abs(m-n)<0.02});', 1, 'test-interactions.js'],
  /* M44 used to mutate the removes/strips guard inside moveInteractions(), which was deleted in
     5.45 along with the renderer that printed its output under a move. The invariant it protected
     is still real and still rendered — a rule about the HOLDER's own moves has to read as one, or
     "Long Reach" appears in a list of things that happen to your move — so it moves to the
     surviving function that states it. */
  ['M44', 'A holder-side rule stops saying it is one, so Long Reach reads as a punisher',
    "        else if(r.kind==='removes')out.push({t:who+' removes it'});",
    "        else if(r.kind==='removes')out.push({t:who});", 1, 'test-interactions.js'],
  ['M45', 'The embedded interaction table goes stale against the generated one',
    '"mega-launcher":{"rules"', '"mega-launcher-x":{"rules"', 1, 'test-interactions.js'],
  ['M46', 'Move tags stop being cut to the generation, so Gen V is told Mega Launcher boosts pulses',
    '      if(rec.gen&&rec.gen>genNum)return;\n      (rec.rules||[]).forEach(function(r){\n        if(r.flag!==flag)return;',
    '      (rec.rules||[]).forEach(function(r){\n        if(r.flag!==flag)return;', 1, 'test-move-tags.js'],
  ['M47', 'A move opened before the calc engine loads claims no flags again',
    "  return String(IX.moveFlags[slug]||'').split(' ').filter(function(f){return f&&MOVE_TAG_NOTE[f]});",
    '  return [];', 1, 'test-move-tags.js'],
  /* ASCII-only anchor on purpose. index.html stores non-ASCII as \uXXXX escapes, so an anchor
     containing a literal "·" matches zero times and the mutation silently stops testing anything —
     which the runner reports as a SKIP and a failed run, correctly, but is still an hour wasted. */
  ['M48', 'The tag tooltip stops escaping quotes and can break out of the title attribute',
    ".replace(/\"/g,'&quot;')+'\">'+i.label",
    "+'\">'+i.label", 1, 'test-move-tags.js'],
  /* M49 tested the ranking that hoisted boosts above the tooltip's cap. Both the cap and the
     ranking were deleted in 5.42 along with the twenty trigger rows that made them necessary, so
     the mutation has nothing left to break. Replaced rather than removed: the invariant it was
     really protecting — that the useful entries are not crowded out by the generic ones — still
     exists, and is now enforced at the filter instead of at the cap. */
  ['M49', 'The tag tooltip stops filtering triggers, so contact fills with Gooey and nineteen others',
    'const cons=ixFlagConsequences(f,genNum).filter(function(c){return !c.trigger});',
    'const cons=ixFlagConsequences(f,genNum);', 1, 'test-move-tags.js'],
  /* M94 was here and is deleted, not repaired. It reinstated the "affects" rows under a move; the
     renderer that could print them no longer exists (5.45), so there is nothing left to break. A
     mutation whose target has been deliberately removed is not a gap in the tests — the same call
     that was made for M86 and M49. test-interactions.js now asserts the functions are absent. */
  /* 5.43 — spread moves. Champions is doubles, so "how many does it hit" is a first-order fact
     about a move, and every one of these mutations puts a wrong one in front of a reader. */
  ['M95', 'Gen III stops halving spread damage and takes the modern three quarters',
    "  return g===3?0.5:0.75;", '  return 0.75;', 1, 'test-spread-moves.js'],
  ['M96', 'A spread reduction is claimed in Gen I and II, where double battles did not exist',
    '  if(g<3)return null;      // double battles did not exist yet', '  if(false)return null;',
    1, 'test-spread-moves.js'],
  ['M97', 'Earthquake stops warning that it hits your own partner',
    "const SPREAD_TARGETS={allAdjacentFoes:'both opponents',allAdjacent:'both opponents and your partner'};",
    "const SPREAD_TARGETS={allAdjacentFoes:'both opponents',allAdjacent:'both opponents'};",
    1, 'test-spread-moves.js'],
  ['M98', 'A status spread move is given a damage multiplier it has no damage to apply',
    "if(m.category==='Status')return {target:m.target,hits:SPREAD_TARGETS[m.target],mult:null};",
    '', 1, 'test-spread-moves.js'],
  ['M99', 'The badge caches Gen IX instead of re-reading the generation on screen',
    'mult:spreadMultForGen(getDataGenNum())', 'mult:spreadMultForGen(9)', 1, 'test-spread-moves.js'],
  ['M100', 'A move with no other tags loses its spread badge, hiding it on Dazzling Gleam',
    "  if(!flags.length)return spread?'<div class=\"mv-tags\">'+spread+'</div>':'';",
    "  if(!flags.length)return '';", 1, 'test-spread-moves.js'],
  ['M101', 'The learnset table stops marking spread moves',
    'renderSpreadTag(m.name,true)', '', 2, 'test-spread-moves.js'],
  ['M102', 'An unrecognised target is treated as a spread target',
    'if(!m||!m.target||!SPREAD_TARGETS[m.target])return null;', 'if(!m||!m.target)return null;',
    1, 'test-spread-moves.js'],

  ['M103', 'The bare multiplier returns to the chip face, so a move claims a boost it does not have',
    "+'\">'+i.label+'</span>';",
    "+'\">'+i.label+(boost?'<b>x</b>':'')+'</span>';", 1, 'test-move-tags.js'],
  ['M104', 'A boost goes back to a name beside a number, with the verb left to the reader',
    "if(r.kind==='boost')out.push({t:who+' boosts it'+m,boost:true});",
    "if(r.kind==='boost')out.push({t:who+m,boost:true});", 1, 'test-move-tags.js'],

  /* 5.44 - the pill system: one solid component, colour as the only carrier of meaning. */
  ['M105', "A type pill goes back to a translucent wash of its colour",
    ".type-badge{--tc:#888;--tc-ink:#fff;background:var(--tc);",
    ".type-badge{--tc:#888;--tc-ink:#fff;background:color-mix(in srgb,var(--tc) 15%,transparent);", 1, 'test-pill-system.js'],
  ['M106', "The derived ink is replaced by one fixed colour, so Electric goes white-on-yellow",
    "return (TC_INK[hex]=ratio(L,1)>=ratio(L,0.0058)?'#ffffff':'#12121a');",
    "return (TC_INK[hex]='#ffffff');", 1, 'test-pill-system.js'],
  ['M107', "A pill fill and its ink stop being written together, so the ink is inherited",
    "return '--tc:'+hex+';--tc-ink:'+tcInk(hex);",
    "return '--tc:'+hex;", 1, 'test-pill-system.js'],
  ['M108', "Colourblind mode loses its pill inks, leaving white text on its brighter fills",
    "--eff-zero:#9a9a96;--eff-zero-ink:#15151f;--pill-up-ink:#12121a;--pill-dn-ink:#12121a}",
    "--eff-zero:#9a9a96;--eff-zero-ink:#15151f}", 1, 'test-pill-system.js'],
  ['M109', "An empty engine flags object short-circuits the build-time table again",
    "          if(fromEngine.length)return fromEngine;",
    "          return fromEngine;", 1, 'test-move-tags.js'],
  ['M110', "Contact renders as good-for-you again, ignoring its eighteen punishers",
    "const role=bad?' mv-tag-block':((boost&&!punished)?' mv-tag-boost':'');",
    "const role=bad?' mv-tag-block':(boost?' mv-tag-boost':'');", 1, 'test-move-tags.js'],

  /* 5.45 - what a move says about its own tags. */
  ['M111', "The emoji comes back onto the variable-move heading",
    "  h+='<div style=\"font-weight:700;color:#6890F0;margin-bottom:4px\">'+info.label+'</div>';",
    "  h+='<div style=\"font-weight:700;color:#6890F0;margin-bottom:4px\">\u26a1 '+info.label+'</div>';", 1, 'test-move-tags.js'],
  ['M112', "The move tooltip stops showing its tags",
    "    renderMoveTags(name)\n  );",
    "    ''\n  );", 1, 'test-move-tags.js'],

  /* 5.46 - the evolution chain holding two shapes at once. */
  ['M113', "The evolution column gets an inline flex again, so evo-wide silently does nothing",
    'class="dx-card dx-evo-col" id="dx-sec-evo">',
    'class="dx-card dx-evo-col" id="dx-sec-evo" style="flex:1;min-width:180px">', 1, 'test-evo-layout.js'],
  ['M114', "The branch wrapper stops filling the column, so Eevee collapses back to one tall stack",
    ".evo-branch-wrap{display:flex;align-items:center;gap:6px;width:100%}",
    ".evo-branch-wrap{display:flex;align-items:center;gap:6px}", 1, 'test-evo-layout.js'],
  ['M115', "The branches go back to a single stacked column",
    ".evo-branch{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));",
    ".evo-branch{display:flex;flex-direction:column;", 1, 'test-evo-layout.js'],
  ['M116', "The column stops widening for a branching chain",
    "if(col)col.classList.toggle('evo-wide',ec.querySelectorAll('.evo-branch-row').length>=3);",
    "if(col)col.classList.remove('evo-wide');", 1, 'test-evo-layout.js'],
  ['M117', "A too-wide chain stretches the page instead of scrolling in its own box",
    "#evo-container{display:flex;justify-content:center;overflow-x:auto}",
    "#evo-container{display:flex;justify-content:center}", 1, 'test-evo-layout.js'],

  /* 5.47 - Regulation M-C, and Champions' own move data. */
  ['M118', "Champions move values stop applying, so Protect shows 10 PP again",
    "  return o?o[field]:undefined;\n}",
    "  return undefined;\n}", 1, 'test-champions-mc.js'],
  ['M119', "A question about another generation, asked from Champions, gets Champions' answer",
    "  if(genNum!==undefined&&genNum!==getDataGenNum())return undefined;\n",
    "", 1, 'test-champions-mc.js'],
  ['M120', "Generation IV opens Showdown's calculator in its default generation",
    "return 'https://calc.pokemonshowdown.com/?gen='+getDataGenNum();", "return 'https://calc.pokemonshowdown.com/';", 1, 'test-site-design.js'],
  ['M121', "Changing regulation stops swapping the item list, so M-B shows M-C's stones",
    "  CHAMPIONS_ITEMS=new Set(CHAMPIONS_ITEMS_BY_REG[r.key].split(','));\n",
    "", 1, 'test-champions-mc.js'],
  ['M122', "The Regulation Changes page reports the source disagreements as things M-C changed",
    "if(!inFrom.has(k)&&both.has(v.num)&&!srcDiff.has(v.num+'|'+v.move))gained.push(v)",
    "if(!inFrom.has(k)&&both.has(v.num))gained.push(v)", 1, 'test-champions-mc.js'],
  ['M123', "The app opens on Regulation M-B again",
    "  {key:'reg-mc', short:'m-c', label:'Regulation M-C', ids:()=>CHAMPIONS_IDS_MC},\n",
    "", 1, 'test-champions-mc.js'],
  ['M124', "Champions' extra move flags are ignored, so Dragon Claw loses Slicing",
    "  add.forEach(function(f){if(MOVE_TAG_NOTE[f]&&out.indexOf(f)<0)out.push(f)});\n",
    "", 1, 'test-champions-mc.js'],
  ['M125', "Champions' type changes are ignored, so Snap Trap is Grass again",
    "  if(champType)return champType.toLowerCase();\n",
    "", 1, 'test-champions-mc.js'],

  /* 5.49 - speed tiers from embedded stats, illegal forms, card pills, sort badge, held-item groups. */
  ['M126', "Illegal forms pass formAllowed again, so costume Pikachu reaches the calculator",
    "  if(isChampionsMode&&typeof champFormIllegal==='function'&&champFormIllegal(name))return false;\n",
    "", 1, 'test-champions-mc.js'],
  ['M127', "The embedded stats stop deferring to a fetched record, so two sources can disagree on screen",
    "  if(dc[p.id])return getStatsForGen(dc[p.id]);\n  const b=champBaseStats(p);",
    "  const b=champBaseStats(p);", 1, 'test-champions-mc.js'],
  ['M128', "Speed Tiers goes back to fetching every Pokemon's full record",
    "ensureRosterLoaded(renderSpeedTiers,roster.filter(function(p){return !rosterStatList(p)}).map(function(p){return p.id}));",
    "ensureRosterLoaded(renderSpeedTiers,roster.map(function(p){return p.id}));", 1, 'test-champions-mc.js'],
  ['M129', "The Paldean Tauros stop resolving, because PokeAPI calls them breeds",
    ".replace(/-breed$/,'')",
    "", 1, 'test-champions-mc.js'],
  ['M130', "Dex cards wrap their type pills again, so Medicham's stack",
    ".card-types{display:flex;gap:4px;justify-content:center;flex-wrap:nowrap}",
    ".card-types{display:flex;gap:4px;justify-content:center;flex-wrap:wrap}", 1, 'test-pill-system.js'],
  ['M131', "The shrink threshold drops below the widest pair in a fallback font",
    "@container (max-width:159px){",
    "@container (max-width:149px){", 1, 'test-pill-system.js'],
  ['M132', "The sort badge goes back to reading HP160",
    ".card-sortstat{display:flex;align-items:baseline;gap:6px;margin-bottom:2px}",
    ".card-sortstat{margin-bottom:2px}", 1, 'test-pill-system.js'],
  ['M133', "The Items tab ignores the held-item groups and shows one bucket again",
    "const cat=(catId===12&&HELD_ITEM_GROUP[item.name])||catName;",
    "const cat=catName;", 1, 'test-item-groups.js'],
  ['M134', "Binding Band is filed as an Extender",
    "'Extenders':['damp-rock','heat-rock','icy-rock','smooth-rock','light-clay','terrain-extender','grip-claw'],",
    "'Extenders':['damp-rock','heat-rock','icy-rock','smooth-rock','light-clay','terrain-extender','grip-claw','binding-band'],", 1, 'test-item-groups.js'],
  ['M135', "Fairy Feather goes back among the held items",
    "    'Type Enhancement':['fairy-feather'],\n",
    "", 1, 'test-item-groups.js'],
  // 5.50: snapshots for the list views, the move records, and the derived priority table.
  ['M136', "A snapshot record outranks a full one that has already downloaded",
    "function dexRec(id){return dc[id]||dl[id]}", "function dexRec(id){return dl[id]||dc[id]}", 1, 'test-dex-search.js'],
  ['M137', "The snapshot writes into dc, where a partial record passes for a full one",
    // Re-anchored in 5.53: the loader also reads each row's sprite bits now.
    "rows.forEach(function(row){dl[row[0]]=liteRecord(row);if(row[7])spriteBits[row[0]]=row[7]});",
    "rows.forEach(function(row){dl[row[0]]=dc[row[0]]=liteRecord(row);if(row[7])spriteBits[row[0]]=row[7]});", 1, 'test-fast-load.js'],
  ['M138', "Dex cards ignore the snapshot and wait for full records again",
    "function cardHTML(e){\n  const d=dexRec(e.id);", "function cardHTML(e){\n  const d=dc[e.id];", 1, 'test-fast-load.js'],
  ['M139', "The type filter only sees Pokemon whose full record has downloaded",
    "if(t)f=f.filter(p=>{const d=dexRec(p.id);", "if(t)f=f.filter(p=>{const d=dc[p.id];", 1, 'test-fast-load.js'],
  ['M140', "Startup ignores the snapshot and waits on PokeAPI's lists",
    "const _haveIndex=await loadDexIndex();", "const _haveIndex=false;", 1, 'test-fast-load.js'],
  ['M141', "Ability holders lose their id, so every holder filter drops them",
    "url:'https://pokeapi.co/api/v2/pokemon/'+h[1]+'/'", "url:'https://pokeapi.co/api/v2/pokemon/'", 1, 'test-fast-load.js'],
  ['M142', "Item categories are filed in the wrong order, so a shared item lands under the later one",
    "HELD_ITEM_CATEGORIES.forEach(function(catId,ci){", "HELD_ITEM_CATEGORIES.slice().reverse().forEach(function(catId,ci){", 1, 'test-fast-load.js'],
  ['M143', "Move records stop coming from the snapshot",
    "  if(idx&&idx[name])return expandMoveRow(idx[name]);\n", "", 1, 'test-fast-load.js'],
  ['M144', "A move expanded from the snapshot loses its history",
    "past_values:r[12].map(", "past_values:[].map(", 1, 'test-fast-load.js'],
  ['M145', "The priority table reads the next generation's value",
    "let v=inChamp?r[4]:r[3][genNum-1];", "let v=inChamp?r[4]:r[3][genNum];", 1, 'test-priority.js'],
  ['M146', "Champions lists priority moves the regulation does not allow",
    "if(inChamp&&!CHAMPIONS_MOVES.has(slug.replace(/-/g,'')))return;", "", 1, 'test-priority.js'],
  ['M147', "Grassy Glide disappears, because its priority is conditional",
    "if(note){const m=note.match(/^([+-]\\d+)/);if(m&&v===0)v=parseInt(m[1],10)}", "", 1, 'test-priority.js'],
  ['M148', "Priority moves lose their hover description",
    "onmouseenter=\"showMoveTip(event,\\''+m.slug+'\\')\" ", "", 1, 'test-priority.js'],
  ['M149', "The past-ability index is never rebuilt, so it goes stale",
    "if(!c[genNum]||c[genNum].n!==n){", "if(!c[genNum]){", 1, 'test-past-abilities.js'],
  ['M150', "The colourblind toggle comes back",
    "<button class=\"theme-toggle\" onclick=\"toggleTheme()\"", "<button id=\"cvd-btn\"></button><button class=\"theme-toggle\" onclick=\"toggleTheme()\"", 1, 'test-viz-palette.js'],
  // 5.51: PP and power per generation and game, Champions PP, Champions move effects.
  ['M151', "Champions shows the defined PP again, so Protect reads 5 where the game shows 8",
    "return inChamp?champInGamePP(md,v):v;", "return v;", 1, 'test-champion-moves.js'],
  ['M152', "Champions PP is no longer capped at 20 before converting",
    "return (Math.min(pp,CHAMP_PP.cap)/5+1)*4;", "return (pp/5+1)*4;", 1, 'test-champion-moves.js'],
  ['M153', "Sketch's PP gets converted like any other move's",
    "if(CHAMP_PP.noBoosts.indexOf(id)>=0)return pp;", "", 1, 'test-champion-moves.js'],
  ['M154', "Let's Go loses its own values and shows Sun/Moon's",
    "if(gm&&gm[field]!==undefined)return gm[field];", "", 1, 'test-champion-moves.js'],
  ['M155', "A game's values apply in every generation, not only its own",
    "&&VG_GEN[dataGen]===g){", "){", 1, 'test-champion-moves.js'],
  ['M156', "PP goes back to PokeAPI's, so Recover says 5 in Generation IV",
    "    const fix=moveValueFix(md,'pp',g);\n    if(fix!==undefined)v=fix;", "    const fix=undefined;\n    if(fix!==undefined)v=fix;", 1, 'test-champion-moves.js'],
  ['M157', "Power goes back to PokeAPI's, so Sun/Moon's Solar Beam says 200",
    "const fix=moveValueFix(md,'power',g);if(fix!==undefined)return fix;", "", 1, 'test-champion-moves.js'],
  ['M158', "Make It Rain's Champions text says 1 stage again",
    "Sp. Atk by 2. Hits foe(s).", "Sp. Atk by 1. Hits foe(s).", 1, 'test-champion-moves.js'],
  ['M159', "The hover tooltip shows Scarlet/Violet's description in Champions",
    "champMoveDesc(m)||genFlavorText(m.flavorEntries", "genFlavorText(m.flavorEntries", 1, 'test-champion-moves.js'],
  ['M160', "The Regulation Changes page states PP as defined, not as the game shows it",
    "return c.field==='pp'?champInGamePP(c.move,v):v", "return v", 1, 'test-champion-moves.js'],
  // 5.52: moves whose type is decided when they are used.
  ['M161', "The move panel stops reading the generated type-changing table",
    "||(typeof TYPE_CHANGING_MOVES!=='undefined'?TYPE_CHANGING_MOVES[moveName]:null)", "", 1, 'test-type-changing-moves.js'],
  ['M162', "A type mapping is carried but never drawn",
    "if(info.pairs){", "if(false){", 1, 'test-type-changing-moves.js'],
  ['M163', "Techno Blast's Douse Drive gives the wrong type",
    '["Douse Drive","water"]', '["Douse Drive","normal"]', 1, 'test-type-changing-moves.js'],
  ['M164', "Ogerpon's Hearthflame mask stops making Ivy Cudgel Fire",
    '["Ogerpon-Hearthflame","fire"]', '["Ogerpon-Hearthflame","grass"]', 1, 'test-type-changing-moves.js'],
  ['M165', "Aura Wheel forgets Morpeko's Hangry form",
    ',["Morpeko-Hangry","dark"]', '', 1, 'test-type-changing-moves.js'],
  // 5.53: the selected game's own sprites.
  ['M166', "The chosen game is ignored, so FireRed shows Emerald's sprites again",
    "if(VG_GEN[dataGen]===g&&Object.prototype.hasOwnProperty.call(SPRITE_SET_FOR_GAME,dataGen))return SPRITE_SET_FOR_GAME[dataGen];",
    "", 1, 'test-generation-tables.js'],
  ['M167', "Gold and Silver stop differing from each other",
    "const byVer=SPRITE_SET_FOR_VERSION[typeof selectedVersion!=='undefined'?selectedVersion:''];",
    "const byVer=null;", 1, 'test-generation-tables.js'],
  ['M168', "Every sprite URL is a .png guess again, so Generation VII's are missing",
    "+'.'+(SPRITE_EXT[set]||'png')", "+'.png'", 1, 'test-generation-tables.js'],
  ['M169', "A sprite is claimed for a Pokemon the game never had",
    "    if(set&&haveSprite(id,set))return SPRITE_ROOT", "    if(set)return SPRITE_ROOT", 1, 'test-generation-tables.js'],
  /* M171 and M172 guarded the generation-ix/champions sprite set, retired in 5.77 (M171 survived the 5.77 run:
     Champions no longer reached that line, so breaking it changed nothing). They now guard what replaced it. */
  ['M171', "A Showdown render that does not exist stays a broken image",
    "    img.src=SPRITE_ROOT+'other/home/'+id+'.png';\n", "", 1, 'test-site-design.js'],
  ['M172', "Champions' 3D renders leak into a Scarlet/Violet view",
    "if(typeof isChampionsMode!=='undefined'&&isChampionsMode&&g===9)return champHomeSprite(id);", "if(g===9)return champHomeSprite(id);", 1, 'test-generation-tables.js'],
  // 5.55: ROM hacks.
  ['M173', "A hack's types are ignored, so Renegade Platinum's Ninetales reads as plain Fire",
    "if(hr&&genNum===getDataGenNum())return hr[0].slice();", "", 1, 'test-romhacks.js'],
  ['M174', "A hack's stats are ignored, so Platinum Kaizo shows Platinum's",
    "if(hr)return ['hp','attack','defense','special-attack','special-defense','speed'].map(function(n,i){return {base_stat:hr[1][i],effort:0,stat:{name:n}}});", "", 1, 'test-romhacks.js'],
  ['M175', "A Fairy hack's type chart has no Fairy type",
    "if(typeof isRomHack!=='undefined'&&isRomHack&&genNum===getDataGenNum()&&romHackHasFairy())genNum=6;", "", 1, 'test-romhacks.js'],
  ['M176', "The Pokédex lists every species, not the hack's",
    "  if(isRomHack&&HACK)f=f.filter(p=>!!HACK.species[p.id]);", "", 1, 'test-romhacks.js'],
  ['M177', "Hack mode shows tabs whose data is the base game's",
    "  if(rule.hack===false&&typeof isRomHack!=='undefined'&&isRomHack)return false;", "", 1, 'test-romhacks.js'],
  ['M178', "The Dmg Calc tab in hack mode runs the base game's calculator",
    "  if(isRomHack){document.getElementById('calc-tab').innerHTML=hackCalcPanel();return}", "", 1, 'test-romhacks.js'],
  // 5.55: the PokeAPI fallback archive.
  ['M179', "A 404 is treated as an outage and sent to the archive",
    "    if(r.ok||r.status===404)return r;", "    if(r.ok)return r;", 1, 'test-api-fallback.js'],
  ['M180', "Archive links stay relative, so following one goes to the wrong site",
    "  let text=(await r.text()).replace(/\"\\/api\\/v2\\//g,'\"'+POKEAPI_ROOT);", "  let text=(await r.text());", 1, 'test-api-fallback.js'],
  ['M181', "Every request during an outage waits out its own timeout",
    "  if(Date.now()<pokeapiDownUntil)return pokeapiFromArchive(url);", "", 1, 'test-api-fallback.js'],
  ['M182', "A list request from the archive returns the whole list, ignoring ?limit/?offset",
    "      j.results=j.results.slice(off,off+lim);j.next=null;j.previous=null;", "      j.next=null;j.previous=null;", 1, 'test-api-fallback.js'],
  /* ROM hacks, phase 2 (5.56): each hack's own moves, learnsets and evolutions. */
  ['M183', "A move's power ignores the hack and shows the base game's",
    "const hk=typeof hackMove===\"function\"?hackMove(md):null;if(hk&&(genNum===undefined||genNum===getDataGenNum()))return hk[2]||null;", "", 1, 'test-romhack-data.js'],
  ['M184', "A Pokémon's page lists the base game's learnset in hack mode",
    "  if(isRomHack)return hackMovesFor(p&&p.id);\n", "", 1, 'test-romhack-data.js'],
  ['M185', "The evolution chart shows the base game's methods in hack mode",
    "  if(isRomHack)return hackEvoTree(pokemonId);\n", "", 1, 'test-romhack-data.js'],
  ['M186', "A changed move's \"was\" line prints the hack's new values instead of the old ones",
    "  const b=h[8];\n  return 'was '", "  const b=h;\n  return 'was '", 1, 'test-romhack-data.js'],
  ['M187', "A move's priority is the base game's, so Platinum Kaizo's +1 Rollout reads 0",
    "function movePriority(md){const h=hackMove(md);return h?h[5]:(md&&md.priority)||0}", "function movePriority(md){return (md&&md.priority)||0}", 1, 'test-romhack-data.js'],
  ['M188', "A move made for the hack shows its internal id (pk hp dark) instead of its name",
    "return (d&&d.customMoves&&d.customMoves[slug])||", "return ", 1, 'test-romhack-data.js'],
  ['M189', "The evolution chart starts at the Pokémon itself, losing its pre-evolutions",
    "  while(parent[root]&&!seen[root]){seen[root]=1;root=parent[root]}\n", "", 1, 'test-romhack-data.js'],
  ['M190', "A Pokémon's page stops saying what the hack changed",
    "    (isRomHack?hackChangesHtml(p.id):'')+\n", "", 1, 'test-romhack-data.js'],
  ['M191', "The Moves tab is hidden again in hack mode",
    "  abilities:{minGen:3},\n", "  abilities:{minGen:3},\n  tms:{hack:false},\n", 1, 'test-romhacks.js'],
  /* Trainers (5.57). */
  ['M192', "The Trainers tab is offered outside a ROM hack, where it has nothing to show",
    "  if(rule.hackOnly&&!(typeof isRomHack!=='undefined'&&isRomHack))return false;\n", "", 1, 'test-romhack-trainers.js'],
  ['M193', "Copy team leaves out each Pokémon's level, so the calculator imports them at 100",
    "+'Level: '+m[2]+'\\n'+", "+", 1, 'test-romhack-trainers.js'],
  ['M194', "A link to the Trainers tab opens the Pokédex instead",
    "'tms','guide','trainers','ai','locations','run'", "'tms','guide','ai','locations','run'", 1, 'test-romhack-trainers.js'],
  ['M195', "A player's note is never saved",
    "  try{localStorage.setItem(TRAINER_NOTES_KEY,JSON.stringify(a))}catch(e){}\n", "", 1, 'test-romhack-trainers.js'],
  /* Wild encounters (5.58). */
  ['M196', "The Locations tab is hidden again in hack mode",
    "  locations:{champions:false},\n", "  locations:{champions:false,hack:false},\n", 1, 'test-romhack-encounters.js'],
  ['M197', "A Pokémon's page in hack mode lists the base game's encounters",
    "  if(isRomHack)renderHackWhere(p.id);else loadDetailEncounters(p.id);", "  loadDetailEncounters(p.id);", 1, 'test-romhack-encounters.js'],
  ['M198', "An encounter loses its rate",
    "(r[2]!==null?'<span class=\"enc-rate\">'+r[2]+'%</span>':'')+", "", 1, 'test-romhack-encounters.js'],
  /* AI (5.59). */
  ['M199', "The AI tab is offered in generations with no decompiled AI",
    "&&selectedGenNum!==3&&selectedGenNum!==4)return false;", ")return false;", 1, 'test-ai-docs.js'],
  ['M200', "A trainer's AI flags are read from the wrong bits",
    "return engine.flags.filter(function(f){return bits&(1<<f.bit)})", "return engine.flags.filter(function(f){return bits&f.bit})", 1, 'test-ai-docs.js'],
  ['M222', "The AI chips read a trainer's flags from the wrong bits",
    "const fl=aiDocs.engines.gen4.flags.filter(function(f){return bits&(1<<f.bit)});", "const fl=aiDocs.engines.gen4.flags.filter(function(f){return bits&f.bit});", 1, 'test-platinum-kaizo.js'],
  /* Every tab's look (5.67). */
  ['M223', "An item's count becomes part of its picture's name, so Rare Candy x20 has none",
    ".replace(/\\s*x\\d+$/i,'')", "", 1, 'test-platinum-kaizo.js'],
  ['M224', "Night encounters are coloured as day",
    "if(/night/.test(x))return '#705898';", "", 1, 'test-platinum-kaizo.js'],
  ['M225', "Chips lose their type tint",
    "return t&&TC[t]?'border-color:'+TC[t]+'99;background:'+TC[t]+'14':'';", "return '';", 1, 'test-platinum-kaizo.js'],
  /* A search result from another generation (5.68). */
  ['M226', "Switching generation from a search loses the search again",
    "  if(s.item){window._smartItems=[s.item];si.value=s.q||'';smartSelect(0)}", "  if(s.item){window._smartItems=[s.item];smartSelect(0)}", 1, 'test-dex-search.js'],
  ['M227', "The page never picks up what was remembered",
    "  await restoreHash();\n  resumeAfterGenSwitch();", "  await restoreHash();", 1, 'test-dex-search.js'],
  /* Natures, Regulations, the type chart (5.69). */
  ['M228', "A nature's raised stat goes back to blue",
    ".natures-table .stat-up{color:var(--eff-dn);font-weight:700}", ".natures-table .stat-up{color:var(--eff-up);font-weight:700}", 1, 'test-viz-palette.js'],
  ['M229', "The Regulations tab shows outside Champions",
    "  if(rule.championsOnly&&!isChampionsMode)return false;\n", "", 1, 'test-regulations.js'],
  ['M230', "The type chart loses its Defense label",
    "DEFENSE: the type being hit", "the type being hit", 1, 'test-regulations.js'],
  /* A Pokémon's page, Compare, the type calculators (5.70). */
  ['M231', "The category menu is ignored",
    "&&(!wantCat||tr.getAttribute('data-mcat')===wantCat)", "", 1, 'test-detail-page.js'],
  ['M232', "Sort by Power puts the weakest first",
    "['pow','Power',-1]", "['pow','Power',1]", 1, 'test-detail-page.js'],
  ['M233', "Compare goes back to four",
    "const COMPARE_MAX=6;", "const COMPARE_MAX=4;", 1, 'test-detail-page.js'],
  ['M234', "Clicking a picked type no longer takes it off",
    "  if(picked.indexOf(t)>=0)picked=picked.filter(function(x){return x!==t});\n  else if", "  if(false){}\n  else if", 1, 'test-detail-page.js'],
  ['M235', "A Mega's page shows no moves again",
    "return /-mega(-[xyz])?$|-primal$|-gmax$|-eternamax$/.test(n)||", "return ", 1, 'test-detail-page.js'],
  /* The 5.71 redesign. */
  ['M236', "Champions says Nature again",
    "function natureWord(plural){return isChampionsMode?(plural?'Stat Alignments':'Stat Alignment'):", "function natureWord(plural){return false?(plural?'Stat Alignments':'Stat Alignment'):", 1, 'test-site-design.js'],
  ['M237', "The Battle button stays dark while Type Chart is open",
    "if(btn)btn.classList.toggle('active',kids.some(function(b){return b.classList.contains('active')}));", "if(btn)btn.classList.toggle('active',false);", 1, 'test-site-design.js'],
  ['M238', "A form picture that fails is deleted without trying the sprite",
    "function imgFallback(url){return \"if(!this.dataset.fb){this.dataset.fb=1;this.src='\"+url+\"'}else this.remove()\"}", "function imgFallback(url){return \"this.remove()\"}", 1, 'test-site-design.js'],
  ['M239', "Damage taken lists immunities first",
    "Damage taken</div>'+w4H+wH+rH+r4H+iH+'</section>'", "Damage taken</div>'+iH+r4H+rH+wH+w4H+'</section>'", 1, 'test-site-design.js'],
  ['M240', "The tab row cuts off its first tab again",
    "justify-content:flex-start;justify-content:safe center;", "justify-content:center;", 1, 'test-site-design.js'],
  ['M241', "A Pokémon's top band is tinted by its first type again",
    "the band does not. */\n  background:var(--card-bg);border:1px solid var(--border2)}", "the band does not. */\n  background:color-mix(in srgb,var(--c) 24%,var(--bg2));border:1px solid var(--border2)}", 1, 'test-site-design.js'],
  ['M242', "Each card is tinted with its type colour again",
    "container-type:inline-size;\n  background:var(--card-bg);border:1px solid var(--border2)}", "container-type:inline-size;\n  background:color-mix(in srgb,var(--c) 16%,transparent);border:1px solid var(--border2)}", 1, 'test-site-design.js'],
  ['M245', "Unseen Fist goes back to full damage through Protect in Champions",
    "if(typeof isChampionsMode!=='undefined'&&isChampionsMode&&CHAMP_ABILITY_TEXT[key])return CHAMP_ABILITY_TEXT[key];", "", 1, 'test-site-design.js'],
  ['M246', "The Moves tab's category menu does nothing",
    "&&(!cat||catOf(n)===cat)", "", 1, 'test-site-design.js'],
  ['M247', "An empty Sets section stays on the page",
    "  if(!sec)return;\n  sec.remove();", "  if(!sec)return;", 1, 'test-site-design.js'],
  ['M248', "Clicking a move's name opens it twice",
    "if(ev&&ev.target&&ev.target.closest&&ev.target.closest('.move-name,a,button,select,input'))return;", "", 1, 'test-site-design.js'],
  ['M249', "Pokémon chips get their type-coloured outlines back",
    ".tr-mon{border-color:var(--border2)!important;background:var(--card-bg)!important}", "", 1, 'test-site-design.js'],
  ['M250', "Champions shows Wild encounters again",
    "(isChampionsMode?'':'<section class=\"dx-card\" id=\"dx-sec-enc\">", "(false?'':'<section class=\"dx-card\" id=\"dx-sec-enc\">", 1, 'test-site-design.js'],
  ['M243', "Adaptability is tagged MEGA again although Basculegion has it",
    "CHAMP_MEGA_SET.has(_nm.toLowerCase())&&!ordinaryCount.get(a.name)?", "CHAMP_MEGA_SET.has(_nm.toLowerCase())?", 1, 'test-ability-counts.js'],
  ['M244', "Megas count as ordinary holders",
    "return !/-mega(-[xyz])?$|-primal$/.test(p.pokemon.name)", "return true", 1, 'test-ability-counts.js'],
  ['M252', "An ability card counts its first six holders as more",
    "(genCount>6?'<span class=\"ac-more\">+'+(genCount-6)", "(genCount>6?'<span class=\"ac-more\">+'+(genCount)", 1, 'test-site-design.js'],
  /* Regulation M-D (5.74). */
  ['M253', "The six Rotom forms fold into one line again",
    "key=(e.sid||e.num)+'|'+move;", "key=e.num+'|'+move;", 1, 'test-champions-mc.js'],
  ['M254', "Rock Slide's flinch change is not listed",
    "((typeof REG_MOVE_EFFECT_CHANGES!=='undefined'&&REG_MOVE_EFFECT_CHANGES[key])||[]).forEach(function(e){mv.push(", "((typeof REG_MOVE_EFFECT_CHANGES!=='undefined'&&REG_MOVE_EFFECT_CHANGES[key])||[]).forEach(function(e){[].push(", 1, 'test-regulations.js'],
  ['M255', "The detailed log is open on the page again",
    "'<details class=\"rg-more\"><summary>Full change log <span>'+tally", "'<div class=\"rg-more\"><summary>Full change log <span>'+tally", 1, 'test-regulations.js'],
  ['M256', "A release can show last release's learnsets",
    "fetch('champions-learnsets.json?v='+APP_VERSION)", "fetch('champions-learnsets.json')", 1, 'test-site-design.js'],
  ['M257', "The app opens on Regulation M-C after M-D began",
    "  {key:'reg-md', short:'m-d', label:'Regulation M-D', ids:()=>CHAMPIONS_IDS_MD},\n", "", 1, 'test-champions-mc.js'],
  /* 5.75 */
  ['M258', "The page shakes between the two header sizes again",
    "function scrolledHeader(was,y){return was?y>20:y>80}", "function scrolledHeader(was,y){return y>24}", 1, 'test-site-design.js'],
  ['M259', "Battle Bond Greninja's chip finds no Pokémon",
    "const REG_FORM_ALIAS={'greninja-bond':'greninja-battle-bond',", "const REG_FORM_ALIAS={", 1, 'test-regulations.js'],
  ['M260', "The launch card disappears",
    "  h+=regLaunchCard();\n  el.innerHTML=h;", "  el.innerHTML=h;", 1, 'test-regulations.js'],
  ['M261', "An item shows its effect and the game's line again",
    "const itemText=champItemText(detail.effect||itemGameText);", "const itemText=champItemText(detail.effect);", 1, 'test-site-design.js'],
  ['M262', "The Other menu shows in a ROM hack",
    "m.style.display=own&&own.style.display==='none'?'none':'';", "m.style.display='';", 1, 'test-site-design.js'],
  /* 5.76 */
  ['M263', "Megas leave the Pokédex list",
    "let f=master.filter(p=>p.id<=genMax).concat(dexMegaEntries(getDataGenNum(),genMax));", "let f=master.filter(p=>p.id<=genMax);", 1, 'test-site-design.js'],
  ['M264', "A Mega sorts after Mewtwo instead of after its base form",
    "function dexOrderKey(p){return p.id>10000?dexBaseOf(p)+0.5+p.id/1e7:p.id}", "function dexOrderKey(p){return p.id}", 1, 'test-dex-search.js'],
  ['M265', "The table drops the total",
    "'<td class=\"dt-stat dt-bst'+(dexSort==='bst'?' dt-on':'')+'\">'+bst+'</td></tr>'", "'</tr>'", 1, 'test-site-design.js'],
  ['M266', "Scarlet/Violet lists Megas again",
    "return {available:g=>g>=6&&g<=7||(g>=9&&champ()), label:'Gen VI–VII & Z-A'};", "return {available:g=>g>=6&&g<=7||g>=9, label:'Gen VI–VII & Z-A'};", 1, 'test-form-names.js'],
  ['M267', "Primal Groudon appears in Generation IV",
    "  if(/-primal$/.test(n))return {available:g=>g>=6&&g<=7, label:'Gen VI–VII'};\n", "", 1, 'test-form-names.js'],
  ['M268', "The table's abilities column is empty again",
    "    abilities:(row[8]||[]).map(", "    _abilities:(row[8]||[]).map(", 1, 'test-fast-load.js'],
  /* 5.77 */
  ['M269', "Two static Electrode read as 200% again",
    "if(ENC_ONE_OFF.test(method||''))return (count||1)>1?(count+' encounters'):'1 encounter';", "", 1, 'test-site-design.js'],
  ['M270', "Fling shows in Generation III",
    "if(!power||genNum<4)return '';", "if(!power)return '';", 1, 'test-site-design.js'],
  ['M271', "Champions shows Light Ball's breeding line",
    "return !/\\bwild\\b|\\bbreed|\\begg\\b|\\bhatch/i.test(x)", "return true", 1, 'test-site-design.js'],
  ['M272', "Phys / Spec Split shows in Generation IX",
    "if(k==='split')return !champ&&getDataGenNum()<=4;", "if(k==='split')return !champ;", 1, 'test-site-design.js'],
  ['M273', "Champions draws its old mixed sprites",
    "  if(typeof isChampionsMode!=='undefined'&&isChampionsMode&&g===9)return champHomeSprite(id);\n", "", 1, 'test-generation-tables.js'],
  ['M274', "A failed sprite runs both handlers and turns into artwork",
    "  e.stopPropagation();\n  img.src=img.src.replace(", "  img.src=img.src.replace(", 1, 'test-site-design.js'],
  ['M275', "Tailwind doubles the Scarf speed after rounding it, one point short",
    "  return Math.floor((x*m+2047)/4096);\n}", "  return Math.floor(Math.floor((x*(scarf?6144:4096)+2047)/4096)*(tw?2:1));\n}", 1, 'test-site-design.js'],
  ['M276', "A speed tie counts as moving first",
    "if(v<mine)faster++;else if(v===mine)ties++;", "if(v<=mine)faster++;else if(v===mine)ties++;", 1, 'test-site-design.js'],
  ['M277', "Your Pokemon's line sits above the rung it ties",
    "if(!placed&&g.v<mine.v){h+=line();placed=true}", "if(!placed&&g.v<=mine.v){h+=line();placed=true}", 1, 'test-site-design.js'],
  ['M278', "A Defense nature raises Sp. Def too",
    "spd=bulkStat(baseSpD,s,false,natS);", "spd=bulkStat(baseSpD,s,false,natD);", 1, 'test-site-design.js'],
  ['M279', "Points left after HP and one defence are thrown away",
    "const rest=Math.min(CAP,Math.max(0,budget-r.hpSP-r.defSP));", "const rest=0;", 1, 'test-site-design.js'],
  ['M280', "The HP-first habit puts everything left into Defense",
    "const d=Math.min(32,Math.floor(rest/2));", "const d=Math.min(32,rest);", 1, 'test-site-design.js'],
  ['M281', "Speed Tiers and Bulk show outside Champions",
    "  if(k==='speed'||k==='bulk')return champ;\n", "", 1, 'test-site-design.js'],
  ['M282', "A location link gives up before the list arrives",
    "if((tries||0)<60)setTimeout(function(){openLocWhenReady(find,(tries||0)+1)},250);", "", 1, 'test-site-design.js'],
  ['M283', "A search leaves closed sections closed",
    "const collapsed=!search&&locSecCollapsed(key);", "const collapsed=locSecCollapsed(key);", 1, 'test-site-design.js'],
  ['M284', "Routes show their full names, not a grid of numbers",
    "const short=grid&&num<999;", "const short=false;", 1, 'test-site-design.js'],
  ['M285', "Physical bulk is measured with Sp. Def",
    "return goal==='phys'?hp*d:", "return goal==='phys'?hp*sp:", 1, 'test-site-design.js'],
  /* The archive copies (5.80). */
  ['M286', "With pokeapi.co down, an ability, move or item asked for by name is not found in the archive",
    "if(seg.length>1&&!/^\\d+$/.test(seg[1])){", "if(false){", 1, 'test-api-fallback.js'],
  ['M287', "A failed live picture goes to its copy but the old handlers also run and overwrite it",
    "if(copy){e.stopImmediatePropagation();img.src=copy;return}", "if(copy){img.src=copy;return}", 1, 'test-archive.js'],
  ['M288', "Showdown's pictures point at a folder the generator does not write",
    "['https://play.pokemonshowdown.com/sprites/','archive/showdown-sprites/']", "['https://play.pokemonshowdown.com/sprites/','archive/showdown/']", 1, 'test-archive.js'],
  ['M289', "With data.pkmn.cc down, the sets copy is looked for in the wrong place",
    "fetch('archive/smogon-sets/'+genKey+'.json')", "fetch('archive/sets/'+genKey+'.json')", 1, 'test-archive.js'],
  ['M290', "An uncopied render that fails retries its fallback forever",
    "if(big&&!img.dataset.archiveLast){", "if(big){", 1, 'test-archive.js'],
  ['M291', "The item sheet is drawn from Showdown again, whose layout can move under the frozen table",
    "const ITEM_SHEET_URL='archive/showdown-sprites/itemicons-sheet.png';", "const ITEM_SHEET_URL='https://play.pokemonshowdown.com/sprites/itemicons-sheet.png';", 1, 'test-archive.js'],
  ['M292', "With Showdown down, a Champions form Showdown never drew stays a broken image",
    "if(img.src.indexOf(SD_HOME)===0||img.src.indexOf('/'+ARCHIVE_ROOTS[1][1]+'home-centered/')>=0){", "if(img.src.indexOf(SD_HOME)===0){", 1, 'test-archive.js'],
  ['M201', "A link to the AI tab opens the Pokédex instead",
    "'tms','guide','trainers','ai','locations','run'", "'tms','guide','trainers','locations','run'", 1, 'test-ai-docs.js'],
  /* Radical Red (5.60). */
  ['M202', "Hardcore shows Normal's trainers",
    "trainerData[tf]=(tf!==h.key?await get(tf):null)||await get(h.key);", "trainerData[tf]=await get(h.key);", 1, 'test-radical-red.js'],
  ['M203', "Copy team writes a form as \"Geodude (Alola)\", which Showdown cannot read",
    "m[1].replace(/ \\(([^)]+)\\)$/,function(x,f){return '-'+f.replace(/ /g,'-')})", "m[1]", 1, 'test-radical-red.js'],
  ['M204', "A hack's own ability is shown by its internal id",
    "return c?c[0].trim():String(slug).replace(/-/g,' ')}", "return String(slug).replace(/-/g,' ')}", 1, 'test-radical-red.js'],
  /* Team Builder offensive coverage (5.61). */
  ['M205', "Only the first 12 moves are read, so the last members' attacks are dropped (the reported bug)",
    "  await Promise.all([...new Set(teamMoves.map(function(m){return slugOf(m.move)}))].map(function(sl){return ensureMoveData(sl)}));",
    "  await Promise.all([...new Set(teamMoves.map(function(m){return slugOf(m.move)}))].slice(0,12).map(function(sl){return ensureMoveData(sl)}));", 1, 'test-team-coverage.js'],
  ['M206', "Status moves count as coverage",
    "    if(getMoveCatForGen(md)==='status')return;", "    if(false)return;", 1, 'test-team-coverage.js'],
  ['M207', "Fixed-damage moves count as coverage",
    "    if(NO_TYPE_DAMAGE_MOVES.has(md.name))return;", "    if(false)return;", 1, 'test-team-coverage.js'],
  /* Species with a female form (5.62). */
  ['M208', "Basculegion is listed and searched as \"Basculegion Male\" (the reported bug)",
    "'-single-strike','-amped','-male'];", "'-single-strike','-amped'];", 1, 'test-form-names.js'],
  ['M209', "Basculegion's default tab reads \"Standard\" next to \"Female\"",
    "if(v.is_default)label=/-male$/.test(v.pokemon.name)?'Male':'Standard';", "if(v.is_default)label='Standard';", 1, 'test-form-names.js'],
  /* The Run tracker and the Guide (5.64). */
  ['M210', "The duplicate check stops walking up the evolution line, so a Staraptor is not Starly's family",
    "while(d._parent[x]&&n++<5)x=d._parent[x];", "while(false)x=d._parent[x];", 1, 'test-platinum-kaizo.js'],
  ['M211', "A dead Pokémon stops counting for the duplicate clause",
    "const RUN_OWNED={caught:1,gift:1,traded:1,dead:1};", "const RUN_OWNED={caught:1,gift:1,traded:1};", 1, 'test-platinum-kaizo.js'],
  ['M212', "An area is flagged as a duplicate of itself",
    "return k!==area&&RUN_OWNED[e.s]&&e.id", "return RUN_OWNED[e.s]&&e.id", 1, 'test-platinum-kaizo.js'],
  ['M213', "A typed species is looked up in the whole dex only, not the area's list first",
    "const hit=a&&runAreaRows(a).find(", "const hit=null&&runAreaRows(a).find(", 1, 'test-platinum-kaizo.js'],
  ['M214', "The Guide tab is offered outside a ROM hack",
    "  guide:{hackOnly:true},\n", "  guide:{},\n", 1, 'test-platinum-kaizo.js'],
  /* Changes made obvious, and the PChal calculator's facts (5.65). */
  ['M215', "A stat the hack lowered shows as a rise",
    "(n>0?'+':'\\u2212')+Math.abs(n)", "'+'+Math.abs(n)", 1, 'test-platinum-kaizo.js'],
  ['M216', "The stat bars stop marking the base game's values",
    "return r&&b&&b[1].some(function(v,i){return v!==r[1][i]})?b[1]:null;", "return null;", 1, 'test-platinum-kaizo.js'],
  ['M217', "Gender is read as the byte over 256, so 1 in 8 shows as 12.1%",
    "const f=Math.round((g+1)/256*1000)/10;", "const f=Math.round(g/256*1000)/10;", 1, 'test-platinum-kaizo.js'],
  ['M218', "A Mega is offered on a Gen IV hack's Lucario again",
    "if(isRomHack){const r=getFormGenRange(f.name);if(r&&!r.available(genNum))return false}", "", 1, 'test-platinum-kaizo.js'],
  ['M219', "The evolution line says \"(Lv 36)\" instead of \"at level 36\"",
    "return x?'at level '+x[1]:'('+m+')'", "return '('+m+')'", 1, 'test-platinum-kaizo.js'],
  /* The opened trainer (5.66). */
  ['M220', "The item goes back to \"@ Silk Scarf\"",
    "'<div class=\"tr-set-meta\">'+pill('it','Item',m[3])+", "'<div class=\"tr-set-meta\">'+(m[3]?' @ '+m[3]:'')+", 1, 'test-platinum-kaizo.js'],
  ['M221', "AI flags go back to one long line of names",
    "return '<span class=\"tr-aic\" style=\"--c:'+c[1]+'\" title=\"'+hackEsc(f.name)+'\">'+c[0]+'</span>'", "return f.name+', '", 1, 'test-platinum-kaizo.js'],
  ['M170', "FireRed/LeafGreen is pointed at the wrong sprite set",
    "'firered-leafgreen':'generation-iii/firered-leafgreen',", "'firered-leafgreen':'generation-iii/emerald',", 1, 'test-generation-tables.js'],

  ['M50', 'The ability card loses min-width:0, so a long name pushes the Hidden pill out of the card',
    '.ap-mon-body{display:flex;flex-direction:column;gap:4px;min-width:0;flex:1}',
    '.ap-mon-body{display:flex;flex-direction:column;gap:4px;flex:1}', 1, 'test-ability-desc.js'],
  ['M51', 'The card name goes back to being a bare text node with no min-width to give',
    "+'<span class=\"ap-mon-body\"><span class=\"ap-mon-name\">'+label+'</span>'",
    "+'<span class=\"ap-mon-body\">'+label", 1, 'test-ability-desc.js'],
  ['M52', 'The Hidden pill shoves itself back to the right edge of the card',
    '.hidden-pill{display:inline-block;flex-shrink:0;',
    '.hidden-pill{display:inline-block;margin-left:auto;flex-shrink:0;', 1, 'test-ability-desc.js'],

  /* Search generation-gating, and the environment tables. Both of these ship WRONG ANSWERS rather
     than broken pages, which is the only kind of defect this table is for. */
  ['M53', 'The fuzzy search branch stops applying the generation rule to abilities',
    '        fa.sort((a,b)=>b._fs-a._fs).slice(0,2).forEach(a=>fuzzyPlace(a,getAbilityIntroGen(a.name)));',
    '        fa.sort((a,b)=>b._fs-a._fs).slice(0,2).forEach(a=>items.push(a));', 1, 'test-dex-search.js'],
  ['M54', 'The fuzzy search branch stops applying it to moves, so Gen III offers Bullet Punch',
    '        fm.sort((a,b)=>b._fs-a._fs).slice(0,2).forEach(m=>fuzzyPlace(m,getMoveIntroGen(m.name)));',
    '        fm.sort((a,b)=>b._fs-a._fs).slice(0,2).forEach(m=>items.push(m));', 1, 'test-dex-search.js'],
  ['M55', 'Fuzzy dedup goes back to checking only the in-generation bucket',
    "      const placedMove=new Set(items.concat(otherGenItems,champNotItems).filter(i=>i.type==='move').map(i=>i.name));",
    "      const placedMove=new Set(items.filter(i=>i.type==='move').map(i=>i.name));", 1, 'test-dex-search.js'],
  ['M56', 'An ability with no loaded data is assumed to be Gen IX and vanishes from every search',
    '  return g||0;\n}', '  return g||9;\n}', 1, 'test-dex-search.js'],
  ['M57', 'Nature Power shows one generation’s environment table to every generation',
    '  const g=rec.gens&&rec.gens[genNum];', '  const g=rec.gens&&rec.gens[3];', 1, 'test-environment-moves.js'],
  ['M58', 'A generation with no table renders nothing instead of saying the move cannot be used',
    "  if(g.note){\n    return '<div class=\"env-block\">", "  if(false){\n    return '<div class=\"env-block\">", 1, 'test-environment-moves.js'],
  ['M59', 'The embedded environment table goes stale against the generated one',
    '"nature-power":{"gives"', '"nature-power-x":{"gives"', 1, 'test-environment-moves.js'],

  /* Per-generation move text. The cutoff arithmetic is the part that fails silently — an
     off-by-one shows Generation II's wording to a Generation III reader with no visible symptom. */
  /* The anchor carries the line above it on purpose. Three functions now resolve a generation
     cutoff with an identically-shaped line, and two of them use the same local name, so the bare
     line matched twice and the runner reported SKIP — correctly refusing to mutate an ambiguous
     target rather than silently picking one. */
  ['M60', 'The move-text cutoff resolves DOWNWARD, handing a generation the older wording',
    '  if(rec.gen&&genNum<rec.gen)return null;      // the move did not exist yet\n' +
    '  const keys=Object.keys(rec.gens).map(Number).filter(function(n){return n>=genNum}).sort(function(a,b){return a-b});',
    '  if(rec.gen&&genNum<rec.gen)return null;      // the move did not exist yet\n' +
    '  const keys=Object.keys(rec.gens).map(Number).filter(function(n){return n<=genNum}).sort(function(a,b){return b-a});',
    1, 'test-move-text.js'],
  ['M61', 'A move is described in generations before it existed',
    '  if(rec.gen&&genNum<rec.gen)return null;      // the move did not exist yet',
    '  // gate removed', 1, 'test-move-text.js'],
  ['M62', 'Jump Kick loses its Generation I entry and Gen I is told the Gen II rule',
    '"jump-kick":{"cur":"User is hurt by 50% of its max HP if it misses.","gen":1,"gens":{"1":',
    '"jump-kick":{"cur":"User is hurt by 50% of its max HP if it misses.","gen":1,"gens":{"0":',
    1, 'test-move-text.js'],
  ['M63', 'The embedded move-text table goes stale against the generated one',
    '"jump-kick":{"cur"', '"jump-kick-x":{"cur"', 1, 'test-move-text.js'],
  ['M64', 'Champions stops naming which rules its move text is quoting',
    "const label=isChampionsMode?'Scarlet/Violet rules':'Gen '+ixRoman(g);",
    "const label='Gen '+ixRoman(g);", 1, 'test-move-text.js'],

  /* Per-generation move NUMBERS, past abilities, and tabs for mechanics an era did not have.
     The first two put a wrong number and a wrong immunity on screen, which is the severest class
     here: the ability one is not even displayed where it does its damage — it feeds the type
     matchup, so the wrong answer surfaces on a different page from the stale field. */
  ['M65', 'Move power stops resolving per generation, so Gen I is shown Gen IX numbers',
    "  const v=movePastField(md,'power',g);\n  return v===undefined?(md&&md.power):v;",
    '  return md&&md.power;', 1, 'test-move-stats.js'],
  /* Re-anchored in 5.37: the cutoff moved into the shared pastValueForGen. The mutation now takes
     the LARGEST matching entry rather than the smallest, which is exactly what the old
     getMoveTypeForGen did — its loop kept overwriting and ended on the highest match, so a move
     with two recorded type changes resolved to the wrong one of them. */
  ['M66', 'The past-value cutoff takes the highest matching entry instead of the lowest',
    '.filter(function(n){return n>genNum}).sort(function(a,b){return a-b});',
    '.filter(function(n){return n>genNum}).sort(function(a,b){return b-a});',
    1, 'test-move-stats.js'],
  ['M67', 'A null past value is written through and blanks a real accuracy',
    '    if(pv.accuracy!==null&&pv.accuracy!==undefined)rec.accuracy=pv.accuracy;',
    '    rec.accuracy=pv.accuracy;', 1, 'test-move-stats.js'],
  ['M69', 'Gengar loses Levitate, so Gen IV is told Earthquake hits it',
    '"gengar":{"id":94,"gens":{"6":[{"slot":1,"hidden":false,"ability":"levitate"}]}}',
    '"gengar":{"id":94,"gens":{}}', 1, 'test-past-abilities.js'],
  ['M70', 'A slot that did not exist yet is shown anyway',
    '    if(!r.ability)return;                       // the slot was empty in this generation',
    '    if(!r.ability){out.push(a);return}', 1, 'test-past-abilities.js'],
  ['M71', 'Removing an absent slot renumbers the ones that survive',
    'out.push({ability:{name:r.ability,url:\'\'},is_hidden:r.hidden,slot:a.slot});',
    'out.push({ability:{name:r.ability,url:\'\'},is_hidden:r.hidden,slot:out.length+1});',
    1, 'test-past-abilities.js'],
  ['M72', 'Generation I is offered a Natures tab for a mechanic that did not exist',
    '  natures:{minGen:3},', '  natures:{},', 1, 'test-generation-tables.js'],

  /* The reverse ability join, and the reload. Both are about a list being COMPLETE rather than
     merely present — a short list still looks like an answer. */
  ['M73', 'The ability page stops adding species that had the ability then (Levitate loses Gengar)',
    /* Re-anchored in 5.50: the reverse scan became an index built once per generation, and this is
       the line that fills it. Emptying it is the same defect the old mutation made. */
    'rows.forEach(function(r){if(r.ability)(idx[r.ability]=idx[r.ability]||[]).push({species:species,row:r})});',
    'rows.forEach(function(r){});', 1, 'test-past-abilities.js'],
  ['M74', 'and stops removing the ones that did not (Cursed Body keeps Gengar in Gen VI)',
    '      if(row&&row.ability!==abilityName)return;',
    '      if(false)return;', 1, 'test-past-abilities.js'],
  ['M75', 'A produced entry carries an id the sprite lookup cannot parse',
    "out.push({pokemon:{name:species,url:'/pokemon/'+PASTABIL[species].id+'/'},is_hidden:!!r.hidden,slot:r.slot});",
    "out.push({pokemon:{name:species,url:''},is_hidden:!!r.hidden,slot:r.slot});",
    1, 'test-past-abilities.js'],
  ['M76', 'Changing generation goes back to hand-clearing caches instead of reloading',
    '  swapTeamForScope();\n  resetToHomeAndReload();',
    '  swapTeamForScope();\n  triggerDataRefresh();', 1, 'test-generation-tables.js'],
  ['M77', 'The reload keeps the previous generation\'s game in the address',
    "  if(typeof locVersion!=='undefined')locVersion='';", '  // kept', 1, 'test-generation-tables.js'],

  /* The damage engine, after the local fallback was deleted in 5.37. Every mutation that used to
     break our own implementation of the formula went with it; what is left guards the ONE engine
     and the plumbing around it. */
  ['M78', 'The engine is built for a hardcoded generation, so the calculator ignores the selector',
    'const gen=SmogonCalc.Generations.get(want);', 'const gen=SmogonCalc.Generations.get(9);',
    1, 'test-calc-engine.js'],
  ['M79', 'The engine cache stops being keyed by generation, so it never rebuilds',
    '  if(CalcMaps&&CalcMapsGen===want)return;', '  if(CalcMaps)return;', 1, 'test-calc-engine.js'],
  ['M80', "Form cards grow with their names again",
    "width:112px;height:104px;", "min-width:84px;", 1, 'test-site-design.js'],
  ['M251', "The hidden ability looks different from the others again",
    ".dx2 .ability-tag,.dx2 .ability-tag.hidden{", ".dx2 .ability-tag{", 1, 'test-site-design.js'],
  /* The past_values convention is the opposite of every other table here, and getting it wrong is
     invisible: it shifts a move's whole history by exactly one generation. */
  /* The search switching itself off. Reported as "it's not really showing the search results, that
     was the best feature on the whole site" — and it was not a rendering problem, it was a flag
     that disabled the handler and was released on a chain that could fail. */
  ['M82', 'The search-suppression failsafe is removed, so one bad navigation kills the search',
    '  _suppressTimer=setTimeout(releaseSearchSuppression,800);', '  // no failsafe',
    1, 'test-dex-search.js'],
  ['M83', 'The flag goes back to being released on a later timer, swallowing what is typed meanwhile',
    '      releaseSearchSuppression();\n      if(typedDuring)onSmartSearch();',
    '      setTimeout(releaseSearchSuppression,300);', 1, 'test-dex-search.js'],
  ['M84', 'Text typed while navigating is overwritten by the restored query',
    '      if(_pendingSearchVal!==null&&!typedDuring){', '      if(_pendingSearchVal!==null){',
    1, 'test-dex-search.js'],
  /* The scoping bug that killed the search. It threw on every keystroke that matched a cached
     ability, which starts the moment you open any Pokemon. */
  ['M85', 'parseRomanGen stops being reachable from getAbilityIntroGen, as it was before 5.39',
    'function parseRomanGen(r){', 'function NOT_parseRomanGen(r){', 1, 'test-dex-search.js'],

  /* 5.41 — the ability card and the ability page disagreeing on screen. Each of these reinstates
     one gate the list used to be missing, which is how the two views drifted apart. */
  ['M87', 'The ability page stops using the shared resolver, so it can drift from the card again',
    'const pokemonList=abilityHoldersFiltered(abilityName,d.pokemon,genNum,genMax)',
    'const pokemonList=abilityHoldersForGen(abilityName,d.pokemon,genNum)', 1, 'test-ability-counts.js'],
  ['M88', 'The shared resolver drops formAllowed, so the Champions roster stops being applied',
    'if(!formAllowed(p.pokemon.name,id,genNum,genMax))return false;\n    // Hidden abilities',
    'if(false)return false;\n    // Hidden abilities', 1, 'test-ability-counts.js'],
  ['M89', 'Hidden-only holders are counted before Gen V, when hidden abilities did not exist',
    'if(p.is_hidden&&genNum<5)return false;\n    return true;\n  });\n}',
    'if(false)return false;\n    return true;\n  });\n}', 1, 'test-ability-counts.js'],
  ['M90', 'The card goes back to counting holders itself instead of reading the resolved count',
    'const genCount=holderCount.get(a.name)||0;',
    "const genCount=a.pokemon.filter(p=>{const m=p.pokemon.url.match(/\\/(\\d+)\\//);return m&&parseInt(m[1])<=genMax}).length;",
    1, 'test-ability-counts.js'],
  ['M91', 'The MEGA badge stops checking the roster, so Z-A megas are advertised in Champions',
    'if(id)return !isChampionsMode||CHAMPIONS_IDS.has(id);', 'if(id)return true;',
    1, 'test-ability-counts.js'],
  ['M92', 'speciesIdBySlug loses its default-form fallback, so zygarde and pyroar stop resolving',
    "const pre=master.find(p=>p.name.indexOf(t+'-')===0);\n  return pre?pre.id:0;",
    'return 0;', 1, 'test-ability-counts.js'],
  ['M93', 'An unresolved mega species is assumed legal rather than excluded',
    'return false;   // unresolved is not a licence to claim it exists',
    'return true;   // unresolved is not a licence to claim it exists', 1, 'test-ability-counts.js'],
  /* M86 was here and has been removed rather than made to pass. It deleted an explicit number
     branch from parseRomanGen, and it survived — correctly, because String(4) falls through the
     Roman table and out of the parseInt below with the same answer. The branch was doing nothing.
     A mutation that cannot be killed because the code it breaks has no effect is a finding about
     the code, not a gap in the tests. */
  ['M81', 'past_values resolves as "this generation and below", shifting every move by one',
    '  const keys=Object.keys(byGen).map(Number).filter(function(n){return n>genNum}).sort(function(a,b){return a-b});',
    '  const keys=Object.keys(byGen).map(Number).filter(function(n){return n>=genNum}).sort(function(a,b){return a-b});',
    1, 'test-move-stats.js'],
];

function runSuite(suite, srcPath) {
  try {
    execFileSync(process.execPath, [path.join(ROOT, 'tests', suite)],
      { cwd: ROOT, stdio: 'pipe', timeout: 180000, env: Object.assign({}, process.env, { HOOPADEX_SRC: srcPath }) });
    return true;   // green
  } catch { return false; }  // red
}

let survived = 0, skipped = 0, killed = 0;
console.log(`mutation check — ${MUTATIONS.length} mutations\n`);

for (const [id, desc, find, repl, expect, suite] of MUTATIONS) {
  const n = PRISTINE.split(find).length - 1;
  if (n !== expect) {
    // The anchor moved. That is not a pass: the mutation is no longer testing anything.
    console.log(`${id}  SKIP   ${desc}\n       anchor matched ${n} times, expected ${expect} — update the anchor`);
    skipped++;
    continue;
  }
  const mutant = path.join(TMP, `${id}.html`);
  fs.writeFileSync(mutant, PRISTINE.split(find).join(repl));

  if (runSuite(suite, mutant)) {
    console.log(`${id}  SURVIVED  ${desc}\n       ${suite} stayed GREEN on broken code`);
    survived++;
  } else {
    console.log(`${id}  killed by ${suite}  —  ${desc}`);
    killed++;
  }
}

fs.rmSync(TMP, { recursive: true, force: true });
console.log(`\n${killed} killed, ${survived} survived, ${skipped} skipped`);
if (survived || skipped) {
  console.log('\nA surviving mutation means a suite claims cover it does not have.');
  process.exit(1);
}
process.exit(0);
