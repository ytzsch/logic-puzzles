# Logic puzzles

Logic puzzles with hints that explain the reasoning, so you learn the rules instead of just getting the answer. Nonograms, Tents, Star battle, Binary, Light up, Skyscrapers, Islands, Bridges, Galaxies, Loop, Inequality, Cage maths, Colour link, Rectangles, Cross sums, Lights out, Code breaker and Kriss Kross.

Site: https://ytzsch.github.io/logic-puzzles/

- **Library**: a tab per puzzle type. 200 of each type in five star levels (`pack/`), three picture nonograms, and new puzzles made on the phone at a chosen size and level. Progress is kept on the device.
- **Hints** come in three taps: where to look and which rule; the reasoning, with the squares marked; then fill it in. Mistakes are pointed out first. **Watch it solve** steps through the rest.
- **Share**: a QR code and link for the app (home page) or for one puzzle (in the player). A puzzle made on a phone travels in the link itself (`#c/<w>x<h>.<stars>.<hex>` for nonograms, `#t/<w>x<h>.<stars>.<squares>` for tents, `#s/…` star battles, `#b/…` binary, `#l/…` light up, `#k/…` skyscrapers, `#i/…` islands, `#h/…` bridges, `#y/…` galaxies, `#o/…` loop, `#q/…` inequality, `#m/…` cage maths, `#f/…` colour link, `#r/…` rectangles, `#x/…` cross sums, `#u/…` lights out, `#v/…` code breaker, `#w/…` kriss kross) and is saved on the other phone when opened.
- **App**: installable (add to home screen) and works offline (`sw.js`, `manifest.webmanifest`).

## The rules

Every hint uses the easiest rule that finds something.

