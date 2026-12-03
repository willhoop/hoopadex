# HoopaDex — Technical Documentation

**Version 2.22 · Last updated 2026-12-02 · HoopaDex v5.80**
Documents the published application, `app/index.html`.
Written in ASD-STE100 Simplified Technical English. Organised with the Diataxis model.

---

## 0. About this document

### 0.1 Purpose
This document tells you how to use, host, and change HoopaDex. A new engineer can use this
document to start work without help.

### 0.2 What HoopaDex is
HoopaDex is a Pokedex web application. It is **one HTML file**. It has no build step, no server,
and no dependencies to install. You open the file and it runs.

The application covers **all nine generations** of the games. It is *generation-aware*. It shows
the type chart, the base stats, the types, the abilities, and the items **as they were in the
generation that you select**. It does not show only the current values.

### 0.3 Terms
| Term | Meaning |
|---|---|
| generation | A numbered era of the games, from 1 to 9. |
| version group | A specific game release, for example `sword-shield`. |
| species id | The National Dex number of a Pokemon. |
| form | An alternative appearance of a species, for example a regional form. |
| pin | A Pokemon, ability, item, or location that you keep on screen for comparison. |
| set | A competitive build: an item, an ability, a nature, stat spreads, and moves. |

---

# PART 1 - TUTORIAL
*Learn HoopaDex.*

## 1.1 Open the application
1. Double-click `app/index.html`.
2. The application opens in your browser.

Installation is not necessary. An internet connection is necessary. See Part 3.4.

## 1.2 Find a Pokemon
1. Type a name in the search bar at the top.
2. Select a result. The application shows the detail view.

The search is fuzzy. It finds a Pokemon if you spell the name incorrectly.

## 1.3 Compare two Pokemon
1. Find the first Pokemon. Add it to the compare list.
2. Find the second Pokemon. Add it to the compare list.
3. Open the **Other** tab. Select **Compare Pokemon**.

## 1.4 Build a team
1. Open the **Team Builder** tab.
2. Add a maximum of six Pokemon.
3. Apply a competitive set to a team member. See Part 2.3.

---

# PART 2 - HOW-TO GUIDES
*Do one task.*

## 2.1 How to see historical data for one generation
1. Select the generation or the game in the filter.
2. The application changes what it shows.

The application changes these items when you change the generation:
- The **type chart**. For example, Steel resisted Ghost and Dark before generation 6.
- The **types of a Pokemon**. Some Pokemon changed type. Fairy did not exist before generation 6.
- The **base stats**. Some Pokemon received stat changes.
- The **abilities**. The application hides an ability that did not exist in that generation.
- The **items**. The application hides an item that did not exist in that generation.
- The **evolution chain**. The application removes an evolution that did not exist.

## 2.2 How to find where a Pokemon appears in a game
1. Open the detail view of the Pokemon.
2. Open the **Locations** tab.
3. Select the game.

The application groups the locations by type of encounter.

## 2.3 How to apply a competitive set
1. Open the **Team Builder** tab.
2. Select a team member.
3. Select a competitive set from the list.

The sets come from public Smogon set data. See Part 3.4.

## 2.4 How to change the theme
1. Click the theme control.
2. The application saves your choice in browser local storage. The key is `hoopa-theme`.

## 2.5 How to release a new version
This rule is written on line 2 of the HTML file. Obey it.

1. Edit the file.
2. Increase the version number in the comment on line 2.
3. The published copy stays named `index.html`, because GitHub Pages serves it as the site entry
   point. The comment on line 2 is its authoritative version marker.
4. Record the change in `CHANGELOG.md`.

**Caution:** The version in the comment and the version in the file name must always agree.

## 2.6 How to host the application
1. Copy the HTML file to a static web host.
2. Do not use a build step. A build step is not necessary.

The application reads public APIs from the browser. Those APIs permit cross-origin requests.

---

# PART 3 - REFERENCE
*Facts.*

## 3.1 File
| Property | Value |
|---|---|
| File | `app/index.html` (published copy; see 3.7) |
| Version | 5.8 |
| Size | Approximately 578 KB |
| Lines | Approximately 8,760 |
| Dependencies | None to install. Two web fonts load from Google Fonts. |
| Browser storage | `localStorage` key `hoopa-theme` |

## 3.2 Tabs
| Tab | Purpose |
|---|---|
| Pokedex | Browse and filter the species list. Open a detail view. |
| Moves | Browse moves. Includes the TM list for each game. A Pokemon's learnset can be sorted by any column and filtered by type. |
| Abilities | Browse abilities. Shows the generation that introduced each one, and which Pokemon have it in the selected generation, alternate forms included. |
| Items | Browse items by category. Shows the generation that introduced each one. |
| Locations | Find where a Pokemon appears, by game. |
| Type Chart | Show the type effectiveness chart for the selected generation. Includes the Defending Type Calculator (3.8). |
| Natures | Show the stat that each nature raises and lowers. |
| Team Builder | Build a team of six, alternate forms included. Apply competitive sets. |
| EV Training | Show EV yields and training locations. |
| Other | Move priority, the physical/special split, regulation changes, speed tiers, bulk allocation. |

## 3.3 Generation-aware data tables
The application holds these tables. They let it show historical data correctly.

| Table | Purpose |
|---|---|
| `GEN_GAMES`, `VG_GEN` | Map a game or a version group to a generation number. |
| `pastTypes` | The types that a **move** had in earlier generations, from PokeAPI `past_values`. |
| `POKEMON_PAST_TYPES` | The types that a **Pokemon** had in earlier generations. Generated, not hand-typed — see 3.4. |
| `PAST_STATS` | The base stats that a Pokemon had in earlier generations. Generated, not hand-typed — see 3.4. |
| `ITEM_INTRO_GEN` | The generation that introduced each item. |
| `EVO_OVERRIDES` | Corrections to evolution chains. |
| `REGIONAL` | Regional forms and the generation that introduced them. |
| `CM` | The type effectiveness chart for each generation. |

## 3.3a Stat formula

The Champions stat model is documented in `docs/STAT-FORMULA.md`, which is generated by
`build/generate-stat-formula.js` from the application's own `bulkStat()` and `SPEED_COLS`.

| | Formula |
|---|---|
| HP | `base + 75 + SP` |
| Every other stat | `floor((base + 20 + SP) * nature)` |

HP takes a different constant and never takes a nature. Level 50 and 31 IVs are fixed in Champions,
which is why there is no level or IV term.

Regenerate rather than editing the article. `tests/test-stat-formula-doc.js` fails if the model
changes and the article is not regenerated.

## 3.4 External data sources
| Source | Used for | Notes |
|---|---|---|
| `pokeapi.co/api/v2/` | Species, Pokemon, moves, abilities, items, item categories, regions | The primary source. |
| `raw.githubusercontent.com/PokeAPI/sprites` | Pokemon sprites and item sprites | Images only. Copy in `app/archive/` (4.13a). |
| `play.pokemonshowdown.com/sprites/` | Champions renders, the item icon sheet, the TM grid's sprites | Images only. Copy in `app/archive/` (4.13a). |
| `data.pkmn.cc/sets/` | Competitive sets for the Team Builder | Public Smogon set data. Copy in `app/archive/` (4.13a). |
| Showdown export format | Team import (paste) | A text format, not a service. Parsed in-app; nothing is sent anywhere. |
| `raw.githubusercontent.com/msikma/pokesprite` | Mint item sprites | Images only. Copy in `app/archive/`. |
| `calc.pokemonshowdown.com` | The Damage Calculator tab (an embedded page) | No copy. If it is gone, the tab is empty. |
| Google Fonts | The Nunito and JetBrains Mono fonts | Cosmetic. The browser's own font is used if it fails. |

**Important:** The application needs an internet connection. It has no offline mode. It does not need
PokéAPI, Showdown or data.pkmn.cc to be up: see 4.13 and 4.13a for what is used when they fail.

### How the generated tables are produced
`PAST_STATS` and `POKEMON_PAST_TYPES` are the embedded tables that are generated rather than written
by hand. `PAST_STATS` is built
by diffing Pokemon Showdown's per-generation mod data — `data/mods/gen{5,6,7,8}/pokedex.ts` in the
`smogon/pokemon-showdown` repository — against Showdown's current Pokedex. Each mod file records how
a generation differs from the one above it, so a `genN` override becomes a `genN+1` cutoff in the
table's "in generations below this, use these values" form.

This is a build-time source, not a runtime one: the generated table is embedded, and the application
never calls Showdown. Regenerate rather than editing entries by hand. The hand-maintained version
that this replaced in 1.96 had only 10 of its 43 entries correct — the rest were filed under the
wrong generation, asserted values that were never real, or were missing.

Two constraints follow from the source data:
- Base stats were stable from Generation II through Generation V, so cutoff 6 is the earliest that
  can exist. Showdown carries no stat overrides for generations 2, 3 or 4.
- Generation I is not modelled, because its single Special stat is a display question rather than a
  value substitution. See `docs/BACKLOG.md` item 14.

`POKEMON_PAST_TYPES` is produced the same way, from the `types` overrides in the same mod files.
It must restore rather than subtract: deleting a type that did not exist yet is only correct where
that type was ADDED to a species. Where Fairy REPLACED a type it loses one — Togetic and Togekiss
were Normal/Flying and rendered as pure Flying in Gens II-V until 1.98.

### Move classes, and the abilities and items that act on them
`IX` is the third generated table, built by `build/generate-interactions.js` and put into
`app/index.html` by `build/embed-interactions.js`. It answers two questions the app previously could
not: *what does this ability do to a class of moves*, and *which moves are in the class*.

The class has a name in the game's own data. Showdown records a set of flags per move — `pulse`,
`punch`, `bite`, `sound`, `bullet`, `slicing`, `wind`, `powder`, `contact`, `protect`,
`reflectable` — and an ability's code tests them directly:

```
megalauncher: {
  onBasePower(basePower, attacker, defender, move) {
    if (move.flags['pulse']) return this.chainModify(1.5);
  },
}
```

So "boosts pulse moves ×1.5" and the seven moves carrying the flag are both read out rather than
typed. The generator emits 36 abilities and 6 items with a rule, and 441 moves with at least one
shown flag.

Four constraints on what it is willing to claim:

- **A multiplier is stated only when its attribution is unambiguous** — one flag tested, one
  `chainModify` in that hook, brace-matched so a modifier in `onSourceModifyDamage` is never
  credited to a flag test in `onBasePower`. Fluffy tests contact and has two branches, so it is
  reported as an interaction with no number rather than being given one of the two.
- **`chainModify` takes either a number or an `[n, 4096]` pair**, which is how the games store a
  modifier. `4915/4096` is 1.2; `5325/4096` is 1.30005, rounded to 1.3, because printing
  "×1.30005" would be accurate and useless.
- **Contact is not tested through the flag.** Three things remove it conditionally — Long Reach,
  Punching Glove, Protective Pads — so Showdown asks `checkMoveMakesContact` instead. Reading that
  call as a contact test is the only reason Rocky Helmet, Rough Skin, Static and fifteen others
  appear at all.
- **An unknown flag fails the build.** `FLAG_LABEL` and `FLAG_INTERNAL` partition the vocabulary
  rather than filtering it, so a flag Showdown adds later cannot be silently dropped.

Comments are blanked before brace matching, and that is correctness rather than tidiness: Oblivious
contains `// Taunt's volatile already sends the -end message`, and a matcher that treats the
apostrophe as a string opener runs past the end of the entry. The first run of the generator did
exactly that and reported Oblivious as blocking powder moves — Overcoat's rule, attributed to its
alphabetical neighbour.

**When behaviour changed** comes from the same mod files as `PAST_STATS`, on the same cutoff
convention. `mods/gen7/abilities.ts` contains `oblivious: { inherit: true, onTryBoost: undefined }`,
which says these abilities did not resist Intimidate in Generation VII or below — so the mechanic
landed in Generation VIII. A mod entry counts only if it changes behaviour; most of the 271 entries
in the gen8 mod are `isNonstandard` or `rating` edits, and counting those would put a "changed in
Gen IX" note on half the ability list.

**Where the two sources disagree, both are kept.** Showdown puts the Intimidate clause at Generation
VIII; the games did not reword the in-game description until Scarlet/Violet. Showdown decides
whether the mechanic is present, because that is a question about the mechanic; PokeAPI's per
version-group text supplies the wording the game itself prints. Neither is stretched to cover the
other.

### Generation-correct descriptions
PokeAPI's `effect_entries.short_effect` has **no generation dimension**, and for a large class of
abilities it is years behind the games. Scrappy's has read "Lets the Pokemon's Normal and Fighting
moves hit Ghost Pokemon" since Generation IV. Tough Claws' still says 1.33×, the Generation VI
value, wrong since Generation VII.

`flavor_text_entries` does carry a line per version group, and `VG_GEN` already maps version group
to generation. `genFlavorText(entries, genNum)` takes the newest entry at or below the selected
generation, falling back to the oldest available when the generation predates them all. Abilities
and moves call the field `flavor_text`; items call it `text`; one helper reads both. Before 5.29
the ability and move paths called `.pop()` — newest regardless of generation — and `loadItemDetail`
took the first English entry, which is the oldest, so a rewritten item description showed its debut
wording for ever.

Where PokeAPI's prose states a multiplier the derived rule disagrees with, the prose is dropped —
`ixContradicts()`. This is a numeric conflict check only. Prose that adds anything else still shows,
because the alternative to suppressing a contradiction is printing both and asking the reader to
arbitrate.

