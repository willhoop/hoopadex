# HoopaDex — the deck

### A Pokédex that knows what year it is

**Version 2.9 · Last updated 2026-12-02 · HoopaDex v5.70**
**Will Hooper**

> Plain words only. The math and the citations live in the
> [white paper](HOOPADEX-whitepaper.md).

---

## Slide 1 — What this is

**A complete Pokémon reference in one file that you can open from your desktop.**

No install. No server. No account. One HTML file, about half a megabyte, that works offline
once it has loaded.

---

## Slide 2 — The problem it solves

Every other dex assumes you are playing the newest game.

You are often not. And the rules have changed a lot.

---

## Slide 3 — What actually changed

Three examples, all real:

| Then | Now |
|---|---|
| Dark attacks were **weak** against Steel | They do normal damage |
| Ghost attacks were **weak** against Steel | They do normal damage |
| Fairy **did not exist** | Fairy exists |

---

## Slide 4 — Why that matters

You are playing an old game. You look up "is my Dark move good against this Steel type?"

A normal dex says **yes**.

In the game in front of you, the answer is **no**.

**You were not given a slightly old answer. You were given a wrong one — and nothing told you
to doubt it.**

---

## Slide 5 — The fix

You pick the generation. Everything on the screen re-answers itself for that generation.

Type chart, stats, abilities, evolutions. All of it.

And the generation you picked stays visible on screen, so you always know which set of rules
you are being shown.

---

## Slide 6 — Champions mode

Pokémon Champions plays by different rules, so it gets its own mode.

**Stats work differently.** Instead of the old system, every Pokémon gets 66 points to spread
across its stats, up to 32 in any one. Level is always 50.

**Moves work differently.** There is no learning by level and there are no TMs. A Pokémon can
learn a move or it can't. If it can, you just teach it.

---

## Slide 7 — A surprise worth knowing

The Champions move list is **not** the Scarlet and Violet list.

Real example: **Garchomp learns Surf in Champions. It does not learn Waterfall.**

If you assume the lists match, you will build illegal sets. The dex checks the real list.

---

## Slide 8 — The damage calculator

Champions mode has a built-in damage calculator.

It runs on the same engine the competitive community already uses, so the numbers are the
numbers everyone else gets. The only new part is the Champions stat system layered on top.

---

## Slide 9 — Finding the Pokémon you actually mean

Most dex search is one box, one word, one match.

Here you stack criteria. Type **dark**, press Enter. Type **prankster**, press Enter. Type **rain
dance**, press Enter. Three filters, combined: four Pokémon come back — Murkrow, Sableye, Purrloin
and Liepard.

It works in a static web page with no server because each criterion costs exactly one request —
the API will tell you every Dark type, every Prankster user, and everything that learns Rain Dance,
and the answer is the overlap. Loading all 1,025 Pokémon to filter them locally is what makes this
feel impossible elsewhere.

Teams speak Showdown's format, so a team built here pastes straight into Showdown, Pokepaste or
their calculator — and back again, unchanged.

---

## Slide 9a — Asking the type chart a question instead of reading it

An 18×18 grid is a lookup table. Reading a ×4 off it means finding two cells and multiplying them
in your head.

The Defending Type Calculator asks it directly: pick a defending typing and every attacking type is
resolved against it at once, ×4 first. As of v3.8 it also answers the other half of the question —
who actually has that typing. Fire/Flying in Generation IX: Charizard, Moltres, Ho-Oh, Fletchinder,
Talonflame, Oricorio-Baile.

Only for two types. One type returns hundreds of species, which is a list nobody reads.

And it knows what year it is, like everything else here. Ask for Electric/Steel in Generation I and
you get nothing — Steel did not exist yet, and Magnemite was a pure Electric type until Generation
II. That answer cannot come from asking what Magnemite is today, which is exactly why the list is
re-checked against the historical record rather than trusted as fetched.

