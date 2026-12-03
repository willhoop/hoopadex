/* HoopaDex — the 5.71 redesign: header, Battle menu, a Pokémon's page, Stat Alignment
 * Run: node tests/test-site-design.js
 *
 * Asked for on 2026-12-02:
 *   "what aesthetic changes would you make to the site", then "okay make the changes in a new version";
 *   "if you think a pokemons page should be redesigned to make it more compact, more colorful and less
 *    text, more interactive and clickable, less dead space, etc go for it";
 *   "natures are now called stat alignment in champions ... add that for champions only".
 * Functions are sliced from the shipped page and run on small inputs written here. Expected values
 * were worked out by hand.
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
const fn = n => { const i = src.indexOf('function ' + n + '('); if (i < 0) throw new Error('no ' + n); const j = src.indexOf('\n}\n', i); return src.slice(i, j + 3); };
const oneLine = n => { const m = src.match(new RegExp('function ' + n + '\\([^)]*\\)\\{[^\\n]*\\}\\n')); if (!m) throw new Error('no ' + n); return m[0]; };

// ---- Stat Alignment, in Champions only -------------------------------------------------------------------
{
  const W = c => (0, eval)('var isChampionsMode=' + c + ';' + oneLine('natureWord') + ';({natureWord})').natureWord;
  check(W(true)() === 'Stat Alignment' && W(true)(true) === 'Stat Alignments', 'Champions calls a Nature a Stat Alignment');
  check(W(false)() === 'Nature' && W(false)(true) === 'Natures', 'every other game still says Nature');
  check(/ntab\.textContent=isChampionsMode\?'Stat Alignment':'Natures';/.test(fn('applyTabVisibility')),
    'the tab is renamed when the page loads, not only when the mode changes');
  check(/natures:natureWord\(true\)/.test(src) && /'\+natureWord\(\)\+'<\/div>'/.test(src),
    'the page title and the Team Builder label use the same word');
}

// ---- the Battle menu -----------------------------------------------------------------------------------------
{
  const mkBtn = (active, hidden) => ({ style: { display: hidden ? 'none' : '' }, classList: { contains: c => c === 'active' && active } });
  const mkMenu = kids => {
    const btnCls = new Set();
    return { style: { display: '' }, btnCls, dataset: {},
      querySelectorAll: () => kids,
      querySelector: () => ({ classList: { toggle: (c, on) => { on ? btnCls.add(c) : btnCls.delete(c); } } }) };
  };
  const menus = [mkMenu([mkBtn(false), mkBtn(true), mkBtn(false)]), mkMenu([mkBtn(false), mkBtn(false)]), mkMenu([mkBtn(false, true), mkBtn(false, true)])];
  /* Other (5.75) is a menu tied to its own tab: it shows exactly when #tab-other shows. Its pages are
     always listed, so without the tie a ROM hack (which has no Other) would still show the menu. */
  const otherMenu = mkMenu([mkBtn(false), mkBtn(false)]); otherMenu.dataset.tab = 'other';
  const tabOther = { style: { display: 'none' } };
  menus.push(otherMenu);
  const T = (0, eval)('var document={querySelectorAll:function(){return __menus},getElementById:function(i){return i==="tab-other"?__tabOther:null}};function fitHeaderTabs(){}' + fn('syncTabMenus') + ';({syncTabMenus})');
  global.__menus = menus; global.__tabOther = tabOther;
  T.syncTabMenus();
  check(menus[0].btnCls.has('active') && !menus[1].btnCls.has('active'), 'the Battle button is lit only while one of its pages is open');
  check(menus[0].style.display === '' && menus[2].style.display === 'none', 'and hidden when none of its pages applies here');
  check(otherMenu.style.display === 'none', 'the Other menu hides when the Other tab does (a ROM hack)');
  tabOther.style.display = ''; T.syncTabMenus();
  check(otherMenu.style.display === '', 'and shows when it does');
  check(['priority', 'split', 'speed', 'bulk', 'evs'].every(k => src.includes(`data-sub="${k}" onclick="openOtherSub('${k}')"`)) &&
    src.includes('function openOtherSub(sub){closeTabMenus();switchTab(\'other\');switchOtherSub(sub)}'),
    'the Other menu lists its five pages, each opening that page');
  check(src.includes('id="tab-calc">Damage Calculator</button>'), 'the calculator tab is spelled out: Damage Calculator');
  const tabs = src.slice(src.indexOf('<div class="tabs">'), src.indexOf('<div class="gen-selector">'));
  const battle = tabs.slice(tabs.indexOf('id="tab-menu-battle"'), tabs.indexOf('switchTab(\'other\')'));
  check(['types', 'natures', 'team', 'calc'].every(t => battle.includes('id="tab-' + t + '"')), 'Type Chart, Natures, Team Builder and Damage Calc sit under Battle');
  check(/syncTabMenus\(\);\n  closeTabMenus\(\);/.test(fn('switchTab')), 'switching tab updates the menu and closes it');
}