### A move's numbers, and a species' abilities, in an older generation
PokeAPI ships `past_values` on every move — `power`, `accuracy`, `pp` and `type`. The app read only
`type` and discarded the rest, so 140 moves showed the modern number in every generation. Wing Attack
was 35 base power in Generation I and the app said 60; Jump Kick was 70 and the app said 100.

That reached the **damage calculator**, which took `md.power` directly. `TAB_RELEVANCE` has no rule
for `calc`, so the tab is available in every generation. `getMovePowerForGen`, `getMoveAccForGen` and
`getMovePPForGen` now resolve against the selection, and the calculator uses the resolved value.

`makeMoveRecord()` builds every cache entry. Before it, `moveCache` was written from six places and
four of them set `pastTypes:{}`, so whether the app knew a move's history depended on which path
fetched it first — the Pokedex route was generation-aware and the Team Builder route was not, and
both rendered.

`PASTABIL`, generated by `build/generate-past-abilities.js`, covers abilities that differed. Gengar
had **Levitate** from Generation III to VI, a Ground immunity, and the app showed Cursed Body
throughout. That is a worse class than a stale label: an ability feeds the type-matchup answer, so
the wrong answer appears on a different screen from the stale field.

141 species, in three kinds — 112 a slot that did not exist yet, 21 a hidden ability that differed,
8 a normal ability that differed. Rows saying a hidden slot predates Generation V are not shipped;
the app gates that already and duplicating it would be two rules to keep in step.

All three tables use the same cutoff convention as `PAST_STATS`: an entry recorded against
generation N describes N and every generation below it, until a lower entry takes over.

### Who had an ability in that generation, in both directions
`applyPastAbilities` answers "what did this species have then". `abilityHoldersForGen` answers the
reverse — "who had this ability then" — and both are needed for the same question to be answered
consistently from either side. Until v5.34 only the first existed, so Gengar showed Levitate on its
own page in Generation IV while the Levitate page did not list it and the Cursed Body page still did.

The reverse makes two corrections:

- **Remove** a species whose slot held something else then. Cursed Body exists from Generation V, but
  Gengar did not have it until VII.
- **Add** a species whose slot held this ability then. Nothing in PokeAPI's Levitate list mentions
  Gengar at any point, so there is no entry to correct — one is produced, shaped exactly like a real
  entry (including a url the id parser can read) so `formAllowed`, the hidden-ability gate and the
  sprite lookup all read it without knowing it was synthesised.

Removing only the stale entries would leave the question answerable and incomplete, which is the
worse failure: a short list still looks like an answer.

### Changing generation or game reloads the application
`resetToHomeAndReload()` writes the new selection into the address, clears the game-specific location
version, and calls `location.reload()`. Both `onGenNumChange` and `onGameChange` use it, including
the Champions regulation path.

This replaced `triggerDataRefresh()` on those paths in v5.34, reported as "sometimes it still shows
old data". The application holds a dozen caches scoped to the selected generation and
`triggerDataRefresh` cleared the ones that had been remembered. Every cache added afterwards had to
be remembered again, and the failure when one was missed is not an error — it is the previous
generation's answer, rendered with full confidence.

A reload is the only clear-down that cannot be incomplete. The cost is a few seconds of refetching;
what it removes is an entire category of defect rather than one more entry on a list kept in step by
hand. The address is written BEFORE the reload so the reader returns to the selection they asked for,
and the tab resets to the Pokedex because the previous tab's state is exactly what is being discarded.

### Tabs for mechanics an era did not have
`TAB_RELEVANCE` supported a `minGen` rule and did not use it, so Generations I and II were offered a
Natures tab and an Abilities tab. Both mechanics arrived in Generation III, and the tabs rendered a
full modern list — a confident answer to a question those games cannot be asked. Both are now gated.
Champions is Generation IX under the hood and keeps them, because the mode flag and the generation
number are separate questions.

### What a move DID: per-generation move text
`MOVETEXT` is generated by `build/generate-move-text.js` from Showdown's `data/text/moves.ts` and
embedded by `build/embed-move-text.js`. PokeAPI gives one description per move with no generation
dimension, written for the current games, so for an older generation it is somewhere between
incomplete and false.

| Generation | Jump Kick, if it misses |
|---|---|
| I | 1 HP. Flat. |
| II | 1/8 of the damage it would have dealt |
| III to IV | 1/2 of the damage it would have dealt |
| V onward | 50% of the user's own MAXIMUM HP |

138 moves are affected: 73 in Gen I, 62 in II, 58 in III, 56 in IV, 27 in V, 15 in VI, 12 in VII,
7 in VIII, and 0 in Gen IX, which is the generation PokeAPI's text is written for. Generation IX
therefore renders nothing extra, and the panel appears only where there is a correction to make.

**The cutoff convention** is Showdown's own and matches `PAST_STATS`: a `genN` block describes
generation N **and every generation below it**, until a lower override takes over. Resolving a
generation means taking the override with the smallest N at or above it. Bind's summary changes at
gen1 and gen4 only, so Generations II and III read the gen4 text. Resolving downward instead would
hand Generation III the Generation I wording, and nothing about that looks wrong on screen.

Three rules keep it honest, each of which was got wrong first:

- **`shortDesc` only.** A generation block holding just `desc` is saying the long explanation
  differs and the one-line summary does not. The first version fell back to `desc` and was wrong
  twice over: it claimed a difference for moves whose summary had not changed, and it produced a
  437 KB blob with a 232-character median where a short line belongs. 312 of 882 moves carry *some*
  override; only 138 change the summary.
- **Cutoffs, not generations.** Storing an entry per generation duplicated identical text — Jump
  Kick's Gen III and IV wording is the same sentence — and doubled the payload for nothing.
- **Nothing below the move's own debut.** Aurora Veil is a Generation VII move carrying a gen8
  override, so an ungated cutoff search answered "what did Aurora Veil do in Generation III" with a
  real sentence about a move that did not exist.

**Champions is inherited, not verified.** Showdown documents the mainline games and nothing
published describes Champions' move mechanics separately. Champions selects Generation IX here and
so inherits Scarlet/Violet wording. The panel names the rules it is quoting rather than implying the
check has been done; see `docs/BACKLOG.md`.

### The selected game, not only the selected generation
`genFlavorText` prefers the exact version group when a specific game is chosen, falling back to the
generation when that game has no wording of its own. Ruby and FireRed are both Generation III and do
not print the same sentence for Surf; answering at generation granularity ignored half of what the
reader had told the app, since the game selector sits next to the generation one.

`triggerDataRefresh()` re-asks the Moves search rather than emptying it. The move names survive the
refresh and are re-resolved against the new generation — the results genuinely have to be recomputed,
because legality and the Pokemon list are generation-dependent, so re-rendering the stale rows would
be worse than clearing them.

### Where the battle is happening: Nature Power, Secret Power, Camouflage
`ENVMOVES` is generated by `build/generate-environment-moves.js` and embedded by
`build/embed-environment-moves.js`. It answers what these three moves turn into, indexed by
generation, because the mapping changed in every one of them:

| Generation | A cave gives |
|---|---|
| III | Shadow Ball |
| V | Rock Slide |
| VI to VIII | Power Gem |

Generation IX carries a sentence rather than a table — the move cannot be selected — because
rendering nothing there would read as missing data instead of as the answer.

**This is the only table in the application NOT derived from Showdown, and the reason is important.**
Showdown is a battle simulator with no overworld. It has no cave or tall grass to be standing in, so
its per-generation mods collapse the whole table to one hardcoded call:

```
gen3 mod: this.actions.useMove('swift', target)       // one row of a nine-row table
gen4 mod: this.actions.useMove('triattack', pokemon)
gen5 mod: this.actions.useMove('earthquake', pokemon)
```

Each is a correct answer to "what does Nature Power do in a Showdown battle" and a wrong answer to
"what does Nature Power do in Ruby". Deriving from Showdown here would have produced a confident,
precise, single-row falsehood — the failure mode this project exists to prevent, reached through the
source it otherwise trusts most. **A source being good is not the same as a source being applicable.**

The source is Bulbapedia's wikitext through the MediaWiki API — the artefact the site renders from,
not scraped HTML. From Generation VI the terrain MOVES do override the environment, and that part
Showdown models properly, so the four terrain rows are cross-checked against its `onTryHit` and the
build fails on disagreement.

Three parsing rules carry the weight, and each exists because its absence produced a wrong table
that did not throw:

- **Templates resolve innermost-first, repeatedly.** Bulbapedia nests them —
  `{{color|{{locationcolor/text|volcano}}|Volcano}}` is a colour helper used as the colour argument
  of another. A single non-nesting regex matched the inner one as though it were the outer one and
  produced `volcano|Volcano}}` as the name of a place, in eleven rows across all three moves.
- **Generation headings come in three forms.** "Generation III", "Generations IV and V", and
  "Generation VIII onwards"; Secret Power also nests its headings one level deeper than the other
  two. A parser that knew only the first form returned an entirely empty table for two of the three
  moves, which renders as no panel at all — indistinguishable from "this move has no table".
- **Only the Effect section, first table wins.** The scan stops at the first level-2 heading after
  `==Effect==`, which excludes Mystery Dungeon, Rumble and the per-terrain galleries; first-wins
  keeps Secret Power's in-battle table over the outside-of-battle one repeating the same headings
  lower down, which is about cutting a tree rather than fighting.

### The search must agree with itself about the generation
The universal search runs two passes: exact substring, then fuzzy. Both must apply the same
generation rule, and until 5.31 only the exact one did, because an ability's introduction generation
was resolved inline inside that branch and existed nowhere else. `getAbilityIntroGen()` is now the
single definition and both branches call it.

It returns **0**, not 9, when no source knows the answer. The caller compares against the selected
generation, so a confident 9 would hide every ability whose data has not loaded yet — turning a slow
network into an empty search box. Unknown means "do not exclude it".

The fuzzy pass also deduplicates against `items`, `otherGenItems` and `champNotItems` together.
`items` alone is not the set of things already handled: the exact pass moves later-generation hits
into `otherGenItems`, so checking only `items` let Bullet Punch be listed under MOVES *and* under
NOT IN GEN III at the same time.

### The Champions roster is the one table still hand-maintained
`CHAMPIONS_IDS_MA` and `REG_MB_NEW` are ~200 National Dex numbers written by hand. Everything else
generation-aware in this app is derived — base stats and typing from Showdown's mod data, move
descriptors from the bundled calc engine, the regulation diff by set difference. This one is not,
because no machine-readable Champions roster is published.

A wrong number here is invisible: the dex renders, the filter filters, the article generates, and
all of them are quietly wrong about legality. Two things guard it:

- `tests/test-champions-roster.js` runs on every test pass and checks what needs no network —
  valid dex numbers, no duplicates **in the source literal** (a repeat inside `new Set([...])` is
  silently collapsed, leaving the roster one short while every count still agrees), each regulation
  a superset of its predecessor, and `M-B size == M-A + REG_MB_NEW`.
- **An anchor outside the app.** Every check in the list above is *relational* — it compares the
  rosters to one another. Because M-B is built as M-A plus additions, deleting an id shrinks both
  sides together and every one of those assertions still holds; the architecture review of
  2026-08-03 deleted Venusaur and all 23 suites of the day stayed green. Each regulation's size is
  now also compared against `data/regulations.json`. That file is generated *from* this registry, so
  it cannot prove the roster is correct — only that it cannot change without the committed artefact
  changing in the same pass. Regenerate with `node build/generate-regulations.js`.
- `build/audit-champions-roster.js` answers the evolution-stage question against PokéAPI, cached in
  `data/evolution-cache.json`. As of 2026-08-03: no baby Pokémon, and exactly three entries that are
  not a final stage — Pikachu, Qwilfish (evolves only as its Hisuian form) and Floette (present as
  its Mega, the Eternal Flower, which cannot evolve). Those three are pinned in the test, so a
  fourth arriving is a failure someone has to justify rather than a silent addition.

### Regulation changes are generated, not written
`docs/REGULATIONS.md` and `data/regulations.json` are produced by `build/generate-regulations.js`,
which reads the `CHAMPIONS_REGS` registry out of `app/index.html` and takes the set difference
between each pair of regulations. The in-app Regulation Changes page derives the same diff at
runtime from the same registry, so the article, the page and the Pokedex filter cannot disagree.

Adding a regulation is one edit — a new ID set and one row unshifted onto `CHAMPIONS_REGS` — after
which rerunning the generator updates everything downstream. Species names are fetched from PokeAPI
once and cached in `data/species-names.json`, so reruns work offline and are byte-identical.

A scheduled task, `hoopadex-regulation-watch`, runs this weekly and checks whether a regulation
exists that the app does not know about. It deliberately **does not** invent a roster: a regulation
is roughly 200 dex numbers, and a wrong roster would silently corrupt the dex filter, the
recently-added sort, the article and Team Builder legality at once while still rendering fine. It
reports and asks instead.

`tests/test-past-stats.js` and `tests/test-past-types.js` pin the results and assert the structural
invariants.

## 3.5 Caching and snapshots
The application caches responses in memory. This reduces the number of requests. The caches are
`evoCache`, `speciesCache`, `formSpeciesCache`, and a TM move index. Since 5.50, a species record or
an evolution chain is requested once even when several parts of a page ask for it at the same time
(`fetchJsonShared`), and a move requested twice at once shares one request (`moveRaw`).

The cache is not persistent. The cache clears when you reload the page.

Three snapshot files sit beside `index.html`. Each is loaded with one same-origin request, and the
browser caches it like any other file. See 4.10.