---

## Slide 10 — The bug that turned out to be a pattern

Someone noticed Krookodile's Defence looked wrong. It showed 80 for a Generation V game; it was
70 back then.

One entry missing from a table. Except the table was checked properly afterwards, against
published game data — and **only 10 of its 43 entries were right.** Ten species had their
Generation VII change filed one generation too early. Eleven listed numbers that were never real
in any generation. Forty-one changes were missing altogether.

Nobody had noticed, because there is nothing to notice. A wrong stat renders exactly like a right
one.

---

## Slide 11 — So the tables stopped being written by hand

The fix was not to correct 43 entries. It was to stop typing them.

Base stats and historical typing are now **generated** from published per-generation game data.
Move tags come from the same damage engine the calculator runs on. The regulation-change article
is computed from the roster the dex itself filters by.

The rule: **if it can be derived from something published, derive it.** A table you maintain by
hand is wrong the day the world changes and stays wrong. A table you generate is only ever as
stale as the last time you ran it.

---

## Slide 11a — The same problem, hiding in the sentences

Numbers are easy to distrust. Sentences are not, so this one lasted longer.

Every ability in the dex was described by a single line of text with **no year attached to it**.
Scrappy's has read "lets Normal and Fighting moves hit Ghosts" since 2006. Since Generation VIII it
also ignores Intimidate. The dex never said so — in any generation.

The game itself does say so. It carries a different description for each set of games, and the dex
was throwing all but one of them away. It now shows the wording from the games you selected: pick
Scarlet and Violet, you get the Intimidate line. Pick Ultra Sun, you don't — because back then it
was not true.

**And a whole kind of fact was simply missing.** Mega Launcher boosts "pulse moves". Which moves are
those? The dex had no answer. Nothing on Aura Sphere mentioned Mega Launcher either. You could only
find that out if you already knew it.

Those seven moves were never a mystery — the games group them under a tag, and the ability's own
code checks that tag. So the dex now reads it: **Boosts pulse moves ×1.5 — Aura Sphere, Dark Pulse,
Dragon Pulse, Heal Pulse, Origin Pulse, Terrain Pulse, Water Pulse.** Same for punching, biting,
slicing, sound, wind, powder and contact. 36 abilities, 6 items, 441 moves.

One thing worth saying out loud: where the game's description and the game's *behaviour* disagree,
both are shown rather than one picked. The Intimidate resistance started working in Generation VIII.
The description did not mention it until Generation IX. That gap is real, and pretending either
date is the whole answer would be tidier and worse.

---

## Slide 11b — And sometimes the good source is the wrong source

Nature Power turns into a different move depending on where you're standing. In a Gen III cave it's
Shadow Ball. Same cave in Gen V, it's Rock Slide. From Gen VI it's Power Gem. The dex used to say
"uses a move which depends upon the terrain" and leave you there.

The obvious place to look it up was the battle simulator every other table here comes from. It has
the answer — except it doesn't. A simulator has no overworld. There's no cave for it to be standing
in, so it just picks one move per generation and moves on.

That would have sailed through every check we have. Generated, not typed. Reproducible. Checked
against its source. And a nine-row table shown as one row, wearing the credentials of a good source.

**A source being trustworthy isn't the same as a source being about your question.** No amount of
tooling catches that. Somebody has to read it.

So this one table comes from Bulbapedia instead — and the part the simulator *does* get right (the
four terrain moves) is checked against it, with the build failing if they disagree. One source where
one is all there is; two where two exist.

---

## Slide 11c — Two screens, one question, two answers

The list of abilities said Aura Break was on **1 Pokémon**. Clicking it said **0**. One click apart.

The page was right. Working out who has an ability means asking several questions — did this Pokémon
have it *back then*, is it even in the game you've selected, did this form exist yet, was this a
hidden ability before hidden abilities existed. The page asked all of them. The list asked one: *is
this Pokémon's number low enough?* In Champions that counted Zygarde, and Zygarde isn't in Champions.