// ---- the header --------------------------------------------------------------------------------------------
{
  const top = src.slice(src.indexOf('<div class="header-top">'), src.indexOf('<div id="tooltip"'));
  check(top.indexOf('<div class="tabs">') > top.indexOf('class="logo-row"') && top.indexOf('<div class="tabs">') < top.indexOf('<div class="gen-selector">'),
    'logo, tabs and game menus share one row');
  /* "center" pushed overflowing tabs off the left edge, where they cannot be scrolled to: "Pokédex" read "dex". */
  check(/\.tabs\{[^}]*justify-content:safe center/.test(src), 'the tab row never cuts off its first tab');
  check(/body\.scrolled \.header\{/.test(src) && /new ResizeObserver\(updateSearchTop\)\.observe\(hdr\)/.test(src),
    'the header tightens on scroll and the search bar follows its height');
  check(/body\.detail-open #universal-search-bar\{position:relative!important;top:auto!important/.test(src),
  'on a Pokémon\'s page the search bar scrolls away, and stays above the page so its suggestions are not covered');
  check(src.indexOf('\u0090') < 0, 'no stray control character after the back arrow');
}

// ---- the home cards: one plain background ----------------------------------------------------------------
{
  /* 5.72: "the background color for each mon is confusing". The card's resting background and border
     must not depend on the type colour (--c); only the hover may use it. */
  const card = (src.match(/\n\.card\{([^}]*)\}/) || [])[1] || '';
  check(card.length > 0 && !/var\(--c\)/.test(card), 'every card has the same background, whatever its type', card.slice(-120));
  check(/background:var\(--card-bg\)/.test(card), 'the theme\'s own card colour');
  check(/\n\.card:hover\{[^}]*var\(--c\)/.test(src), 'the type colour shows on hover');
}