| File | Holds | Size compressed | Read by |
|---|---|---|---|
| `app/dex-index.json` | Name, types, base stats, EV yield and picture for all 1,351 Pokemon and forms | 24 KB | Pokedex cards, type filter, stat sorts, evolution thumbnails, EV tables, startup name lists |
| `app/abilities-index.json` | Name, generation, short effect and holders of all 374 abilities | 30 KB | The Abilities tab |
| `app/moves-index.json` | Every field `makeMoveRecord` reads, for all 937 moves | 100 KB | A Pokemon's move list, the Team Builder, the team editor, the coverage panel |

## 3.6 Champions learnset export
`app/champions-learnsets.json` lists, for each move, every Champions Pokémon that learns it and the
regulations in which that is legal. CHOMP embeds a snapshot of it to check move legality. The file is
approximately 1.7 MB.

**Canonical location:**
`https://raw.githubusercontent.com/willhoop/hoopadex/main/app/champions-learnsets.json`

**Correction (5.48).** This section, and CHOMP's `data/PROVENANCE.md`, gave the location without the
`app/` directory. That URL returns 404. The file has only ever been served from `app/`. CHOMP was not
broken by this, because it embeds a snapshot at build time rather than fetching the file, but anyone
following this document would have found nothing.

**Where the rows come from.** The `reg-ma` and `reg-mb` rows were exported by CHOMP; their original
source is not recorded. The `reg-mc` rows are derived from Showdown's `champions` mod by
`build/generate-champions.js`, which rewrites the file byte for byte on every run. See 4.9.

### Schema
The file is a JSON object. Each key is a move key: the move name in lowercase, with spaces and
punctuation removed.

```json
{
  "acidspray": {
    "name": "Acid Spray",
    "type": "Poison",
    "category": "Special",
    "learnedBy": [
      {
        "species": "Venusaur",
        "num": 3,
        "sid": "venusaur",
        "methods": ["TM"],
        "legalIn": ["reg-ma", "reg-mb"]
      }
    ]
  }
}
```

| Field | Type | Meaning |
|---|---|---|
| *(key)* | string | The move key. Lowercase. No spaces or punctuation. |
| `name` | string | The display name of the move. |
| `type` | string | The move type, for example `Poison`. |
| `category` | string | `Physical`, `Special`, or `Status`. |
| `learnedBy` | array | One entry for each species that can learn the move. |
| `learnedBy[].species` | string | The display name, for example `Slowbro-Galar`. |
| `learnedBy[].num` | number | The National Dex number. |
| `learnedBy[].sid` | string | The species id. Lowercase. |
| `learnedBy[].methods` | array of string | How the species learns the move, for example `TM`. |
| `learnedBy[].legalIn` | array of string | The regulations that allow it: `reg-ma`, `reg-mb`, `reg-mc`. |

**Multiple regulations.** The export holds more than one regulation. A species can be legal in one
regulation and not legal in another. Always check `legalIn` for the regulation that you use.

**Compatibility rule.** This shape is a public contract. CHOMP depends on it. A change to the shape
is a breaking change. Increase the version when you change it.

## 3.7 Published version (GitHub Pages)
The published version is `app/index.html`. It adds three things over version 1.92.

**Live site:** `https://willhoop.github.io/hoopadex/`
**Repository:** `https://github.com/willhoop/hoopadex`

| File | Size | Purpose |
|---|---|---|
| `index.html` | ~633 KB | The application. |
| `calc-engine.js` | ~481 KB | The `@smogon/calc` damage engine. Vendored; no version is recorded — see the architecture review. |
| `champions-learnsets.json` | ~1.4 MB | The legality export. See Part 3.6. |

`calc-engine.js` and `champions-learnsets.json` are checksummed in `data/vendor-pins.json` and
verified by `tests/test-vendor-pins.js` on every run. Neither carries a version number, so the
checksum is what stops either being swapped or truncated unnoticed. A checksum pins the artefact,
not its provenance: the engine's upstream version is still unknown.

### Additions over version 1.92
1. **Champions mode.** A `Champions` option in the generation selector. In this mode the
   application limits the Pokémon and the moves to the Champions roster.
2. **Damage calculator tab.** It uses the official Smogon calculation engine (`@smogon/calc`). It
   supports abilities, items, weather, terrain, stat stages, burn, critical hits, spread damage, and
   screens.
3. **Stat Point (SP) system.** In Champions mode the calculator uses the SP system: 0 to 32 SP for
   each stat, a 66-point total budget, fixed 31 IVs, and level 50. Other generations use the
   classic EV and IV system.


#### How Champions movesets differ from the main games
Pokémon Champions has **no level-up movesets and no TM items**. A species can learn a move, or it
cannot. Any move it can learn is taught directly, at a cost of 100 VP. There is no order, no level
gate, and no item to find.

The export keeps a `methods` field, but in this format the field carries no information: all 14,192
species-and-move pairs hold the single value `["TM"]`. Read the export as a flat legality list for
each regulation. Do not read `methods` as a learn path.

This also means a moveset from Scarlet and Violet is not a guide to Champions legality. The lists
differ. For example, Garchomp can learn Surf in Champions.

### URL format
The application reads the URL hash to open a specific view. Example:
`https://willhoop.github.io/hoopadex/#pokedex/gchampions/gm:reg-mb`

| Part | Meaning |
|---|---|
| `#pokedex` | The tab to open. |
| `gchampions` | Champions mode. For a classic generation, use `g1` to `g9`. |
| `gm:reg-mb` | The regulation in Champions mode, or the game in a classic generation. |

**You do not need a hash to open Champions mode.** The application starts in Champions mode on the
newest regulation. Use the plain address `https://willhoop.github.io/hoopadex/`.

#### Legacy links
Versions before 1.93 wrote `g9` into the hash while the application was in Champions mode. The
reader then used `g9` to leave Champions mode. This made a saved or shared link open the wrong
mode. Version 1.93 corrects this in two ways:

1. `saveHash()` writes `gchampions` when Champions mode is active.
2. The reader ignores a generation number if the same hash also holds a `gm:reg-*` token. Therefore
   old links such as `#pokedex/g9/gm:reg-mb` now open Champions mode correctly.

`tests/test-hash-routing.js` holds these rules. The test file reads the parser out of
`app/index.html`, so the test cannot become different from the shipped code.

### How to add a new Champions regulation
Do these steps when a new regulation starts.

1. Open `app/index.html`.
2. Find `CHAMPIONS_IDS_MA` and `REG_MB_NEW`. Add a constant for the new species list, for example
   `const REG_MC_NEW=[...]` and `const CHAMPIONS_IDS_MC=new Set([...CHAMPIONS_IDS_MB,...REG_MC_NEW]);`
3. Find the block `CHAMPIONS REGULATIONS - newest FIRST`. Add one row to the **top** of the array:

   ```js
   {key:'reg-mc', short:'m-c', label:'Regulation M-C', ids:()=>CHAMPIONS_IDS_MC},
   ```

4. Increment the version number in the comment on line 2.
5. Run `node tests/test-hash-routing.js`. All tests must pass.

Step 3 is the only change that controls behaviour. The default regulation, the dropdown contents,
the URL hash, and the legality note in the move list all read from this array. Do not change them
one at a time.

---

# PART 4 - EXPLANATION
*Why the design is like this.*

## 3.8 Publishing, and how the tests are verified

### How it is published
`bash build/publish.sh`. It checks that `app/index.html` parses, runs every suite, refuses to push
if either fails, guards against a file GitHub will reject, pushes, then verifies that the commit
reached `origin/main` **and** that GitHub Pages actually served the new version number.

Until 2026-08-03 this repository was published by `Projectsuto-publish.bat`, a hidden background
loop that ran `git add -A && git commit && git push` across six repositories every ten minutes with
no test run of any kind. It published a copy of this app left as a syntax error — a blank page —
with every suite of the day still green, and it committed and pushed an architecture review's own
half-finished work while that review was being written. It existed because Claude Cowork would not
push to GitHub itself; that is no longer a constraint, and the script is retired.

`Projects\portfolio\build\publish-gate.js` survives from an intermediate version of that fix and is
useful on its own. From `portfolio/`, `node build/publish-gate.js <repo-dir>` reports whether any
repository is safe to publish. Its tests are in `portfolio/tests/test-publish-gate.js`.

### How the tests are verified
`node build/mutation-check.js`, and it runs in continuous integration.

It applies eleven deliberate defects to the shipped code — a wrong critical-hit multiplier, a wrong
STAB, a missing spread-move reduction, a corrupted historical stat, a deleted roster entry, and so
on — and asserts that the suite which claims to cover each one goes red. The run fails if any defect
survives, and also if an anchor no longer matches, because a mutation that no longer applies is not
a pass.

This exists because the claim it replaces turned out to be false. Part 5 of the white paper stated
that every suite had been mutation-checked. When that was tested on 2026-08-03 against 23 suites and
778 assertions, **five of ten deliberate defects survived undetected**, three of them in the damage
calculator, which had no test that computed a damage number. A mutation check performed once by hand
decays into a claim about the past; running it automatically is the only version of it that stays
true.

### The build scripts
| Script | Produces |
|---|---|
| `build/generate-past-stats.js` | `data/past-stats.json` — historical base stats from Showdown's per-generation mods |
| `build/generate-gen1-special.js` | `data/gen1-special.json` — the single Generation I Special stat |
| `build/generate-item-gens.js` | `data/item-intro-gens.json` — item introduction generations from PokéAPI |
| `build/generate-mega-abilities.js` | `data/mega-abilities.json` — Legends Z-A mega abilities |
| `build/generate-interactions.js` | `data/interactions.json` and `data/interactions.embed.json` — move flags, and the abilities and items that act on them |
| `build/embed-interactions.js` | Rewrites the `IX` table inside `app/index.html` from the generated copy |
| `build/generate-environment-moves.js` | `data/environment-moves.json` and `.embed.json` — what Nature Power, Secret Power and Camouflage become, per generation, from Bulbapedia |
| `build/embed-environment-moves.js` | Rewrites the `ENVMOVES` table inside `app/index.html` from the generated copy |
| `build/generate-move-text.js` | `data/move-text.json` and `.embed.json` — per-generation move descriptions from Showdown's text data |
| `build/embed-move-text.js` | Rewrites the `MOVETEXT` table inside `app/index.html` from the generated copy |
| `build/generate-past-abilities.js` | `data/past-abilities.json` and `.embed.json` — abilities a species had in an earlier generation |
| `build/embed-past-abilities.js` | Rewrites the `PASTABIL` table inside `app/index.html` from the generated copy |
| `build/generate-regulations.js` | `data/regulations.json` and `docs/REGULATIONS.md` |
| `build/generate-champions.js` | Every Champions regulation: rosters, items, usable moves, move values, learnsets, the item diff. See 4.9. |
| `build/generate-regulation-items.js` | **Retired in 5.48.** Its Showdown source was deleted upstream and running it would erase M-C's item changes; it now refuses to run. `data/regulation-items.json` is kept as the frozen M-A → M-B record. |
| `build/generate-dex-index.js` | `app/dex-index.json`. `--check` compares it with live PokeAPI. See 4.10. |
| `build/generate-ability-index.js` | `app/abilities-index.json`. `--check` compares it with live PokeAPI. |
| `build/generate-move-index.js` | `app/moves-index.json`. It refuses to write unless every move builds identically through `makeMoveRecord` from the full record and from the snapshot row. |
| `build/generate-romhacks.js` | `app/hacks/*.json`: each ROM hack's species data, with its cross-check. See 4.12. |
| `build/generate-romhack-data.js` | `app/hacks/*.data.json`: each ROM hack's moves, learnsets, evolutions and items, with its cross-checks. See 4.14. |
| `build/generate-romhack-trainers.js` | `app/hacks/*.trainers.json`: each ROM hack's trainers, by section and area. See 4.15. |
| `build/generate-romhack-encounters.js` | `app/hacks/*.encounters.json`: each ROM hack's wild encounters. See 4.16. |
| `build/generate-ai-docs.js` | `app/ai-docs.json`: the trainer AI, from pret's decompilations. See 4.17. |
| `build/rr-source.js` | Reads Radical Red's one source for the four ROM hack generators. See 4.18. |
| `build/generate-type-changing-moves.js` | The `TYPE_CHANGING_MOVES` block in `app/index.html`: moves whose type is decided when used. See 4.9h. |
| `build/generate-move-values.js` | The `MOVE_GEN_FIX`, `MOVE_GAME_FIX` and `CHAMP_PP` block in `app/index.html`: PP and power corrections per generation and per game, and Champions' PP rule. See 4.9g. |
| `build/generate-priority.js` | The `PRIORITY_MOVES` block in `app/index.html`, from Showdown's per-generation move data. See 4.9f. |
| `build/generate-stat-formula.js` | `docs/STAT-FORMULA.md`, every figure computed by the shipped code |
| `build/audit-champions-roster.js` | Evolution-stage audit of the Champions roster |
| `build/mutation-check.js` | Pass or fail — the tests' own test |
| `build/publish.sh` | A verified deployment |
| `build/omnibus.py` | A PDF from a Markdown report |

Every generated table is compared to its committed derivation by a suite on every run, so the app
and the data cannot drift apart silently. Eight of the twelve files in `data/` are checked this way;
the exceptions are the two caches (`evolution-cache.json`, `species-names.json`), the raw Showdown
extract that `generate-mega-abilities.js` reads, and `interactions.json`, whose trimmed sibling
`interactions.embed.json` is the copy the app carries and the copy the suite compares byte for byte.

---

## 4.1 Why the application is one file
One HTML file has no build step, no dependency tree, and no version conflicts. You can email it,
open it from a disk, or host it anywhere. For a reference tool that one person maintains, this
removes almost all maintenance cost.

The cost is that the file is large. A small change means that you edit a large file. The version
rule in Part 2.5 controls that cost.

