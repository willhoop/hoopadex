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
    return { style: { display: '' }, btnCls,
      querySelectorAll: () => kids,
      querySelector: () => ({ classList: { toggle: (c, on) => { on ? btnCls.add(c) : btnCls.delete(c); } } }) };
  };
  const menus = [mkMenu([mkBtn(false), mkBtn(true), mkBtn(false)]), mkMenu([mkBtn(false), mkBtn(false)]), mkMenu([mkBtn(false, true), mkBtn(false, true)])];
  const T = (0, eval)('var document={querySelectorAll:function(){return __menus}};function fitHeaderTabs(){}' + fn('syncTabMenus') + ';({syncTabMenus})');
  global.__menus = menus;
  T.syncTabMenus();
  check(menus[0].btnCls.has('active') && !menus[1].btnCls.has('active'), 'the Battle button is lit only while one of its pages is open');
  check(menus[0].style.display === '' && menus[2].style.display === 'none', 'and hidden when none of its pages applies here');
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
  check(/body\.detail-open #universal-search-bar\{position:static/.test(src), 'on a Pokémon\'s page the search bar scrolls away');
  check(src.indexOf('\u0090') < 0, 'no stray control character after the back arrow');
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
  const p0 = src.indexOf('const heroArt=artworkFor(p.id);');
  const page = src.slice(p0, src.indexOf("'</div>';", src.indexOf('detailEl.innerHTML=', p0)) + 8);
  const order = (page.match(/Damage taken<\/div>'\+([^']*?)\+'<\/section>'/) || [])[1];
  check(order === 'w4H+wH+rH+r4H+iH', 'damage taken runs ×4, ×2, ×½, ×¼, ×0', order);

  /* The jump chips scroll to a section with the header's height cleared: 500 + 100 - 60 - 10 = 530. */
  let went = null;
  const J = (0, eval)('var window={scrollY:100,scrollTo:function(o){__went(o)}};var document={getElementById:function(){return {getBoundingClientRect:function(){return {top:500}}}},querySelector:function(){return {offsetHeight:60}}};' + fn('dxJump') + ';({dxJump})');
  global.__went = o => { went = o; };
  J.dxJump('dx-sec-moves');
  check(went && went.top === 530, 'a section chip scrolls the section to just under the header', went && went.top);

  check(/const jump=\[\['dx-sec-mu','Matchups'\],\['dx-sec-evo','Evolution'\]\]/.test(page) && /id="dx-sec-moves"/.test(page),
    'chips for Matchups, Evolution and Moves, each with its section');
  check(/heroArt=artworkFor\(p\.id\)/.test(page) && /class="dx-sprite"/.test(page), 'the large artwork, with the in-game sprite beside it');
  ['forms-bar', 'evo-container', 'moves-container', 'smogon-sets-container', 'encounter-locs-container', 'hack-where-container']
    .forEach(id => check(page.includes('id="' + id + '"'), 'the page still has #' + id + ' for its loader'));
}

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