It wasn't one row. In Champions, 97 abilities advertised Pokémon they didn't have and another 170
had the wrong number — 267 of 373 rows. In Gen IX the mistake ran the other way: the quick version
can't see alternate forms, so it counted *too few*.

Here's the uncomfortable part. Every one of those wrong numbers looked exactly like a right number.
No glitch, no blank, no error — just a plausible integer beside an ability name. The only way to
catch it is to hold both screens in your head at once, and nobody does that. The person who found it
happened to click through at the right moment.

Why did it happen? Because the correct way is a function call with four arguments, and the wrong way
is one line. If you just want a number for a card, the one-liner works — in the sense that a number
appears.

So the fix isn't really "make the number right". It's that there's now **one** piece of code that
answers "who has this ability", and both screens call it. And the test doesn't check that Levitate
says 47 — that would pass again the day someone adds a third way to count. It checks that the
shortcut *isn't in the file*.

**When two parts of a program answer the same question separately they will eventually disagree —
and the cheaper one is the one that looks fine.**

---

## Slide 11d — A number that was true for almost nobody

Every move used to carry a little badge reading **CONTACT ×1.3**. Someone looked at Mortal Spin and
asked what that meant.

That question was the bug. It reads like the move does ×1.3 damage. It doesn't. **Tough Claws** does
×1.3 to it — and only if the Pokémon holding the move happens to have Tough Claws, which almost none
of them do. So the dex was printing a number, right next to a move, that was false for nearly every
Pokémon that could use it.

Nothing looked broken. It was a real multiplier, from a real ability, correctly derived. It was just
answering a question nobody asked, in a place that made it look like the answer to the one they did.

The badge now says **CONTACT**. That's a fact about the move and it's true always. The multiplier
moved to the hover, where the ability can be named — and gained the word it was missing:
*"Tough Claws boosts it ×1.3."*

**A name next to a number is not a fact. The reader has to guess the verb between them, and they
will guess wrong.**

---

## Slide 11e — Knowing a move hits two things

Champions is doubles: two Pokémon a side. So the first thing you want to know about a move is how
many it hits. The dex never said.

Now it does — and it splits a distinction that matters:

- **Rock Slide** hits both opponents.
- **Earthquake** hits both opponents *and your own partner.*

That second one isn't a footnote, it's a reason not to bring the move. So it's marked in red and
says "hits ally" outright.

Spread moves also hit softer. That reduction depends on the year, like everything else here:
**half** in Gen III, **three quarters** from Gen IV on. Those numbers weren't looked up or
remembered — they were measured, by running the same attack through the same engine twice, once in
singles and once in doubles, and reading the difference.

And below Gen III the badge says nothing about a reduction, because double battles didn't exist yet.
"No reduction" and "that format doesn't exist" are different answers, and only one of them is true.

---

## Slide 11f — A new regulation, and a test it had to pass first

Regulation M-C started on 9 September: 23 new Pokémon, 18 new items, and two moves nerfed. None of
it was typed in. It came from Pokémon Showdown, which publishes each regulation's rules as data.

But "Showdown is reliable" isn't a reason to trust it. So before it was allowed to write M-C, the
same method was aimed at M-B — which the dex already had, entered by hand — and asked to get it
right. It did: 208 Pokémon out of 208, 148 items out of 148. Not one missing, not one extra. It
re-checks that every time it runs, and refuses to write anything if it ever stops matching.

Then three other sites agreed on M-C without being asked: Serebii named the same 23 Pokémon;
Pokémon.com's "24 new" is those plus Alolan Persian; Victory Road's "29" is those plus six new Megas.