## 4.2 Why the application is generation-aware
A Pokedex that shows only current data gives incorrect answers about older games. Steel resisted
Ghost and Dark until generation 6. Fairy did not exist until generation 6. Some Pokemon changed
type or base stats. A player who uses current data to plan an older game will make mistakes.

Therefore the application stores the historical values. It selects the correct values for the
generation that you choose.

## 4.3 Why the application reads live APIs
The full Pokedex is large. Embedded data would make the file very large, and the data would become
old. PokeAPI supplies the bulk data and stays current. The application embeds only the data that
PokeAPI does not supply well: historical types, historical stats, item introduction generations,
and evolution corrections.

The cost is the internet requirement. This cost is accepted.

**Revised in 5.50.** Reading PokeAPI one record at a time made the list views slow. The Abilities tab
made 375 requests, and a Pokemon's page made 86. The bulk of what those views read is now shipped
as three snapshot files (3.5, 4.10). Everything else, including the detail of any single Pokemon,
move, ability or item, is still read live. The snapshots are the data PokeAPI supplied, written down
by a script, not a second source. Each generator has a `--check` mode that compares its file with the
live API.

**Revised in 5.80.** The live sources can disappear. Copies of PokéAPI's JSON (4.13) and of the
pictures and Smogon sets (4.13a) are kept, and used only when the live source fails. The app still
reads live first, so it stays current.

## 4.4 Why the Champions export is a separate file
The Champions export is a separate JSON file, not embedded in the HTML. Two reasons:

1. **Size.** The export is approximately 1.4 MB. Embedding it would make the application slow to
   load for every user, including users who never open Champions mode.
2. **Reuse.** CHOMP reads the same file. A separate file gives one source of truth for legality.
   If the data were embedded in the HTML, CHOMP would need its own copy, and the two copies would
   become different over time.

**Note on version 1.92.** That superseded version did not contain Champions mode
and does not produce this export. Champions mode, the damage calculator, and the export are in the
published version. See Part 3.7.

---

## 4.5 Who has an ability: one resolver, two callers

**`abilityHoldersFiltered(abilityName, apiList, genNum, genMax)`** is the only supported answer to
"which Pokémon have this ability, in the game and generation currently selected". It applies four
gates, in order:

1. `abilityHoldersForGen(abilityName, apiList, genNum)` — resolves the holders **for that
   generation**, adding species that had the ability then and removing ones that gained it later.
   See `PASTABIL` and `build/generate-past-abilities.js`.
2. An unresolvable species id is dropped.
3. `formAllowed(name, id, genNum, genMax)` — carries the Champions roster (`CHAMPIONS_IDS`), the
   battle-only-form rule, the required-stone rule and the form-era range. Shared with the team
   builder search and the calculator picker.
4. Hidden-only holders are dropped below Generation V, where hidden abilities did not exist.

Both callers — `showAbilityPage` and `renderAbilityList` — use it. The list resolves the count
**once per ability** into a `Map` and both filters on it and prints it; resolving twice would double
the work across 373 abilities.

**Do not count holders any other way.** Until 5.41 the list used `id<=genMax` inline, which is gate
3 with everything interesting removed, and the two views disagreed on 267 of 373 rows in Champions
(and on 131 in Generation IX, in the opposite direction). `tests/test-ability-counts.js` asserts
structurally that the shortcut is absent from the list renderer; mutations M87–M93 in
`build/mutation-check.js` each reinstate one gate and must fail that suite.

**`speciesIdBySlug(slug)`** exists because `master` stores a handful of species under their default
form (`zygarde-50`, `pyroar-male`, `meowstic-male`), so an exact lookup on the bare species slug
misses them, and `baseSpeciesId` — which walks prefixes downward — cannot reach them. Exact match
wins over prefix match, so a hyphenated species name (`ho-oh`) is never mistaken for a form. An
unresolved slug returns `0`, and callers must treat that as "not in this game" rather than as
"unknown, allow it".

## 4.6 The Z-A mega table is not the Champions mega table

`CHAMP_MEGA_ABILITIES` is generated by `build/generate-mega-abilities.js` from Showdown's
`pokedex.ts`, using the app's own `MEGAS_ZA` set as the registry of what counts as official. That
set is **Pokémon Legends: Z-A**. It is not the Champions roster, and the two are not
interchangeable: eight of the 42 Z-A Megas are species `CHAMPIONS_IDS` does not contain
(Baxcalibur, Darkrai, Golisopod, Heatran, Magearna, Tatsugiri, Zeraora, Zygarde).

The `MEGA` badge on the abilities list is therefore filtered by the roster before it is drawn. The
generated data was never wrong; the heading it was displayed under was. Any future surface that
reads this table in Champions mode must apply the same filter.

## 4.7 Pinned bars, and a move page that was tried and removed

**`.pinned-bar` is `display:none` in CSS and each renderer must set its own `display`.**
`renderAbilityPins` and `renderLocPins` (removed in 5.79) never did, so those two Viewed bars were built, populated
and invisible from the time they were written until 5.41 — long enough that the Abilities one was
reported as a missing feature rather than a broken one. Any new pinned bar must set `display` in
both branches.

**A move detail page was added in 5.41 and removed in 5.42.** The reasoning for it still stands and
is recorded here so it is not rediscovered as a fresh idea: the Moves tab answers two different
questions through one entry point. `selectTMSuggestion(moveName)` adds a move as a **criterion** to
the "which Pokémon learn all of these" filter, and `goToMove` — the target of universal search —
calls it, so searching a move mutates the tab's filter state and searching a second one intersects
the two.

The page that separated them was rejected on sight for taking the top of the tab and pushing the
filter, which is what the tab is for, most of the way down the screen. The lesson is about the
remedy, not the diagnosis: **a second full-height panel is the wrong shape for this tab.** Anything
attempted here again should be inline or on demand, and must not displace `#tm-criteria`.

## 4.7a What a move shows about its tags

A move shows **what it is** — `CONTACT`, `PUNCH`, `PULSE / AURA` — and nothing about who acts on
that. Both of the things it used to add have been removed for the same reason, one release apart:

- **No bare multiplier on the chip face** (5.43). `CONTACT ×1.3` reads as a property of the move and
  is not one; that is what Tough Claws does to it.
- **No list of who acts on the tag** (5.45). `Boosted ×1.3 by Tough Claws ABILITY` under a move
  whose Pokémon does not have Tough Claws is the same overclaim one line lower down.

`moveInteractions()` and `renderMoveInteractions()` are **deleted**. Do not rebuild them: the join
they performed is real, but the place to state it is the ability page, where `ixFlagMoves` answers
"which moves does this act on" for a reader who is asking about the ability. The reverse question,
asked under every move, is answered wrongly for almost every Pokémon that could use the move.

Earlier, in 5.42, the twenty `affects` rules on `contact` were dropped from the same surfaces — the
abilities a contact move merely sets off are what the word "contact" means, identical on every
contact move in the game. `ixFlagConsequences` still returns them, marked `trigger:true`, and
`tests/test-move-tags.js` asserts they are still derived. The ability pages have room for them.

**No emoji.** The ⚡ that headed the variable-move box was the only one in the interface.

## 4.7b Spread moves

A move's target is read from the bundled `@smogon/calc` engine — the same engine the damage
calculator runs on, so the label cannot disagree with the number the calculator produces. The engine
records `target` **only** for spread moves, which is why its absence is read as single-target.

| Target | Meaning | Moves |
|---|---|---|
| `allAdjacentFoes` | both opponents | 61 |
| `allAdjacent` | both opponents **and your own partner** | 20 |

Keep the two apart. `allAdjacent` is Earthquake, Surf, Discharge, Bulldoze and Self-Destruct; in a
doubles format hitting your own partner is a reason not to bring the move, not a detail. Any other
target value (`all`, `allySide`, …) is **not** treated as spread — `SPREAD_TARGETS` is a whitelist,
and an unrecognised target must not be guessed into one.

`spreadMultForGen(genNum)` returns the damage reduction. It was measured against the bundled engine,
Singles versus Doubles at equal everything, not recalled:

| Generation | Measurement | Multiplier |
|---|---|---|
| I–II | — | `null` — double battles did not exist |
| III | Rock Slide 66 → 34, Surf 20 → 10 | 0.5 |
| IV onward | Rock Slide 66 → 49, Surf 20 → 15 | 0.75 |

`null` rather than `1` is deliberate: "no reduction" and "this format does not exist" are different
answers, and a badge reading "×1 damage" in Generation I would state a rule about a battle you
cannot have. A **status** spread move also returns `mult:null` — it states who it hits and no
multiplier, because there is no damage to reduce.

Rendered by `renderSpreadTag(moveName, compact)` on the move tooltip, the tag row and both learnset
row builders. `compact` drops the words "(hits ally)" for the learnset table, where the row is
already full, and keeps the warning in the colour and the hover text. The badge must show on moves
with no other tags — Dazzling Gleam has nothing to say about contact or sound, and being a spread
move is the most important thing about it — which is why it is not routed through
`moveDescriptors`; that returns Showdown flag keys, and a target is not a flag.

## 4.7c The pill system

**One component, one rule: a pill is a SOLID fill with an ink that contrasts against it.** Colour
carries the meaning. Fill-versus-outline carries nothing, and opacity carries nothing — a
translucent pill has no colour of its own, only the colour of whatever it sits on.

Before 5.44 there were five treatments for the same kind of object: a 15%-opacity wash
(`.type-badge`), three outline styles (`.mv-tag` and its two modifiers) and two more translucent
fills (`.mv-spread`, `.mv-spread-ally`), alongside one genuinely solid pill (`.hidden-pill`).

**Type pills.** `tcStyle(typeOrHex)` is the ONLY thing that writes `--tc` and `--tc-ink`, and every
call site goes through it — `tests/test-pill-system.js` asserts the count. Setting a fill by hand
would leave the ink inherited from a pill of a different colour, which is exactly what produced
white text on Electric yellow. `tcInk()` derives the ink: WCAG relative luminance of the fill, then
whichever of `#ffffff` or `#12121a` contrasts better. Worst case across the eighteen types is
5.62:1 (Poison); most exceed 7:1. The suite asserts not only that each clears 4.5:1 but that the ink
chosen is the *better* of the two, so a future colour change cannot quietly stop choosing.

**Role pills** (`.mv-tag`). Three roles, and the fills reuse `--eff-up-solid` / `--eff-dn-solid` —
the same tokens the type chart cells use — so colourblind mode recolours them without a second
definition. The inks are per-theme tokens (`--pill-up-ink`, `--pill-dn-ink`, `--pill-neut`,
`--pill-neut-ink`) because the accents invert: dark mode's fills take white, while light mode's
paler fills and both of colourblind mode's brighter ones take near-black. All four palette blocks
must define the accent inks; a missing one is invisible, because the pill inherits a colour that
happens to look plausible in one theme.

**Which role a tag gets is derived, not assigned.** Blue requires a boost AND nothing that punishes
the tag; red means blocked or resisted; anything mixed is neutral. Contact is neutral — one ability
boosts it and eighteen punish it, so calling it "good for you" is an overclaim of the same kind as
printing a bare multiplier on the chip face. Measured over the derived table: blue for punch, bite,
pulse and slicing; red for sound, bullet, wind, powder and reflectable; neutral for contact.

**Do not print a bare multiplier on a pill face.** See 4.7a — it reads as a property of the move and
is not one.

## 4.7d The engine flag fallback, and why an empty object is not an answer

`moveDescriptors()` reads move flags from the bundled `@smogon/calc` engine and falls back to the
build-time `IX.moveFlags` table. The contract is "the engine if it is there, the table otherwise".

**The engine carries `flags:{}` on a great many moves.** An empty object is truthy, so
`if(m.flags) return Object.keys(m.flags).filter(...)` returned `[]` and short-circuited the
fallback. 77 of the 441 moves with known tags rendered no tags at all — every reflectable move in
the game, and every powder move — while the app held the data the whole time. The engine branch now
returns only if it produced something.

`tests/test-move-tags.js` runs with no calc engine, which is what exercises the fallback; that is
also why the defect survived, because the engine branch was never executed there. It now tests both
paths. The engine stub is wrapped in an IIFE: an indirect `eval` runs in global scope, so without a
function scope the stub's `var CalcMaps` overwrites the one the rest of the suite uses and later
assertions silently test a fake engine.

## 4.7e The evolution chain, and the two shapes it has to hold

One box renders a linear chain (three cards in a row) and a heavily branching one (Eevee: one card
and eight branches). They are not alike, and laying both out the same way is what made the branching
case unusable — Eevee was a 242px-wide column 1,115px tall inside the half-width slot beside
Defensive Matchups, with the entire left half of the page empty.

Three rules do the work. Each looks removable and none is:

1. **`.evo-branch` is a grid**, `repeat(auto-fill, minmax(240px, 1fr))`. One declaration serves both
   the narrow column (two branches, still inline) and the full-width row (eight branches, three
   across). Do not replace it with a flex column.
2. **The column takes the full row at three or more branches** — `.dx-evo-col.evo-wide` sets
   `flex-basis:100%`, and the parent row already has `flex-wrap:wrap`. **The column must carry no
   inline `flex`.** `flex:1` is shorthand for `flex-basis:0` and outranks the stylesheet; with it
   present the class applies and the column does not move. That is why `.dx-evo-col{flex:1 1 0}`
   lives in CSS and not in the markup.
3. **`.evo-branch-wrap` fills the column** (`width:100%`). A grid whose parent hugs its content has
   nothing to expand into: with the wrapper content-sized, the column widened to 1,106px and Eevee
   still rendered as a single 1,068px stack.