// ---- a Pokémon's page --------------------------------------------------------------------------------------
{
  /* An image that fails tries the fallback once, then removes itself. */
  const F = (0, eval)(oneLine('imgFallback') + ';({imgFallback})');
  const img = { dataset: {}, src: 'art.png', removed: false, remove() { this.removed = true; } };
  const handler = new Function(F.imgFallback('sprite.png'));
  handler.call(img);
  check(img.src === 'sprite.png' && !img.removed, 'a missing picture falls back to the sprite');
  handler.call(img);
  check(img.removed, 'and is removed if that fails too');

  /* Damage taken reads worst first. */
  /* The page's template, from its picture to the end of its innerHTML. */
  const p0 = src.indexOf('const heroArt=img||artworkFor(p.id);');
  if (p0 < 0) throw new Error('the page template moved');
  const page = src.slice(p0, src.indexOf("'</div>';", src.indexOf('detailEl.innerHTML=', p0)) + 8);
  const order = (page.match(/Damage taken<\/div>'\+([^']*?)\+'<\/section>'/) || [])[1];
  check(order === 'w4H+wH+rH+r4H+iH', 'damage taken runs ×4, ×2, ×½, ×¼, ×0', order);

  /* 5.72: "honestly no need for this list of things on the pokedex then" - the section buttons are gone. */
  check(!/dx-jump|dxJump|const jump=/.test(src), 'no row of section buttons on a Pokémon\'s page');
  /* 5.72: "the coloring here is also confusing on the background". */
  const hero = (src.match(/\n\.dx-hero\{([\s\S]*?)\}\n/) || [])[1] || '';
  check(hero.length > 0 && !/var\(--c\)/.test(hero) && /background:var\(--card-bg\)/.test(hero), 'the top band is plain, not tinted by the first type');
  /* 5.72: "no need for wild encounters for champions". */
  check(/\(isChampionsMode\?'':'<section class="dx-card" id="dx-sec-enc">/.test(page), 'Champions has no Wild encounters section');
  /* 5.72: "remove the sets if we dont have data for them". */
  {
    let removed = false;
    const sec = { remove() { removed = true; } };
    const Dd = (0, eval)(fn('dropDetailSection') + ';({dropDetailSection})');
    Dd.dropDetailSection({ closest: () => sec });
    check(removed, 'a section with no data is removed');
    const loader = fn('loadSmogonSets');
    check((loader.match(/dropDetailSection\(el\)/g) || []).length === 3 && !/No Smogon sets available/.test(loader),
      'all three empty cases of the sets loader remove the section instead of saying so');
  }
  /* 5.78: "i want whatever generation we are on to be the sprite", "so gen 1 gets the white background guy". */
  check(/const heroArt=img\|\|artworkFor\(p\.id\);/.test(page) && !/class="dx-sprite"/.test(page),
    'the big picture is the selected game\'s own sprite (img, from periodArt), not artwork with a small sprite beside it');
  check(/<img class="dx-art-img'\+\(heroPixel\?' dx-pixel':''\)\+'" src="'\+heroArt\+'"/.test(page) && /\.dx-art-img\.dx-pixel\{image-rendering:pixelated/.test(src),
    'and a pixel sprite drawn large stays sharp');
  ['forms-bar', 'evo-container', 'moves-container', 'smogon-sets-container', 'encounter-locs-container', 'hack-where-container']
    .forEach(id => check(page.includes('id="' + id + '"'), 'the page still has #' + id + ' for its loader'));
}

// ---- a whole move row opens the move (5.72) ------------------------------------------------------------------
{
  /* "clicking on the move text should take you to the move not just the move name". The name has its own
     handler, so a click on it is left alone; anywhere else on the row opens the move. */
  let went = [];
  const R = (0, eval)('function goToMove(n){__go(n)}' + oneLine('moveRowClick') + ';({moveRowClick})');
  global.__go = n => went.push(n);
  R.moveRowClick({ target: { closest: () => null } }, 'surf');
  R.moveRowClick({ target: { closest: q => (/\.move-name/.test(q) ? {} : null) } }, 'surf');
  check(went.join() === 'surf', 'a click on the row opens the move; a click on the name is not counted twice', went.join());
  check((src.match(/<tr class="(missed-move-row )?mv-row" onclick="moveRowClick\(event,/g) || []).length === 2, 'both kinds of move row are clickable');
}

// ---- the Moves tab: type and category menus (5.72) -------------------------------------------------------------
{
  /* "lets have filters like move type, status, phys, special, etc for this search". */
  const M = (0, eval)('var PHYSICAL_TYPES=new Set(["normal","fighting","flying","poison","ground","rock","bug","ghost","steel"]);' +
    'var MOVE_TYPES={"surf":"water","waterfall":"water","rain-dance":"water","ice-beam":"ice","crunch":"dark"};' +
    fn('browseMoveCat') + fn('filterBrowseMoves') + ';({browseMoveCat,filterBrowseMoves})');
  const idx = { surf: ['surf', 'water', 'special'], waterfall: ['waterfall', 'water', 'physical'], 'rain-dance': ['rain-dance', 'water', 'status'],
    'ice-beam': ['ice-beam', 'ice', 'special'], crunch: ['crunch', 'dark', 'physical'] };
  const all = Object.keys(idx);
  const cat9 = n => M.browseMoveCat(n, idx[n], 9);
  check(M.filterBrowseMoves(all, 'water', '', cat9).join() === 'surf,waterfall,rain-dance', 'Water shows the three Water moves');
  check(M.filterBrowseMoves(all, 'water', 'physical', cat9).join() === 'waterfall', 'Water + Physical shows Waterfall');
  check(M.filterBrowseMoves(all, '', 'status', cat9).join() === 'rain-dance', 'Status shows Rain Dance');
  /* Before Generation IV the type decides: Water is special, Dark is special, so Crunch is special in Gen III. */
  check(M.browseMoveCat('crunch', idx.crunch, 3) === 'special' && M.browseMoveCat('waterfall', idx.waterfall, 3) === 'special',
    'in Generation III a damaging move\'s category comes from its type');
  check(M.browseMoveCat('rain-dance', idx['rain-dance'], 3) === 'status', 'and a status move stays a status move');
  check(/id="mb-type"/.test(src) && /id="mb-cat"/.test(src) && /if\(tab==='tms'&&!isRomHack\)\{renderHMBar\(\);renderOtherMovesList\(\)\}/.test(src),
    'the menus are on the Moves tab and the list draws when the tab opens');
}

// ---- Champions' own ability text (5.72) ------------------------------------------------------------------------
{
  /* "i think unseen fist gets a damage reduction man that was the nerf they added" - it does. */
  const mk = champ => (0, eval)('var isChampionsMode=' + champ + ';var WEATHER_ABILITY_TEXT={};function getDataGenNum(){return 9}' +
    src.match(/const CHAMP_ABILITY_TEXT=\{[\s\S]*?\n\};\n/)[0] + fn('abilityDescForGen') + ';({abilityDescForGen})');
  check(/1\/4 damage/.test(mk(true).abilityDescForGen('unseen-fist', 'Contact moves can strike through Protect/Detect.')),
    'in Champions, Unseen Fist says it deals 1/4 damage through Protect');
  check(mk(false).abilityDescForGen('unseen-fist', 'Contact moves can strike through Protect/Detect.') === 'Contact moves can strike through Protect/Detect.',
    'every other game keeps the original text');
  check(/const _d=abilityDescForGen\(a\.name,a\.desc\);/.test(src), 'the ability list uses the same text as the ability page');
}

// ---- Showdown's calculator (5.73) ---------------------------------------------------------------------------
{
  /* "lets just have damage calc link to the showdown one" and "make sure the calculator shown is the
     correct one for the chosen game/ generation/ regulation". */
  const U = (c, g) => (0, eval)('var isChampionsMode=' + c + ';function getDataGenNum(){return ' + g + '}' +
    src.match(/const GEN_ROMAN=[^\n]*\n/)[0] + fn('showdownCalcUrl') + oneLine('showdownCalcLabel') + ';({showdownCalcUrl,showdownCalcLabel})');
  check(U(true, 9).showdownCalcUrl() === 'https://calc.pokemonshowdown.com/champions.html', 'Champions opens Showdown\'s Champions calculator');
  check(U(false, 4).showdownCalcUrl() === 'https://calc.pokemonshowdown.com/?gen=4' && U(false, 4).showdownCalcLabel() === 'Generation IV',
    'Generation IV opens it set to Generation IV');
  check(U(false, 9).showdownCalcUrl() === 'https://calc.pokemonshowdown.com/?gen=9', 'and Generation IX to IX');
  const tab = fn('renderCalcTab');
  check(/if\(isRomHack\)\{document\.getElementById\('calc-tab'\)\.innerHTML=hackCalcPanel\(\);return\}/.test(tab) && /<iframe class="sd-calc-frame" src="'\+url\+'"/.test(tab),
    'a ROM hack keeps its own calculator; everything else shows Showdown\'s in the tab');
  check(/Open in a new tab/.test(tab), 'with a link to open it in its own tab');
  check(!/class="team-calc"/.test(src), 'the Team Builder has no Calc button, since Showdown\'s calculator cannot be handed a set');
}

// ---- form cards are one size (5.73) -------------------------------------------------------------------------
check(/\n\.form-pill\{[^}]*width:112px;height:104px/.test(src), 'every form card is the same size');

// ---- abilities: one look for both kinds (5.73) ---------------------------------------------------------------
/* "lets make the abiltiies slightly bigger and have the hidden and normal abilities match". */
check(/\n\.dx2 \.ability-tag,\.dx2 \.ability-tag\.hidden\{padding:6px 14px;font-size:15px;/.test(src),
  'Ability and Hidden Ability chips share one rule, at 15px');

// ---- the Abilities list shows who has each ability (5.73) ---------------------------------------------------
/* 'idk what to do but this is painful to look at'. Six pictures at most, then +N: with eleven holders, +5. */
check(src.includes(`_ids.slice(0,6).map(function(id){return '<img src="'+spriteFor(id)`) &&
  src.includes(`(genCount>6?'<span class="ac-more">+'+(genCount-6)+'</span>'`),
  'each ability card shows up to six of its holders, then how many more');
check(src.includes('holderIds.set(a.name,hs.map('), 'from the same legal-holder list the count comes from');

// ---- the sort menu's options are bare words (5.73): 'remove the sort: from each option' ---------------------
check(!src.includes('>Sort: ') && src.includes('<option value="dex">Dex no.</option>'), 'the sort menu says Dex no., Speed ... with no Sort: in front');

// ---- Champions has no borrowed sets (5.73) ----------------------------------------------------------------------
check(/\(isRomHack\|\|isChampionsMode\?'':'<section class="dx-card" id="dx-sec-sets">/.test(src) && !/gen9vgc2024/.test(src),
  'a Champions page has no Sets section; the Scarlet/Violet VGC file is not borrowed');

// ---- 5.74: fresh learnsets with each release, and Champions' Flash Fire --------------------------------------
check(/fetch\('champions-learnsets\.json\?v='\+APP_VERSION\)/.test(src), 'the learnset file is fetched with the app version, so a release never pairs with last release\'s data');
check(/'flash-fire':'[^']*stays after it Mega Evolves/.test(src) && /'stalwart':'[^']*Substitute/.test(src), 'Champions shows the December 2 text for Flash Fire and Stalwart');

// ---- 5.75 ------------------------------------------------------------------------------------------------------
{
  /* "i clicked on regulations and it got all crazy and started shaking". Two thresholds: tighten past 80,
     loosen under 20, otherwise keep the state. Worked through by hand: from loose, 50 stays loose and 81
     tightens; from tight, 50 stays tight and 19 loosens. A header change of ~16px cannot cross a 60px gap. */
  const H = (0, eval)(oneLine('scrolledHeader') + ';scrolledHeader');
  check(H(false, 50) === false && H(false, 81) === true, 'the header tightens only past 80px');
  check(H(true, 50) === true && H(true, 19) === false, 'and loosens only under 20px, so the page cannot shake between them');
  check(/classList\.toggle\('scrolled',scrolledHeader\(document\.body\.classList\.contains\('scrolled'\),window\.scrollY\)\)/.test(src),
    'the scroll handler uses the two thresholds');
  /* "can we just have one solid effect/description". */
  check(/const itemText=champItemText\(detail\.effect\|\|itemGameText\);/.test(src) && !/section-label" style="margin-bottom:6px">Description</.test(src),
    'an item shows one description: its effect, or the game\'s line when it has none');
}

// ---- 5.76: Megas in the Pokédex, and the table ------------------------------------------------------------------
{
  /* "we need to add megas as their own especially for the sorting stuff". */
  const M = (0, eval)(oneLine('dexIsMegaName') + ';dexIsMegaName');
  check(['charizard-mega-x', 'absol-mega-z', 'tatsugiri-curly-mega', 'groudon-primal', 'meganium-mega'].every(M), 'Megas, Mega Z forms and Primals count as Mega entries');
  check(!['meganium', 'charizard-gmax', 'raichu-alola', 'mega-test'].some(M), 'and nothing else does - not Meganium, not a Gigantamax or regional form');
  check(/let f=master\.filter\(p=>p\.id<=genMax\)\.concat\(dexMegaEntries\(getDataGenNum\(\),genMax\)\);/.test(src), 'the Pokédex list includes them');
  check(/if\(isChampionsMode\)f=f\.filter\(p=>CHAMPIONS_IDS\.has\(dexBaseOf\(p\)\)\);/.test(src), 'a Mega is in Champions when its base species is');
  /* "being able to sort and see all the stats is pretty good like showdown does it". A row for Charizard:
     78 + 84 + 78 + 109 + 85 + 100 = 534. */
  const env = 'var dexSort="speed";function getDataGenNum(){return 9}function filterTypesForGen(t){return t}function typeBadge(t){return "<b>"+t+"</b>"}' +
    'function getStatsForGen(d){return d.stats}function spriteFor(id){return "s"+id}function formDisplayName(n){return n}function pokeName(n){return n}' +
    'function imgFallback(u){return ""}function artworkFor(id){return "a"+id}function baseSpeciesId(n){return 6}' +
    'function dexRec(id){return {id:6,types:[{type:{name:"fire"}},{type:{name:"flying"}}],abilities:[{ability:{name:"blaze"},is_hidden:false},{ability:{name:"solar-power"},is_hidden:true}],' +
    'stats:[["hp",78],["attack",84],["defense",78],["special-attack",109],["special-defense",85],["speed",100]].map(function(x){return {stat:{name:x[0]},base_stat:x[1]}})}}' +
    src.match(/const DEX_TABLE_STAT=[^\n]*\n/)[0] + oneLine('dexBaseOf') + fn('dexTableRow') + ';dexTableRow';
  const row = (0, eval)(env)({ id: 6, name: 'charizard' });
  const cells = row.match(/<td[^>]*>[^<]*<\/td>/g).map(c => c.replace(/<[^>]+>/g, ''));
  check(cells.slice(-7).join() === '78,84,78,109,85,100,534', 'a table row shows all six stats and their total, 534 for Charizard', cells.slice(-7).join());
  check(/<i>solar power<\/i>/.test(row) && /blaze/.test(row), 'abilities, the hidden one in italics');
  check(/dt-stat dt-on">100</.test(row), 'and the column it is sorted by stands out');
  check(/onclick="setDexSort\(\\''\+c\[0\]\+'\\'\)"/.test(src) && /function setDexSort\(k\)\{/.test(src), 'a column header sorts the list');
  check(/try\{if\(localStorage\.getItem\('hoopadex\.dexView'\)==='table'\)dexView='table'\}catch\(e\)\{\}/.test(src), 'and the choice of cards or table is remembered, safely');
}

// ---- 5.77 ------------------------------------------------------------------------------------------------------
{
  /* "how we get 200 percent encounter?" - Team Magma Hideout's two static Electrode, 100% each, were added up. */
  const E = (0, eval)(src.match(/const ENC_ONE_OFF=[^\n]*\n/)[0] + fn('encChanceText') + ';encChanceText');
  check(E('static', 200, 2) === '2 encounters' && E('static', 100, 1) === '1 encounter' && E('gift', 100, 1) === '1 encounter',
    'a one-time encounter is counted: two static Electrode are "2 encounters", not 200%');
  check(E('walk', 20, 1) === '20%', 'a random encounter keeps its chance');
  /* "for all the fling items lets add the fling descriptor", "paralyze for light ball, flinch for kings rock". */
  const FL = (0, eval)('var isChampionsMode=false;' + src.match(/const FLING_EFFECT=\{[\s\S]*?\};\n/)[0] + fn('flingLine') + ';flingLine');
  check(FL(30, 'paralyze', 4) === '30 power, paralyzes the target.' && FL(10, 'flinch', 9) === '10 power, makes the target flinch.',
    'Fling: Light Ball paralyzes, King\'s Rock makes the target flinch');
  check(FL(30, 'paralyze', 3) === '' && FL(0, '', 9) === '', 'and nothing before Generation IV, when Fling did not exist, or for an item it cannot throw');
  /* Champions has no wild Pokemon and no breeding. */
  const CT = on => (0, eval)('var isChampionsMode=' + on + ';' + fn('champItemText') + ';champItemText');
  const ball = 'Doubles Pikachu\u2019s Attack and Special Attack. Breed on Pikachu or Raichu: Pichu Egg will have Volt Tackle.';
  check(CT(true)(ball) === 'Doubles Pikachu\u2019s Attack and Special Attack.', 'in Champions an item\'s breeding line is dropped', CT(true)(ball));
  check(CT(false)(ball) === ball, 'and kept in the main games');
  /* "lets put the physical special split page only in gens 1-4"; "no need for ev training in champions". */
  const O = (champ, g) => (0, eval)('var isChampionsMode=' + champ + ';function getDataGenNum(){return ' + g + '}' + fn('otherSubRelevant') + ';otherSubRelevant');
  check(O(false, 3)('split') && O(false, 4)('split') && !O(false, 5)('split') && !O(true, 9)('split'), 'Phys / Spec Split shows in Generations I to IV only');
  check(O(false, 9)('evs') && !O(true, 9)('evs') && O(true, 9)('speed'), 'EV Training is not in Champions; Speed Tiers is');
  check(/data-opens="ai" onclick="closeTabMenus\(\);switchTab\('ai'\)">Trainer AI</.test(src) && /aiTop\.style\.display=aiHere&&hack\?'':'none'/.test(src),
    'Trainer AI sits under Other, and on the top row only in a ROM hack');
  /* The Type Chart: "make the top right pop up much bigger", "i dont like the vertical text of offense label". */
  check(/<div id="tc-readout" class="tc-readout">/.test(src) && !/writing-mode:vertical-rl/.test(src.match(/\.tc-ax-left\{[^}]*\}/)[0]),
    'the Type Chart\'s readout is a panel of its own, and the Offense label reads left to right');
  check(/\.tg-btn\{[^}]*background:var\(--c\)/.test(src) && /\.dual-lookup,\.cov-lookup\{border-left:1px solid var\(--border2\)\}/.test(src),
    'the type buttons are solid, and the calculators have no coloured stripe');
  check(src.includes("key('background:var(--eff-up-solid)','×2 super effective')") && src.includes("key('background:var(--eff-dn-solid)','×0.5 not very effective')"), 'the legend swatches use the same solid colours as the cells');
  /* The Team Builder: "the colored cells seem inconsistent". */
  check(/class="tb-btn">Save team</.test(src) && /class="tb-btn">Open in calculator</.test(src), 'the Team Builder\'s buttons share one style');
  check(/class="rg-jump"[^>]*regOpenLaunch\(\)/.test(src), 'the Regulations page points to the launch changes');
  check(/if\(img\.src\.indexOf\(SD_HOME\)===0\)\{[\s\S]{0,200}?img\.src=SPRITE_ROOT\+'other\/home\/'\+id\+'\.png';/.test(src),
  'a Showdown render that does not exist falls back to the same Pokémon\'s PokeAPI render');
check(/e\.stopPropagation\(\);\n  img\.src=img\.src\.replace\(\/\\\/versions/.test(src), 'a failed sprite is replaced once; the card\'s own handler does not also run');
}

// ---- plain chips (5.72) -----------------------------------------------------------------------------------------
check(/\n\.tr-mon\{border-color:var\(--border2\)!important;background:var\(--card-bg\)!important\}/.test(src),
  'Pokémon chips have no type-coloured outline, on every page');

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