- Nonograms: 1 Counting, 2 Overlap, 3 Finished block, 4 Reach, 5 Every arrangement. Stars come from how many steps need rules 3 to 5.
- Tents: 1 No tree nearby, 2 Around a tent, 3 Counting, 4 Pairing, 5 Fit the count, 6 What if… (suppose a square, follow the easier rules, find what breaks). Stars come from how many steps need rules 4 to 6.
- Star battle: 1 Around a star, 2 Counting, 3 Squeeze (every way to fit a unit's stars touches a square, or never uses it), 4 Confined regions (regions whose stars must fall in certain rows or columns, and the other way round), 5 What if…. Stars come from how many steps need rules 3 to 5. 1 star each up to 9 × 9, 2 each on 10 × 10.
- Binary: 1 Pairs, 2 Gaps, 3 Counting, 4 Every option (every way to finish a line), 5 No twins, 6 What if…. Tap cycles 1, 0, blank.
- Skyscrapers: 1 Clue limits, 2 Singles, 3 Pairs, 4 Line arrangements, 5 What if…. Tap a square then a height on the pad; Rule out strikes heights off; possible heights shown small (can be turned off). Hints can rule heights out as well as place them.
- Islands: 1 Ones and gaps, 2 Finished island, 3 No 2×2 sea, 4 Out of reach, 5 Only way out, 6 What if…. Shade sea; dots for island.
- Bridges: 1 Finished and crossing, 2 Just enough room, 3 At least one, 4 Don't cut off, 5 What if…. Drawn board: tap the water between islands to cycle 0/1/2 bridges; long-press marks no bridge.
- Galaxies: 1 Dot and mirror, 2 Off the edge, 3 Mirror taken, 4 Cut off, 5 What if…. Tap a dot to pick its galaxy, then squares; the mirror square is added too.
- Loop: 1 Numbers, 2 Dots, 3 Number options, 4 No small loops, 5 What if…. Tap between dots to draw; long-press for ×.
- Inequality: 1 Singles, 2 Signs, 3 Pairs, 4 Line options, 5 What if…. Number pad as Skyscrapers.
- Cage maths: 1 Singles, 2 Cage options, 3 Pairs, 4 What if…. Levels are set by how the cages are built (biggest cage, single-square cages, share of + cages), and a puzzle is kept only if the rules solve it.
- Colour link: 1 Full squares, 2 Don't mix colours, 3 No loops, 4 What if…. Drag to draw paths. The generator joins paths that never run alongside themselves, which makes one answer far more likely.
- Rectangles: 1 Only one shape, 2 In every shape, 3 Only one number reaches, 4 Leaves no room, 5 What if…. Drag corner to corner to draw. The generator moves numbers around inside their rectangles while the puzzle gets harder.
- Cross sums: 1 Last square, 2 Singles, 3 Sum options, 4 Fit the run, 5 What if…. Where the rules get stuck the generator gives a square's number away, then takes back every given the rules can do without.
- Lights out: 1 Chase the lights down, 2 Fix the top row. Stars go by size.
- Code breaker: 1 One colour each, 2 Scored nothing, 3 None in place, 4 One clue, 5 Two clues together, 6 All the clues. Codes use different colours; clues are guesses kept only while each one is needed.
- Kriss Kross: 1 Only one that long, 2 Only word that fits, 3 Only place it fits, 4 What if…. Words come from `words.js`.
- Light up: 1 Numbers, 2 Only one way to light it, 3 Number options (incl. squares every option lights), 4 Leaves a square dark, 5 What if….

## Files

- `index.html`, `app.css`, `app.js`: the app (library, player, rules page)
- `engine.js`: nonograms: line solver, the rules and their hint text, rating, generator
- `tents.js`: tents: the rules and their hint text, contradiction checks (including tree-tent matching), rating, generator
- `stars.js`: star battle: the rules and their hint text, a solution counter, a generator that nudges region borders until there is exactly one answer, rating
- `sky.js`: skyscrapers (cell codes: height, 0 empty, or negative = bitmask of ruled-out heights; the generator adds starting buildings where the rules get stuck, then removes clues and buildings while they can still solve it)
- `islands.js`: islands (the generator grows islands to break up every 2×2 of sea while keeping the sea joined, then keeps the puzzle only if the rules solve it)
- `bridges.js`: bridges (state per possible bridge: 0, 1, 2 or 3 = no bridge; the generator grows islands outwards, adds extra bridges to make loops, and keeps the puzzle if the rules solve it)
- `galaxies.js`: galaxies (dots stored in half-square units; the answer is worked out by the solver when a puzzle opens)
- `loop.js`: loop (edges indexed horizontal then vertical; the generator grows a region with no holes, uses its outline as the loop, then removes numbers while the rules can still solve it)
- `latin.js`: shared number-grid logic (possible numbers, singles, pairs, What if…), used by `ineq.js` and `cage.js`
- `flow.js`: colour link
- `rect.js`, `cross.js`, `lightsout.js`, `codebreak.js`, `wordfit.js`: Rectangles, Cross sums, Lights out, Code breaker and Kriss Kross
- `words.js`: about 3,000 common English words (3 to 8 letters) from SCOWL size 10, English and British. Copyright 2000-2016 by Kevin Atkinson; permission to use, copy, modify, distribute and sell is granted without fee provided the copyright notice and permission notice appear in supporting documentation. A few words were left out on purpose.
- `binary.js`, `lightup.js`: the same for Binary and Light up (generators carve givens or numbers away while the rules can still solve the puzzle)
- `worker.js` runs the generators in the background
- `qrcode.js`: QR code generator (Kazuhiko Arase, MIT licence)
- `tools/make-pack.js`, `tools/make-tents.js`, `tools/make-stars.js`, `tools/make-binary.js`, `tools/make-lightup.js`, `tools/make-sky.js`, `tools/make-islands.js`, `tools/make-bridges.js`, `tools/make-galaxies.js`, `tools/make-loop.js`, `tools/make-ineq.js`, `tools/make-cage.js` `tools/make-flow.js` and `tools/make-generic.js` (any engine with a `generate()`: `node tools/make-generic.js rect.js rect <level> 5,7,9`): make the puzzle packs, one level at a time: `node tools/make-pack.js <level> <count>`
- `.github/workflows/pages.yml`: deploys to GitHub Pages on every push to main