**The arrow width is context-dependent on purpose.** `.evo-branch-row .evo-arrow` is a fixed 112px,
which is what makes every sprite line up across grid rows whether the label is "Lv 16" or three
lines of location names; the label grows downward from a common `padding-top` rather than shoving
the arrow around. A linear `.evo-row` arrow is *not* fixed — forcing the same width there made
three 104px cards plus two 112px arrows exceed the 545px column and wrapped Charizard onto two rows.

Below 640px the grid drops to one branch per row with a 72px arrow and 60px sprites. Ralts nests a
branch inside a branch, producing a card-arrow-card-arrow-card row that no phone width fits, so
`#evo-container` carries `overflow-x:auto` — it scrolls in its own box rather than stretching the
document.

`tests/test-evo-layout.js` is structural, because layout is not testable in node (white paper §5.3).
What it pins is the set of rules above, including the two that failed silently during development:
the inline flex outranking the widening class, and the wrapper not filling.

## 4.7f Card type pills and the sort badge (5.49)

A Pokedex card holds its two type pills on one line. Before 5.49 the row wrapped, so a pair wider than
the card stacked: Medicham's Fighting/Psychic measured 162px against 148px of room on a 182px card, and
the widest pair, Electric/Fighting, measured 168px. Three rules fix it:

- `.card-types` is `flex-wrap:nowrap`, and card pills are 10px (`.card-types .type-badge.small`). The
  selector has two classes on purpose: the plain `.card-types .type-badge` was outranked by
  `.type-badge.small` and had no effect.
- Each `.card` is a size container, and `@container (max-width:159px)` shrinks the pills again on a
  narrow card. The threshold sits above 157px, the widest pair at 10px in Verdana, a wide fallback font
  that a browser blocking Google Fonts would render.
- The narrowest grid column is 172px.

These were measured in the browser at every card width from 172 to 320px in 2px steps, in Nunito and
in Verdana. No width overflowed, and none of the 34 dual-type cards on screen stacked.

The sort badge (`.card-sortstat`) shows which stat the grid is sorted by. Its markup arrived on
2026-08-03 with no style rule, so it rendered as "HP160". It is now a flex row with a gap: a small
quiet label and a 17px number. `tests/test-pill-system.js` pins both.

## 4.9 Champions regulations are derived from Showdown

`build/generate-champions.js` is the one place a Champions regulation enters the app. Run it after a
new regulation appears:

```
node build/generate-champions.js --refresh   # re-read Showdown, then write everything
node build/generate-champions.js             # rewrite from the committed snapshot (offline)
node build/generate-champions.js --check     # write nothing; fail if anything is stale
```

**Source.** Showdown carries each Champions regulation as its own mod. The current one is always
`data/mods/champions`. Each older one is a mod that inherits it and overrides only what differed —
when M-C arrived, `champions` became M-C, `championsregmb` appeared, and `championsregma` was deleted
upstream. An older regulation's mod files are therefore its change list.

**Snapshot.** `--refresh` parses the mods into `data/showdown-champions-extract.json`, recording the
Showdown commit. Every other run reads that file, so reruns are offline and byte-identical.

**What it writes.** Between `/*BEGIN-CHAMPIONS-DERIVED*/` and `/*END-CHAMPIONS-DERIVED*/` in
`app/index.html`: `REG_MC_NEW` and `CHAMPIONS_IDS_MC`; `CHAMPIONS_ITEMS_BY_REG` and
`CHAMPIONS_MOVES_BY_REG`; `CHAMP_MOVE_OVERRIDES`; `REG_LEARNSET_SOURCE_DIFFS`; `REG_MOVE_CHANGES`. It
also rewrites `REG_ITEM_CHANGES`, `app/champions-learnsets.json`, and `data/champions-regulations.json`.
Do not edit any of these by hand. `tests/test-champions-mc.js` runs `--check` and fails if you do.

**The trust anchor.** Before writing anything, the generator derives M-B and compares it with the M-B
already in the app: the roster (208) and the items (148) must match exactly. If they do not, it stops.
A derivation that no longer reproduces the known answer may not produce the unknown one.

**Rules it uses — each one was chosen because it reproduced M-B:**

- A species is in a regulation if **any** of its entries is legal. Base-species-only gives 207, because
  base Floette is illegal and Floette-Eternal (the Mega Floette line) is legal.
- Items: the base item table, then each mod in the inheritance chain, later overriding earlier.
- A learnset row exists for every legal entry with a movepool of its **own**. Megas and battle formes
  share their base's movepool and have no row.

**Adding the next regulation.** Add a row to `REGS` at the top of the generator (newest first; the old
current regulation gains `inherits`), add its row to `CHAMPIONS_REGS` in the app, and run `--refresh`.
If the new regulation *removes* species, the generator stops: rosters are built by adding to the one
before, and that needs extending first.

### 4.9a Champions' move values

Every move value in the app comes from PokéAPI, which describes Scarlet/Violet. Champions changes 63
moves against that: 43 numbers (Protect 5 PP as defined, shown as 8 in the game — see 4.9g, Snipe Shot 85 power, Make It Rain 95% accuracy…), 2
types (Snap Trap is Steel, Growth is Grass), 8 flag sets (Dragon Claw, Shadow Claw and Crush Claw are
slicing; Double Shock is punching; Dragon Cheer is sound) and 12 effects.

`CHAMP_MOVE_OVERRIDES[reg][moveId]` holds only the fields that **differ** from Scarlet/Violet, per
regulation. `champMoveOverride(md, field)` is its only reader. It returns nothing outside Champions
mode, and `champFor` returns nothing when a caller asks about a generation other than the one shown.

It reaches four places:

| Where | How |
|---|---|
| Move power, accuracy, PP | `getMovePowerForGen`, `getMoveAccForGen`, `getMovePPForGen` check it first. An accuracy of `true` becomes `null`, this app's "never misses". |
| Move type | `getMoveTypeForGen` |
| Move tags | `moveDescriptors` wraps `moveDescriptorsBase` and applies `flagsAdd` / `flagsRemove` |
| Damage calculator | `champCalcOverrides` builds the engine's `overrides` |

**Flags are merged in the calculator, not replaced.** The engine's `overrides.flags` replaces the move's
whole flag object. Passing `{slicing:1}` for Dragon Claw would remove `contact`, and with it every Tough
Claws boost and Rocky Helmet chip. `champCalcOverrides` copies the engine's own flags and applies the
change to the copy.

**Not yet applied:** the 12 effect changes (entries with `behaviour: true`). Their descriptions are
still Scarlet/Violet's. See `docs/BACKLOG.md`.

### 4.9b Two sources, and a difference that is not a rule change

M-A and M-B learnsets came from CHOMP's export; M-C's come from Showdown. Compared on M-B they agree on
12,900 species–move pairs. They disagree on Slash for 28 species and Pound for Politoed. Neither is
something M-C changed — the only learnset change M-C declared is Archaludon's.

The generator lists these pairs in `REG_LEARNSET_SOURCE_DIFFS`, and `regulationMoveDiff` skips them, so
the Regulation Changes page reports only declared changes. `data/champions-regulations.json` names them
under `sourceDifferencesNotRuleChanges`. If a later regulation adds a new kind of source disagreement,
`tests/test-champions-mc.js` fails until someone looks at it.

### 4.9c Base stats are embedded, so Speed Tiers does not download (5.49)

Speed Tiers and Bulk list every species and form in the regulation. Before 5.49 they fetched each
one from PokeAPI first, about 70 MB of JSON for a table of numbers. On a cold load Speed Tiers took
14,042 ms. It now takes 37 ms and makes no requests.

The generator writes `CHAMP_BASE_STATS`: base stats for every entry legal in any regulation, from
Showdown's `pokedex.ts`. That is 349 entries in about 12 KB. `rosterStatList(p)` reads a row's stats.
It prefers the PokeAPI data already loaded in `dc[p.id]`. If that is missing, it uses
`champBaseStats(p)`, which looks the name up through `champSdId`. That function maps PokeAPI's form
names onto Showdown's ids: it drops `-breed` and `-cap`, turns `-battle-bond` into `-bond`, `-male`
into `-m` and `-female` into `-f`, then removes the hyphens. If there is still no match, a species with
an id of 1025 or below falls back to its species entry. The loader is only given the ids this cannot
place, which is normally none.

The table was checked against PokeAPI before it replaced the fetch. All 331 rows the two sources
share matched. `tests/test-champions-mc.js` checks that every row on the Speed Tiers roster resolves.

### 4.9d Forms a regulation does not allow (5.49)

The roster names species, so it could not say "this species is in, but not this form of it". Every
form of a legal species was therefore shown. The generator now writes `CHAMPIONS_ILLEGAL_FORMS_BY_REG`:
the entries that Showdown's `formats-data.ts` explicitly marks illegal although their species is legal.
M-C has 46 and M-B has 42. They include base Floette (only Floette-Eternal is legal), Pikachu's costume
and cap forms, Battle Bond and Ash Greninja, Galarian Farfetch'd and Mr. Mime, Hisuian Qwilfish, the
Gigantamax and Totem forms, and, under M-B only, the three Z-A Megas. In Champions mode `formAllowed`
asks `champFormIllegal(name)` and hides a listed form everywhere it checks, including the roster, the
calc and Speed Tiers. Before 5.49, Speed Tiers, Bulk and the calculator offered 20 of them. The species rule in §4.9 is unchanged: a
species is in if any of its entries is legal, so hiding a form never removes its species.

### 4.9e Held-item groups (5.49)

PokeAPI files 72 items under one "held-items" category, so Life Orb, Heat Rock and Electric Seed
appeared in one list. `HELD_ITEM_GROUP` places each of them in one of eight groups: Damage Boosters,
Single-Use, Defensive, Recovery, Terrain Seeds, Extenders, Accuracy & Crits and Other Held Items. Fairy Feather is not placed in a held group; it goes to Type Enhancement, beside
Charcoal. Ogerpon's masks go to Species-Specific. The Items tab applies the table only to PokeAPI
category 12. Every other category keeps PokeAPI's name. `data/pokeapi-held-items.json` is the
72-item snapshot the table was written against.

The group names are written by hand. What each group claims is checked against `itemTraits`, which
the generator reads from Showdown's item code:

- **Terrain Seeds:** exactly the items that react to a terrain change.
- **Extenders:** exactly the items named in a `durationCallback` of a weather, terrain, screen or trap.
  The pattern is anchored on indentation. An earlier version ran past the end of the callback and
  counted Binding Band, which strengthens trapping and does not lengthen it.
- **Single-Use:** every item the engine consumes. Two are consumed outside their own entries: Air
  Balloon clears the item directly, and Blunder Policy is consumed in `sim/battle-actions.ts`. The
  test names both, with where it happens.

`tests/test-item-groups.js` fails in five cases: a held item has no group, an item is listed twice, a
group names an item PokeAPI does not file as held, a group's claim no longer matches Showdown, or a
group has no place in the display order. The duplicate check was added after a mutation run. Mutation
M134 listed Binding Band a second time, the later entry won silently, and every other assertion
stayed green.

### 4.9f The Move Priority table is derived from Showdown (5.50)

The table used to be typed by hand, with one value per move for all nine generations. When the
moves were made clickable, every entry was checked against PokeAPI, and 11 of 56 were wrong for the
current generation:

- King's Shield, Spiky Shield, Baneful Bunker and Max Guard were listed at +3. They are +4.
- Counter and Mirror Coat were listed at -6. They are -5, and the table had no -5 row.
- Magic Room and Wonder Room were listed at -7. They have been 0 since Generation VI.
- Mat Block was listed at +4. Its priority is 0; working only on the first turn is a separate rule.
- Zippy Zap was misspelt "Zip Zap" and listed at +1. It is +2.
- Grassy Glide was listed at +1 in all cases. It is +1 only in Grassy Terrain.

Moves whose priority changed between generations also showed their modern value everywhere.

`build/generate-priority.js` reads Showdown's `data/moves.ts` and `data/mods/gen1..gen8/moves.ts`. A
move's priority in generation N is the first override found walking from genN up to the current file.
It writes `PRIORITY_MOVES`: one row per move with its priority in each generation, its Champions value,
its proper name, and a note for a priority that depends on the battle. A move with an
`onModifyPriority` handler needs a written note in `CONDITIONAL`, and the script refuses to run without
one.

One Showdown gap is corrected, with its source written beside it in `CORRECTIONS`. Endure is +3 in
Generations III and IV (Bulbapedia), but Showdown's gen4 mod does not override it, so Showdown gives the
modern +4. The script fails if Showdown later adds the override or the move disappears, so the
correction cannot go stale.

Every current-generation value was cross-checked against PokeAPI when it was generated: 59 of 59
agreed. The page builds its rows from the values the selected generation actually has, so the -5 row
exists because Counter is -5. In Champions mode the page lists only moves legal in the regulation.

The descriptive label beside each number was removed. Each label was written for one generation and
named moves that sit in different brackets in other generations. A long label also ran under the first
move, which was the reported overlap. Every move now shows its description on hover and opens its page
on click. `tests/test-priority.js` renders the real table with the app's own function in Generation IV,
Generation IX and Champions.

### 4.9g PP and power per generation and game, and Champions' changed moves (5.51)

**Champions PP.** Showdown's `mods/champions/scripts.ts` caps every move's PP at 20, then converts it
to `(PP / 5 + 1) * 4`. Moves marked `noPPBoosts` are exempt (Sketch, Revival Blessing, Struggle). The
values in `CHAMP_MOVE_OVERRIDES` are the numbers before this conversion, and the app used to show them
as they were. `champInGamePP` applies the conversion, and `getMovePPForGen` calls it only in Champions
mode, for the generation being shown. `build/generate-move-values.js` refuses to run if Showdown's
conversion code changes. The rule reproduces all 23 PP values on Serebii's "Updated Attacks" page, and
`tests/test-champion-moves.js` checks every one.