Looking for M-C's move changes turned up something bigger. Champions has different numbers from
Scarlet and Violet for 63 moves, and the dex had been showing the Scarlet and Violet ones all along —
**Protect with 10 PP when it has 8** (this slide said 5 until 5.51: that is the number Champions defines, but the game converts every move's PP and shows 8 — see slide 11h). The damage calculator was wrong too: in Champions Dragon Claw
counts as a slicing move, so a Sharpness attacker hits for 146, not the 98 the calculator said.

**A method you can't check against a known answer is a guess with extra steps.**

---

## Slide 11g — A page nobody checked, and a site that got fast

The Move Priority page had a layout problem: some text ran into the moves. Fixing it meant making
each move hoverable, which meant looking every move up. One didn't exist: "Zip Zap" is Zippy Zap.

So every value got checked. **11 of the 56 were in the wrong row.** King's Shield and three other
shields were a row too low. Counter was -6 when it is -5, a row the page didn't have. Magic Room
was -7, which was true only back in Generation V.

It was wrong for the reason slide 10 describes: it was typed once and nothing ever compared it with
anything. Now it's generated for every generation, and all 59 current values match a second source.

The same release made the site quick. The Abilities tab made 375 downloads before it could show a
list, and a Pokémon's page made 86. Now the lists ship as three small files beside the page, and a
Pokémon's page makes 12 downloads. Speed didn't count as proof: every move had to come out identical
from the file as from the live data, 937 out of 937, before the file was allowed to exist.

**A table nobody compares with anything is only as right as the day someone typed it.**

---

## Slide 11h — Champions counts PP differently

Champions doesn't change PP move by move. It uses one rule for every move: anything over 20 is cut
to 20, then the number becomes (PP ÷ 5 + 1) × 4. So 5 becomes 8, 10 becomes 12, 15 becomes 16.

The dex had shown the number from before that rule, so Protect said 5 when the game shows 8. Now it
shows 8, and all 23 numbers on Serebii's Champions list come out right. Slide 11f had repeated the
old number, and now says so.

The same check across every generation found 18 moves with the wrong PP or power somewhere. Recover
said 5 PP back to Gen IV; it was 10. Let's Go's Solar Beam, 200, was showing for Sun and Moon, where
it's 120.

And 13 moves now say what they do in Champions: Make It Rain drops Sp. Atk by 2, Iron Head only
flinches 20% of the time, Milk Drink can heal a partner.

**Check a claim against what the player actually sees, not only against what a database stores.**

---

## Slide 11i — ROM hacks, and a safety net

HoopaDex now covers six ROM hacks: Renegade Platinum, Sacred Gold and Storm Silver, Platinum Kaizo,
Emerald Kaizo, FireRed Omega and Run & Bun. Pick one, and the dex shows that hack's types, stats and
abilities, its type chart, and only its Pokémon.

Nobody publishes this data in a tidy database. So each hack's numbers come from its author's own notes
where they exist, and are checked against a second source. Across more than 2,000 Pokémon, every
difference between the two has a known reason, and the authors' own typos are written down.

The worst mistake was caught before it shipped. One spreadsheet download quietly blanked every stat
Platinum Kaizo had changed, which would have shown the original game's numbers for 208 Pokémon.

And if PokéAPI ever goes down, HoopaDex now falls back to our own copy of its data, which is updated
every week and never deletes anything.

---

## Slide 11j — A hack's own moves

A ROM hack changes more than stats. Platinum Kaizo turns Rollout into a Rock-type move that goes
first — Accelerock in all but name. Run & Bun makes many moves never miss. Some hacks invent moves
outright.

Pick a hack now and every move, learnset and evolution is the hack's own. Each changed move says
what it was before, a Pokémon's page says what the hack changed about it, and the Items tab says
where to find things in the hack.

Where only one source exists, HoopaDex says so. One calculator's data turned out to use another
hack's move names, so it is not counted as a check.

---

## Slide 11k — Every trainer, with your notes

Pick a hack and open Trainers. Every trainer is there in the order you meet them, split into tabs that
each end at a Gym Leader. Tick them off as you beat them, and write notes against each one. The notes
stay in your browser, and you can save them to a file.

One button copies a trainer's team in the format damage calculators read, ready to paste.

Two hacks don't publish the order you meet their trainers in. For those, HoopaDex sorts by level and
says so, rather than pretending to know.

---

## Slide 11l — Where to catch everything

In a hack, the Locations tab now lists every area's wild Pokémon: how you meet them, how often, and
at what level. Tick an area once you've used its encounter and write down what you caught.

Each Pokémon's page says where to find it in that hack, not in the original game.

One hack, FireRed Omega, has no published encounter list. HoopaDex leaves it empty and says so,
rather than showing FireRed's list as if it were the hack's.

---

## Slide 11m — How the trainers think

The AI tab explains, from the games' own code, how a trainer picks its move, when it switches out, and
which Pokémon it sends in after one faints. It covers the Generation III and IV games and every hack
built on them.

Some of it is surprising. After a faint, the Generation III AI tends to send in the Pokémon YOUR moves
hit hardest. The Generation IV AI has a counting bug that can make it pick the wrong one.

Where a hack changes the AI, its own notes are shown. Where nobody has written down what a hack does,
the page says so.

---

## Slide 11n — Radical Red

Radical Red is now the seventh hack, on Normal and Hardcore. Its Pokémon, moves, learnsets,
evolutions, trainers and wild encounters are all there, including the abilities and moves the hack
invented, with the game's own descriptions.

Trainers are split by Radical Red's level caps, so each tab is one stretch of the game.

The data comes from one community source, and the pages say so.

---

## Slide 11o — Ready to play Platinum Kaizo

Platinum Kaizo now has a Guide tab: how to set the game up, the level caps, the official Nuzlocke
rules, and links to the community's documents. The caps and rules are read from the authors' own
documents every time the site is built, so they stay current.

A Run tab tracks a Nuzlocke: what you caught on each route, your team, your box, and who died where. It
warns you when a catch is in the same family as one you already have.

Every trainer now shows how its AI is set up, and the AI tab has a short "playing against it" list:
when it will switch, what it sends in, and when it heals.

Building this found 10 trainers the site had been missing and 35 it had filed in the wrong place. They
are fixed.

---

## Slide 12 — What we don't claim

Fifty-three test suites and 2,084 assertions now cover the data, the damage formula, the derived
mechanics, and the files we did not write ourselves.

**That number used to be the wrong thing to be proud of.** This slide previously said every test
had been checked by deliberately breaking the code. In August 2026 someone actually did that,
properly, to all of them — and **five out of ten deliberate bugs walked straight through the whole
suite**. Three were in the damage calculator, which had no test that worked out a damage number.
It only checked that a function with the right name existed.

The pattern was worth more than the bugs. Every table we *generate* from published data was
defended, because we compare the two on every run. Every table we *typed* was defended only by
whichever handful of entries someone remembered to check — for historical stats, 8 out of 58.

All ten now fail the way they should, plus an eleventh. The bugs are kept in the repository and
re-run automatically, because a check done once by hand quietly turns into a story about the past.

**And nothing still tests what the app looks like.** Layout, light mode and phones are unverified —
and that has already cost us: a type chart that passed every colour and contrast measurement was
genuinely unpleasant to read, and only a human looking at it caught that.

That is now the biggest gap, it is written down in the white paper, and it is the next thing to
fix.

---


## Slide 13 — Read more

**The white paper** — the data model, the stat formulas, every source:

**[HOOPADEX-whitepaper.md](HOOPADEX-whitepaper.md)**

**The technical documentation** — how to run it, change it, and add a regulation:

**[HOOPADEX-technical-docs.md](HOOPADEX-technical-docs.md)**

**The changelog** — what changed, when, and why:

**[CHANGELOG.md](../CHANGELOG.md)**