**Mainline PP and power.** The generator slices the app's own move functions, `makeMoveRecord` and
`movePastField`, and compares their output with Showdown's per-generation files: 9,568 values across
937 moves. Where they differ, `MOVE_GEN_FIX` holds Showdown's value, and `moveValueFix` returns it
before PokeAPI's.

A difference found in Generation VII only is a Let's Go value. PokeAPI records Let's Go's changes as
Generation VII values. Those are kept in `MOVE_GAME_FIX` and used only when that game is selected. The
generator accepts a move as a Let's Go change only if it appears in `KNOWN_LETSGO` and agrees with
Showdown's `gen7letsgo` mod wherever that mod gives the value. Otherwise it refuses to run.

Accuracy is not corrected. Its disagreements are in Gens I–III and are mostly the two sources
recording "cannot miss" differently (BACKLOG #35). Legends: Arceus is not covered, because Showdown
has no move data for it.

**Champions effects.** `CHAMP_MOVE_TEXT` holds one line for each move that `CHAMP_MOVE_OVERRIDES`
marks as `behaviour`. The lines are written by hand from the specific change in Showdown's
`mods/champions/moves.ts`, because Showdown has no Champions wording. `CHAMP_MOVE_TEXT_EXTRA` holds
Rage Fist, whose change is in Showdown's battle code rather than its move entry. The test fails if
a move is marked `behaviour` without a line, or has a line without the mark. `champMoveDesc` is checked
first by the tooltip, a Pokémon's move list and the Moves tab. On the move page,
`renderMoveMechanics` shows "Changed in Champions" with the Scarlet/Violet rule.

### 4.9h Moves whose type is decided when they are used (5.52)

`VARIABLE_MOVE_INFO` explains about 70 moves whose power varies. It is hand-written, and four of its
entries happen to cover type as well (Weather Ball, Hidden Power, Natural Gift, Terrain Pulse). The
other nine type-changing moves had nothing, so Techno Blast rendered as a Normal move with no link to
the Drives.

Showdown marks a move whose type is decided at use time with an `onModifyType` handler. There are 13.
`build/generate-type-changing-moves.js` writes the nine not already covered, and fails if a
fourteenth appears that nothing describes, so the list cannot fall behind a new generation.

Each mapping is read from Showdown rather than typed:

- Items carry the type they grant: `onDrive` (4 Drives), `onPlate` (17 Plates) and `onMemory` (17
  Memories). Judgment's own code ignores Z-crystals, which also carry `onPlate`, so the generator
  excludes them the same way.
- Form-based moves name their forms in the move's code, as a `switch` (Ivy Cudgel, Raging Bull) or an
  `if/else` (Aura Wheel). The generator reads both shapes, then adds the form that keeps the move's
  own type — plain Ogerpon, Tauros and Morpeko — which the code never mentions because it does
  nothing. It refuses to run if Showdown ever does name that form, since the added row would hide it.
- Three have no table: Revelation Dance, Tera Blast and Tera Starstorm follow the battle. They have a
  written line each, in `NOTES`.

Two further guards: every key must be a move name the snapshot knows, or the panel would silently
never appear; and every type produced must be a real type. `renderVariableMoveInfo` draws a mapping as
the condition plus a type pill, wrapped, because a 17-row table of Plates is a wall. Both surfaces
that show move detail already route through that function, so the move page and a Pokémon's move list
get it together.

## 4.11 One sprite set per game, not per generation (5.53)

PokéAPI ships a sprite set per game group, and a generation can have several. The app held one set
per generation, so FireRed/LeafGreen drew Emerald's sprites. Two tables decide the picture now:

- `GEN_SPRITE_SET` — the set for a generation when no single game is selected. Generations I–VII only.
- `SPRITE_SET_FOR_GAME` — the set for a chosen game, by version group, with `SPRITE_SET_FOR_VERSION`
  for Gold and Silver, which have a set each. A game that keeps the official artwork maps to `null`
  and is listed rather than omitted, so the choice is visible.

Generations VIII and IX keep the official artwork. That decision predates this change (2.6): their
sets are large 3D renders, and Scarlet/Violet's set is empty.

Champions mode is the exception (5.54). `spriteSetFor` returns `generation-ix/champions` when Champions
mode is on and the generation drawn is IX. The set covers 230 of the 231 Regulation M-C species. Base
Floette has no sprite and is not legal; Floette-Eternal has one.

Two facts come from PokéAPI rather than being assumed, both recorded in `app/dex-index.json`:

1. **The file type.** Generation VII is `.gif` and Generation VIII `.webp`. Every URL used to be
   built as `.png`, so Generation VII sprites 404'd on every card and fell back to artwork.
2. **Coverage.** No Generation IV species has a Generation III sprite. Each row carries one bit per
   set, as hex, against the `spriteSets` list in the same file. `periodSprite` returns `''` when the
   selected game has no picture of that Pokémon, and the caller shows the artwork instead. The
   document-wide error handler stays as a backstop.

`spriteSetFor(gen)` answers which set to use; it only honours the selected game when that game
belongs to the generation being drawn, so a Let's Go choice never leaks into a Generation III view.

## 4.12 ROM hacks (5.55)

**Selection.** `ROM Hacks` is an option of `#data-gen-num`. The hack list comes from `ROM_HACKS`, the
one configuration block for hacks. Each entry gives:

- `rules` — the generation whose rules the hack runs on. This sets `selectedGenNum`.
- `base` — the version group and version the hack is built on. This sets `dataGen` and
  `selectedVersion`, so text follows the base game.
- `sprites` — the sprite set to draw, or `null` for official artwork.
- `fairy` — `always`, `never`, or `patch` (an optional patch, shown as a toggle).
- `variants` — for example Complete and Classic.
- `calc` — the URL of the hack's own damage calculator.

The address carries the selection: `ghacks/gm:<hack>/hv:<variant>/hf:1`. A change of hack, variant
or patch reloads the app, as a change of game does.

**Data.** `loadRomHack()` fetches `app/hacks/<hack>[-<variant>][-fairy].json`. Each species is
`[types, [hp, atk, def, spa, spd, spe], [ability 1, ability 2, hidden]]`. The app reads it through
three existing functions, so every view that uses them follows:

- `filterTypesForGen` returns the hack's types.
- `getStatsForGen` returns the hack's stats.
- The detail page's ability list uses `hackAbilities`.

`getChartForGen` uses the Generation VI chart for a hack with the Fairy type. `applyFilters` limits
the roster to the hack's species. `TAB_RELEVANCE` holds back the tabs whose data is not loaded yet
(Locations, Team Builder, Other). From 5.56 Moves, Abilities and Items show the hack's own data (4.14),
and the detail page shows a note in place of moves, evolution and encounters.

**Generation.** `build/generate-romhacks.js` builds every file. Three sources list only changes
(Renegade Platinum, Sacred Gold) or part of a record (FireRed Omega). For those, each species starts
from its base game, read through the app's own generation tables sliced from `index.html`, and the
documented changes are applied. Rules worth knowing:

- Drayano's Renegade Platinum headings carry qualifiers. `(Complete)` and `(Classic)` select a
  version; a form name ("Plant Cloak", "Fan Rotom") applies only when it names the default form.
- Sacred Gold's "+ Ability: X" with no slot number fills an empty second slot. When both slots are
  full, the doc does not say which one it replaces, so nothing is placed and the doc is quoted on the
  species page.
- Sacred Gold's Fairy patch is the canon Generation VI retype, read from the app's type history. The
  two calculator datasets were not usable for it: they disagree with each other about more than Fairy.
- Run & Bun's source is pokeemerald-expansion C. The generator resolves its `#if P_UPDATED_*`
  branches to Generation VIII and expands its macros.
- Platinum Kaizo's sheet is read through the plain CSV export, never gviz. Gviz blanks the "92 (+10)"
  cells, which are exactly the changed stats.

Every record is validated before it is written: one or two real types, six stats from 1 to 255, and
known abilities. Every disagreement with the second source is listed. One the primary source
explains is listed under `explained` with the reason; any other fails `tests/test-romhacks.js`.

## 4.14 ROM hack moves, learnsets and evolutions (5.56)

**Data.** `loadRomHack()` fetches `app/hacks/<file>.data.json` with the species file and sets
`HACK.data`. The file holds:

- `moves` — `{slug: [type, category, power, accuracy, pp, priority, [changed fields], note, base]}`.
  `base` is the base game's six values, or `null` when nothing changed or the move is new.
- `customMoves` — `{slug: name}` for moves made for the hack (`pk-…`, `ek-…`).
- `machines` — `[[label, slug]]`, or `null` (Run & Bun has one TM/Tutor list).
- `learn` — `{id: [[level, slug, level, slug, …], [TM slugs]]}`.
- `evo` — `{fromId: [[toId, [method, …]]]}`, in the wording `parseChain` uses.
- `base` — `{id: [types, stats, abilities]}` as the base game had them, for changed species only.
- `items` — `{sections, tmChanges}`; `checks` and `notes` — the cross-checks and source errata.

**Reading it.** Every move getter (`getMovePowerForGen`, `…Acc…`, `…PP…`, `…Type…`, `…Cat…`) asks
`hackMove()` first. `getMovesForGen` returns `hackMovesFor(id)`, and `getEvoChain` returns
`hackEvoTree(id)`, in hack mode. `ensureMoveData` builds a record for a custom move from the hack.
`renderHackTab` draws the Moves, Abilities and Items panels (`#hack-<tab>-panel`); the class
`hack-mode-tab` hides the base-game Moves and Abilities views.

**Generation.** `build/generate-romhack-data.js` requires `generate-romhacks.js` for its parsers.
Rules worth knowing:

- A move is its **slot** in the hack's move table. Platinum Kaizo is read by sheet row, Emerald Kaizo
  by array index. A slot whose name is the PokéAPI move at that number keeps PokéAPI's slug; others
  become custom moves.
- Base values come from the app's own move functions, sliced from `index.html`, for the hack's base
  generation. Base priority comes from `PRIORITY_MOVES`.
- Power 1 in a ROM is written 0 ("set in battle").
- Renegade Platinum's TMs follow Ultra Sun and Ultra Moon's TM list where the move is a TM there,
  Platinum's otherwise, plus Drayano's listed extras. `checks.tmRule` counts extras the rule gave.
- Sacred Gold applies "() new, {} replaces the move at that level, [] moves an existing move".
- Set `RH_CACHE=<dir>` to keep downloads between runs while you change a parser. Do not set it for
  `--check`.

Every file is validated before it is written: every learnable move is in the move table, levels are
0 to 100, and no evolution method is empty. `tests/test-romhack-data.js` checks values read by hand
from the authors' documents. For results and figures, see white paper §5.12.

## 4.15 ROM hack trainers (5.57)

**Data.** `app/hacks/<hack>.trainers.json`, one file per hack (variants share it):

- `sections` — `[{n, title, areas: [{name, trainers}]}]`. A section ends at the first battle with a
  Gym Leader.
- A trainer is `[key, name, tag, rematch, team]`. A team member is
  `[species id or 0, name, level, item, ability, nature, [moves]]`, with `""` where the source says
  nothing.
- `order` — `game` or `level`. `note` — what the source gives, in a sentence the page shows.

**Tab.** `TAB_RELEVANCE.trainers` is `{hackOnly: true}`. `renderTrainersTab` loads the file once
per hack; `renderTrainerSection` draws the section tabs and the table.

**Notes.** `localStorage['hoopadex.trainerNotes.v1']` holds `{hack: {trainer key: {n: note, b: 1}}}`.
`saveTrainerNote` writes it and removes a trainer's entry when both fields are clear. Export writes
the whole object to a file; import adds a file's entries and replaces the same trainer's entry.

**Opened trainer (5.66).** `trainerSetHtml(member)` draws one card: sprite, types (`hackRec`), item,
ability and nature pills, and the moves, tinted by `hackMove`'s type. `trainerAIChips(bits)` draws the
flags as chips; `AI_CHIP` holds each flag's short name and colour. Add a line to `AI_CHIP` when an engine
gains a flag.

**Copy team.** `trainerShowdown` writes Showdown's text format and leaves out any field the source
does not give.

**Generation.** Rules worth knowing:

- Renegade Platinum and Sacred Gold share one parser (`parseDrayanoTrainers`). An area is a line
  followed by `=` or `---`. A trainer's name alone starts its full sets.
- Renegade Platinum's other sets come from the calculator data, matched by trainer name, species and
  level.
- Platinum Kaizo's split tabs are a grid: a row with text only in column E is an area or a trainer.
- Run & Bun's order is each trainer's first appearance along the calculator data's next/prev chains.
- A later team of the same Leader ("Leader Brawly (2)") does not open a section. A double Gym is one
  section ("Tate & Liza").
- `validate` refuses a trainer with no Pokémon, a level outside 1 to 100, a duplicate key, or a file
  with fewer than 50 trainers.

## 4.16 ROM hack wild encounters (5.58)

**Data.** `app/hacks/<hack>.encounters.json`, one file per hack. FireRed Omega has none.

- `areas` — `[{name, levels, methods: [{m, rows}]}]`, in the source's order.
- A row is `[species id or 0, name, rate % or null, levels]`.

**Tab.** `TAB_RELEVANCE.locations` applies in hack mode. `renderHackTab('locations')` calls
`renderHackLocations`; the base game's view (`initLocations`) does not run. An area's note and tick use
the trainer notes store, keyed `area|<name>`.

**Pokémon page.** In hack mode `renderHackWhere(id)` lists every area and method for the species, in
place of `loadDetailEncounters`.

**Generation.** Rules worth knowing:

- Renegade Platinum: an area is a line followed by `Levels:`. Rod levels come from the document's
  general notes.
- Sacred Gold: an area is a line followed by `Wild Levels:`. A list can wrap onto the next line. A
  tag after a name (`[SG]`, `(Fish)`) stays on the row and is left out of the species lookup.
- Platinum Kaizo: the Encounters tab is a grid, two columns per area.
- Run & Bun: a species' slots are added into one row. Fishing slots follow the file's `groups`.
- A ♂ or ♀ after a space is a gender; attached to the name it is the species (Nidoran).
- `validate` drops a method with no Pokémon, and fails a file with fewer than 20 areas or a method
  whose rates add to more than 105%.

## 4.17 Trainer AI (5.59)

**Data.** `app/ai-docs.json`:

- `engines.gen3`, `engines.gen4` — `flags` (`bit`, `code`, `name`, `text`), `switchRules` (`fn`, `name`,
  `text`), `neverSwitch`, `replacement`, `howItChooses`; Generation IV also `bugs`.
- `hacks.<key>` — `engine` (`gen3`, `gen4` or null), `changes` (the hack's own text or null),
  `changesNote`, `flagCounts`.
- `facts` — the statements the build checked against the code.

**Tab.** `TAB_RELEVANCE.ai` is `{champions: false, aiEngine: true}`: shown in any ROM hack and in
Generations III and IV. `renderAITab` picks the engine with `aiSelection`. On the Trainers tab,
`aiFlagNames(bits, engine)` turns a trainer's sixth field into flag names.

**Generation.** `generate-ai-docs.js` reads the flag list from `battle_ai.h` (Gen III) and
`ai_flags.txt` (Gen IV), and the order of the switch checks from the body of `ShouldSwitch` and
`TrainerAI_ShouldSwitch`. The plain-English lines are in `FLAG_TEXT` and `SWITCH_TEXT`. The build fails:

- if the code has a flag or a switch check with no line;
- if FireRed's switch order differs from Emerald's;
- if any statement in `facts` is no longer true of the code.

A trainer's flags (`generate-romhack-trainers.js`, `addAIFlags`) come from the calculator data's
`ai` field, matched by trainer name, species and level.

## 4.18 Radical Red (5.60)

**Source.** `build/rr-source.js` reads the Radical Red Dex's `data.js` once for every generator. It:

- reorders stats from HP/Atk/Def/Spe/SpA/SpD to HoopaDex's order;
- turns type, ability, move and item numbers into names through the file's own tables;
- turns TM and tutor indices into moves (0 is an empty slot);
- takes each national dex number's default form, and names forms from their key
  ("Geodude (Alola)").

**Files.** `radical-red.json` and `radical-red-hardcore.json` (species, the same), the matching
`.data.json` files, `radical-red.trainers.json` (Normal) and `radical-red-hardcore.trainers.json`,
and `radical-red.encounters.json`.

**Rules worth knowing.**

- `RR_CUT_NAMES` (abilities) and `RR_CUT_MOVES` (moves) map the game's shortened names. Any other
  unknown name is the hack's own: `rr-…`, kept with the game's description.
- Moves from the first "Z-Move" slot on, and "Placeholder" slots, are left out.
- A trainer level of 101-104 is `cap + scaledLevels[level]`, with the cap for the mode.
- Trainer sections are the source's `caps`, in order.
- The app loads a variant's own trainer file first (`romHackFile()`), then the hack's.

## 4.33 Speed ladder, Bulk guide, Locations (5.79)

- Speed Tiers opens as a ladder. `speedLadderHtml` groups the roster by Speed. `speedMod` applies Choice
  Scarf and Tailwind as one 4096-based modifier. `speedStanding` counts the Pokémon your Pokémon moves before,
  ties and moves after. The table view stays; `speedView` remembers the choice.
- `SPEED_COLS` labels are Max, 32 SP, No SP, Min, Max + Scarf and 32 SP + Scarf. After you change a label, run
  `node build/generate-stat-formula.js`.
- Bulk shows one Pokémon. `bulkPlan` gives the spread for a goal: `both`, `phys` or `spec`. `bulkHabit` gives
  the HP-first spread that the page compares against. `bulkScore` is HP × (Def + SpD), or HP × one defence.
- `optimalBulkSpread` accepts the nature as `[Def multiplier, SpD multiplier]`. A single number still applies to
  both defences.
- `otherSubRelevant` shows Speed Tiers and Bulk in Champions only.
- Locations has one list renderer, `renderLocList`. Routes show as numbers. A search opens every section.
  The tab has no generation dropdown and no Viewed bar.
- To open a location from a link, call `openLocWhenReady(find)`. It retries every 250 ms, 60 times, until
  `find()` returns a location name. Do not use a fixed delay.

## 4.32 The page picture (5.78)

- A Pokémon's page shows `periodArt(p)`, the selected game's sprite, as its large picture. `dx-pixel` keeps
  a pixel sprite sharp. If the sprite fails, the image falls back to `artworkFor(id)`.
- `spriteSetFor` no longer handles Champions. `periodSprite` returns `champHomeSprite(id)` first.
- Read the result of `node build/mutation-check.js` before you run `build/publish.sh`. Do not chain them.

## 4.31 Champions renders, Fling, one-time encounters (5.77)

- `periodSprite` in Champions returns `champHomeSprite(id)`: Showdown's home-centered render, with the id
  after `#`. The page-wide image error listener swaps a failed Showdown render to PokéAPI's
  `other/home/<id>.png`, and calls `stopPropagation` so an element's own onerror does not also run.
- `showdownSpriteId(name, id)` builds Showdown's sprite name: the species, a hyphen, the forme run together.
- `flingLine(power, effect, genNum)` writes the Fling line. `loadItemDetail` keeps `flingPower` and
  `flingEffect`. `champItemText` drops wild and breeding sentences in Champions.
- `ENC_ONE_OFF` lists one-time encounter methods. `encChanceText` counts them instead of adding chances.
- `otherSubRelevant(k)` decides the Other pages; `syncOtherSubs` applies it.

## 4.30 Megas in the Pokédex, the table view (5.76)

- `applyFilters` adds `dexMegaEntries(genNum, genMax)`: forms whose name `dexIsMegaName` accepts and
  `formAllowed` allows. `dexBaseOf(p)` gives an entry's species; filters by roster, generation and
  move use it. `dexOrderKey(p)` puts a Mega after its base.
- `formGenRangeUncached`: Megas are Generation VI-VII, and Generation IX only in Champions. Mega Z forms
  are Champions only. Primals are Generation VI-VII.
- Table: `dexView` is `grid` or `table`. `renderDexItems(vis)` draws either. `dexTableRow(e)` reads
  `dexRec`; `setDexSort(k)` sorts from a column header.
- `liteRecord` carries abilities from the snapshot row (index 8: slot 1, slot 2, hidden).

## 4.29 Launch card, forms, Other menu (5.75)

- `LAUNCH_NOTES` in the generator holds Game8's launch changes. The generator checks each one against
  Showdown's launch data and writes `CHAMP_LAUNCH_CHANGES`. `regLaunchCard()` draws it.
- `REG_FORMS_ADDED` lists the forms and Megas each regulation added, by Showdown name.
  `regFormRecord(name)` finds the Pokédex form. Add a row to `REG_FORM_ALIAS` when the names differ.
- Other menu: `#tab-menu-other` has `data-tab="other"`. `syncTabMenus` shows it when `#tab-other` shows.
  `openOtherSub(sub)` opens a page.
- `scrolledHeader(was, y)` sets the header state with two thresholds. Do not use one threshold.

## 4.28 Regulation M-D and the Champions generator (5.74)

- `REGS` in `build/generate-champions.js` names each regulation's Showdown mod and commit (`ref`). `head`
  resolves to a commit on `--refresh`; the snapshot records it under `refs`.
- The generator refuses to write unless four checks pass: M-B matches the app; M-C rebuilt from its commit
  matches the app; M-D adds exactly Showdown's M-C ban list (`config/formats.ts`); every line of
  `PATCH_NOTES` is in Showdown's data.
- To add a regulation: add a `REGS` row and a `PATCH_NOTES` entry from the official notes. Run
  `node build/generate-champions.js --refresh`, then `node build/generate-regulations.js`. Add the row to
  `CHAMPIONS_REGS` in `app/index.html`. Re-pin `app/champions-learnsets.json` in `data/vendor-pins.json`.
- A Showdown difference that the notes do not list goes to `showdownCorrectionsNotRuleChanges` in
  `data/champions-regulations.json` and to `REG_LEARNSET_SOURCE_DIFFS`. The page does not show it.
- The generator writes `REG_MOVE_EFFECT_CHANGES` and `REG_ABILITY_CHANGES` as words from `PATCH_NOTES`.
- `regulationMoveDiff` keys pairs by form (`sid`), not by dex number.
- `ensureChampLS` fetches `champions-learnsets.json?v=APP_VERSION`.

## 4.27 Showdown's calculator, ability cards (5.73)

- `renderCalcTab()` writes an iframe of `showdownCalcUrl()` into `#calc-tab`. Champions gives
  `https://calc.pokemonshowdown.com/champions.html`. Other generations give `?gen=N`. A ROM hack gives
  `hackCalcPanel()`. The tab keeps the frame while the address is the same.
- HoopaDex has no calculator code of its own. `CalcMaps` and `calcEnsureMaps` stay: the move tags read the
  bundled engine's move data. `calcRoster` stays: Speed Tiers, Bulk and the type chart use it.
- Ability list: `holderIds` holds the legal holders of each ability. A card shows six of them and "+N".
- Champions has no Sets section. Other generations read `data.pkmn.cc/sets/genN.json`.
- `.form-pill` has a fixed size. `.dx2 .ability-tag` and `.dx2 .ability-tag.hidden` share one rule.

## 4.26 Plain cards, Moves menus, Champions ability text (5.72)

- Cards, the top band of a Pokémon's page and `.tr-mon` chips use `var(--card-bg)` and `var(--border2)`.
  The type colour `--c` is used only on hover. Do not tint a background by type.
- Moves tab: `#mb-type` and `#mb-cat` call `renderOtherMovesList()`. `filterBrowseMoves(names, type, cat,
  catOf)` filters. `browseMoveCat(name, row, genNum)` gives the category; before Generation IV it uses
  `PHYSICAL_TYPES`. `switchTab('tms')` draws the list.
- Move rows: each `tr.mv-row` calls `moveRowClick(event, name)`. It ignores clicks on `.move-name`, which
  has its own handler.
- A Pokémon's page: `dropDetailSection(el)` removes the `.dx-card` that holds `el`. The sets loader calls it
  when it has no sets. Champions has no `#dx-sec-enc`.
- MEGA tag: `ordinaryHolders(holders)` removes Mega and Primal forms. The tag shows only when an ability has
  no ordinary holder.
- `CHAMP_ABILITY_TEXT` holds the abilities Champions changed. `abilityDescForGen` returns that text in
  Champions. Add a row when Champions changes an ability.

## 4.25 Header, Battle menu, a Pokémon's page (5.71)

- Header: `.header-top` holds the logo, `.tabs` and the game menus. `fitHeaderTabs()` adds
  `tabs-own-row` when the tabs overflow. `body.scrolled` tightens the header. A `ResizeObserver` keeps
  `#universal-search-bar` under the header.
- Battle menu: `.tab-menu` holds tab buttons. Their ids do not change, so `switchTab` and
  `applyTabVisibility` work as before. `syncTabMenus()` lights the menu button and hides an empty menu.
  `toggleTabMenu` places `.tab-menu-list` with `position:fixed`, because `.tabs` scrolls and clips.
- A Pokémon's page: `.dx2` sets `--c` to the type colour. `.dx-hero` holds the artwork
  (`artworkFor(id)`), the name and the stats. `dxJump(id)` scrolls to a `.dx-card` section. Each
  loader writes into the same ids as before.
- `body.detail-open` is set while a Pokémon's page is open. It unsticks the search bar and hides the list
  filters.
- `imgFallback(url)` returns an onerror that tries `url` once and then removes the image.
- `natureWord(plural)` gives "Stat Alignment" in Champions and "Nature" elsewhere.
- Text colours: use `var(--text)` to `var(--text5)`. Do not type a grey hex value.

## 4.24 Detail page, Compare, type calculators (5.70)

- Move menus: `MOVE_SORT_CHOICES` lists `[key, label, direction]`. `sortMovesBy(key)` sorts every move
  table through `sortMovesTable(th, dir)`. `filterMovesByType` reads `#moves-type-filter` and
  `#moves-cat-filter`; each row has `data-mtype` and `data-mcat`.
- Forms: each `.form-pill` has the form's sprite. `fp-mega`, `fp-gmax` and `fp-region` set its colour.
- Compare: `COMPARE_MAX` is the limit. Add a colour to `colors` in `renderCompare` if you raise it.
- Type calculators: `typeGrid(kind, types)` draws the buttons. `tgToggle` writes the hidden selects and
  calls `runDualLookup` or `runCoverage`.
- Shared moves: `sharesBaseMoves(name)` is true for Mega, Primal, Gigantamax, Eternamax and
  `FORM_BATTLE_ONLY` forms. `getMovesForGen` then uses `baseSpeciesId(name)`.

## 4.23 Regulations tab (5.69)

`TAB_RELEVANCE.regs` is `{championsOnly: true}`. `renderRegulationChanges` draws one card for each pair
from `regulationDiffs`. It reads `REG_ITEM_CHANGES`, `REG_MOVE_CHANGES`, `regulationMoveDiff` and, when
it exists, `REG_ABILITY_CHANGES` (`{"<from>-><to>": [{name, change}]}`). Nature colours: a raised stat
uses `--eff-dn` (red) and a lowered stat `--eff-up` (blue). The type chart's axis labels are
`.tc-ax-top` and `.tc-ax-left`, outside the table, so `tcFit` still counts one header row.

## 4.22 Search across a generation change (5.68)

A change of generation reloads the page (`resetToHomeAndReload`). A search result from another
generation calls `switchGenAndSelect`. It writes the search text and the picked result to
`sessionStorage['hoopadex.afterGenSwitch']` before the reload. After `restoreHash`, `init` calls
`resumeAfterGenSwitch`. That function reads the entry once, deletes it, opens the result through
`smartSelect` and puts the search text back. "Switch to Gen X" (`switchToGen`) stores only the text.

## 4.21 Guide and Run tabs, Platinum Kaizo extras (5.64)

**Tabs.** `ALL_TABS` lists every tab once. Use it when you add a tab. `TAB_RELEVANCE.guide` and
`TAB_RELEVANCE.run` are `{hackOnly: true}`.

**Guide.** `app/hacks/<hack>.guide.json` holds `sections`: `{id, title, paras?, list?, table?,
groups?, links?, go?}`. `renderGuideTab` draws it. A hack without a file shows a note.
`build/generate-romhack-guides.js` writes it:

- `pkFromFaq` reads the level caps, the quality-of-life list, the Pokémon you cannot get, the starter
  perks and the rules from the FAQ text export.
- `pkHofRules` reads the Hall of Fame Rules tab. Column C is a heading; each column to the right is
  one level of nesting.
- The build stops if the FAQ and the rules tab give different level caps, or if a question it reads
  is gone.
- Edit `PK_LINKS` to change the links.

**Run.** `localStorage['hoopadex.runs.v1']` holds `{hack: {enc: {area: {sp, id, nick, s, team,
killer}}, caps: {index: true}}}`. `s` is `caught`, `gift`, `traded`, `missed` or `dead`.

- The areas are the encounter file's, with a repeated name shown once.
- `runFamily` walks up the hack's `evo` data. `runDupeOf` compares families with every caught,
  received, traded or dead Pokémon in another area.
- `runSpeciesId` finds a typed name in the area's rows first, then in `master`.
- The level caps are the guide's `caps` table.

**Platinum Kaizo flags.** `parsePKFlags` reads each split tab's HTML view
(`htmlview/sheet?gid=`). It maps each icon address (without its size suffix) in the "AI Flag Key" row
to the label below it, then reads the icons in columns B-D under each "AI Flags:" row. `addPKFlags`
matches the trainers to the CSV by name, in order. A CSV trainer that is not in the HTML (a hidden row)
gets no flags. An HTML trainer that matches no CSV trainer stops the build.

**Non-wild Pokémon.** `PK_NON_WILD` in `generate-romhack-encounters.js` is typed from the sheet.
`pkNonWildCheck` stops the build if a name is not on its tab. Do not add a row without its source tab.

**Pokémon page (5.65).** `hackStatBase(id)` gives the base game's stats when the hack changed them.
The stat bars mark those values and `hackDelta` prints the change. `hackChangesHtml` draws the change
table. `hackFactsHtml` reads `facts` in `hacks/<hack>.json` (Platinum Kaizo only; `buildPK` writes it from
the Personal tab). `hackEvoText` writes the evolution in words. In hack mode the forms bar leaves out a
form that `getFormGenRange` says the game does not have.

**Shared look (5.67).** Use these helpers on a new hack tab:

- `monTint(id)` colours a Pokémon chip by its first type.
- `hackSrc(text)` folds a source note under "About this data".
- `itemSprite(name)` draws PokéAPI's item picture. It hides itself when PokéAPI has none.
- `encMethodColor(method)` gives an encounter method its colour.
- An item table whose first column is "Area" draws each area once, as a header row.

**Items.** `PK_ITEM_CHANGES` is typed from the Item Changes tab, which exports nothing.
`pkItemLocations` and `pkShardTutors` read the community Item Sheet.

## 4.20 Species with a female form (5.62)

PokéAPI names the default form of Basculegion, Meowstic, Indeedee and Oinkologne with a "-male"
suffix. `DEFAULT_SUFFIXES` contains `-male`, so `pokeName` and `formDisplayName` show the species
name. The detail page names the default variety "Male" when its name ends in "-male", and "Standard"
in all other cases. `DEFAULT_FORM_SUFFIXES` is the same list. Do not make a second copy.
`tests/test-form-names.js` tests this.

## 4.19 Team Builder offensive coverage (5.61)

`loadOffensiveCoverage` reads every move of every member through `ensureMoveData`, which reads
`moves-index.json` first. A move counts when `getMoveCatForGen` is not `status` and it is not in
`NO_TYPE_DAMAGE_MOVES` (fixed-damage, returned-damage and one-hit KO moves). Its type is
`getHPType` (Hidden Power named with a type) or `getMoveTypeForGen`. Columns are matched by team slot.
A move that cannot be read is listed under the table. `tests/test-team-coverage.js` runs the function.

## 4.13 The PokéAPI fallback archive (5.55)

`window.fetch` is wrapped at the top of the script. A request to `https://pokeapi.co/api/v2/` goes to
pokeapi.co first. A network error, a 10-second timeout, a 5xx or a 429 sends it to
`raw.githubusercontent.com/willhoop/pokeapi-data/master/data/api/v2/<path>/index.json`. A 404 is
returned as it is. After a failure, requests go straight to the archive for 60 seconds.

The archive differs from the API in two ways, and the wrapper corrects both in the copy it returns:

1. A list is stored whole, so `?limit` and `?offset` are applied by slicing.
2. Links are written as `/api/v2/...`. They are rewritten to `https://pokeapi.co/api/v2/...`, so a
   link the app follows later is still a PokéAPI request, and still falls back.

**The archive repository.** It is a fork of PokeAPI/api-data. `.github/workflows/archive-sync.yml`
runs every Monday. It runs `rsync` without `--delete`, refuses to commit if any file would be
removed, and never force-pushes. Do not use GitHub's "Sync fork" button: it merges upstream
deletions. PokéAPI's two server-update workflows are moved to `.github/workflows-upstream-disabled/`.

**By name (5.80).** The archive stores each record under its number only (`ability/22`). The app asks
for abilities, moves, items and types by name (`ability/intimidate`). Before 5.80 those requests got a
404 from the archive. `pokeapiArchiveResolve` now reads the archive's list for that kind
(`ability/index.json`) once, finds the name's number, and asks for that. A name that is not in the
list is still a 404.

## 4.13a The picture and sets archive (5.80)

`app/archive/` holds copies of pictures and Smogon sets. GitHub Pages serves them with the app.
`build/generate-archive.js` writes them; `--check` downloads again and fails if they are stale.
`app/archive/manifest.json` records each group's source, upstream commit or date, file count, bytes
and SHA-256. `tests/test-archive.js` checks the files against the manifest.

| Group | Source | Why this much |
|---|---|---|
| Per-game sets, Generations I-VI | PokeAPI/sprites `versions/<set>/` | Every set the app draws whose files are PNG. The list is read from `GEN_SPRITE_SET`, `SPRITE_SET_FOR_GAME` and `SPRITE_SET_FOR_VERSION`. |
| Default sprites | PokeAPI/sprites `pokemon/*.png` | The last picture of every fallback chain. |
| Items | PokeAPI/sprites `items/*.png` | Item icons that are not on the Showdown sheet. |
| Champions renders | Showdown `home-centered/` | Every species on any regulation's roster, and its forms, except those in `CHAMPIONS_ILLEGAL_FORMS_BY_REG`. |
| HOME renders | PokeAPI/sprites `other/home/` | Only the Champions Pokemon that Showdown has not drawn. |
| Item sheet | Showdown `itemicons-sheet.png` | Served from the copy first (see below). |
| Mints | msikma/pokesprite | The mint icons. |
| Smogon sets | data.pkmn.cc `sets/gen1-9.json` | The Sets section and the Team Builder. |

Not copied: the Generation VII animated sprites (614 MB), the official artwork (202 MB) and the other
HOME renders (191 MB). GitHub Pages caps a site at 1 GB.

**How the app uses the copies.** The live site is asked first. A capture-phase `error` listener on
`document` (`ARCHIVE COPIES` in `app/index.html`) is registered before the sprite fallback listener.
When an `img` from a live picture host fails, it sets `src` to the copy (`archiveCopyOf`) and stops the
event. When the copy fails, the listener lets the event pass, so the older fallbacks and the image's
own `onerror` run as before. An artwork or HOME copy that fails goes to the copied default sprite of
the same Pokemon, once (`data-archive-last`): a dex card has no `onerror`.

`fetchSmogonSets(genKey)` asks data.pkmn.cc first, then `archive/smogon-sets/<genKey>.json`.

**The item sheet is the exception.** `ITEM_SHEET_URL` points at the copy. `ITEM_SPRITENUM` is a fixed
table of positions on the sheet, so the copy taken with the table always matches it. A CSS background
also has no `error` event, so it could not fall back.

**Cost in normal use.** A Champions form that Showdown has not drawn (57 of 372) now costs one more
request, to the copy, before the PokeAPI HOME render. The request is to the same site and fails fast.

## 4.10 Snapshots for the list views (5.50)

Reported from the live site: "abilities takes forever to load", then "make the whole site flow faster
please". Before 5.50 these were measured:

| View | Before | After |
|---|---|---|
| Abilities tab | 375 requests, about 5 MB | 1 request, 30 KB compressed |
| Abilities list, drawing | about 2.7 s of computation | 11 ms |
| Pokedex, first page | about 60 full records, 100 to 360 KB each | none |
| Type filter or stat sort | up to 1,025 full records | none |
| Startup | two PokeAPI list requests, one after the other, before first paint | none |
| Items tab | an unused 2,200-item list, then 18 category requests in sequence | 18 requests in parallel |
| A Pokemon's page (Charizard) | 86 requests, 3.6 s | 12 requests, 0.23 s |

**The dex snapshot lives in `dl`, not `dc`.** `dc[id]` means "the full record is here", and the
detail page, the team builder and the calculator test it before they read moves or abilities. A
partial record in `dc` would pass that test and break them. `dexRec(id)` returns `dc[id]` if the full
record is loaded, and `dl[id]` otherwise. Only the list views call it.

**A stat sort used to be wrong, not only slow.** Before the full records arrived, it ordered only the
cards that had loaded and put the rest at the bottom in number order. The EV Training table and the
Regulation Changes type counts had the same problem. They now read the snapshot for every Pokemon.

**Moves go through one builder.** A snapshot row is expanded back into the shape of a PokeAPI response
and passed to `makeMoveRecord`, the same function a live response goes through. The generator slices
`makeMoveRecord` from `index.html`, builds all 937 moves both ways, and refuses to write if any record
differs. Only English game text is kept. Its one reader, `genFlavorText`, discards other languages
first. The TM lookup still reads live, because it needs machine and learner data the snapshot does not
hold.

**Drawing the Abilities list** spent most of its time in three helpers, called about 3,000 times:

- `baseSpeciesId` scanned 1,025 names on every call. It now uses a name lookup, `masterByName`.
- `getFormGenRange` built a 50-entry set on every call. It is now cached per name.
- The reverse lookup for abilities that changed between generations scanned the whole `PASTABIL`
  table once per ability. It now uses `pastAbilityIndex`, built once per generation, in the same
  order the scan used.

In the browser, before and after were compared for all 374 abilities in all nine generations, and for
all 1,351 base-species lookups. They were identical.

**Every snapshot has a fallback.** If a file cannot be read, for example when the app is opened from
disk, each view falls back to the per-record requests it made before. `tests/test-fast-load.js` checks
the snapshots against an independent source, Showdown's Pokedex and move data:

- Base stats match for 1,024 of 1,025 species. The exception is Minior: PokeAPI's default entry is
  its Meteor Form, and Showdown's is its Core. The test names it.
- Base stats match for all 260 forms that Showdown names the same way.
- Move type and category match for all 707 moves Showdown shares. Six power, accuracy and PP values
  differ, all PokeAPI quirks, and the test names each one.
- Every ability holder is present in the dex snapshot under the same id and name.

## 4.8 Colourblind mode is removed from the UI (5.50)

Until 5.49 a toggle added `body.cvd`, which redefined the `--eff-*` effectiveness palette, and a
`MutationObserver` on the whole document re-measured the page after every render to decide whether
the button should be visible. The owner asked for it to go: "kill the colorblind option for now it
doesnt work".

In 5.50 the button, `toggleCVD`, `restoreCVD` and the visibility machinery were deleted. The palette
itself stays in the stylesheet as `body.cvd` and `body.light.cvd`, so bringing the mode back means
adding a control and a class toggle, not redesigning the palette. Nothing adds the class now, and a
preference saved under `hoopa-cvd` by an earlier version is ignored, so no reader is left with a
recoloured page they cannot switch back. `tests/test-viz-palette.js` checks all three: the control
is gone, nothing can add the class, and the observer is gone.

---

## References
1. PokeAPI. https://pokeapi.co/
2. PokeAPI sprite repository. https://github.com/PokeAPI/sprites
3. Smogon set data. https://data.pkmn.cc/
4. pokesprite. https://github.com/msikma/pokesprite
5. ASD-STE100 Simplified Technical English. https://www.asd-ste100.org/
6. Procida, D. Diataxis. https://diataxis.fr/
