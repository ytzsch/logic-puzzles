# Logic puzzles

Logic puzzles with hints that explain the reasoning, so you learn the rules instead of just getting the answer. Nonograms, Tents and Star battle.

Site: https://ytzsch.github.io/logic-puzzles/

- **Library**: a tab per puzzle type. 200 each of nonograms, tents and star battles in five star levels (`pack/`), three picture nonograms, and new puzzles made on the phone at a chosen size and level. Progress is kept on the device.
- **Hints** come in three taps: where to look and which rule; the reasoning, with the squares marked; then fill it in. Mistakes are pointed out first. **Watch it solve** steps through the rest.
- **Share**: a QR code and link for the app (home page) or for one puzzle (in the player). A puzzle made on a phone travels in the link itself (`#c/<w>x<h>.<stars>.<hex>` for nonograms, `#t/<w>x<h>.<stars>.<squares>` for tents, `#s/<n>x<n>.<stars>.<regions>` for star battles) and is saved on the other phone when opened.
- **App**: installable (add to home screen) and works offline (`sw.js`, `manifest.webmanifest`).

## The rules

Every hint uses the easiest rule that finds something.

- Nonograms: 1 Counting, 2 Overlap, 3 Finished block, 4 Reach, 5 Every arrangement. Stars come from how many steps need rules 3 to 5.
- Tents: 1 No tree nearby, 2 Around a tent, 3 Counting, 4 Pairing, 5 Fit the count, 6 What if… (suppose a square, follow the easier rules, find what breaks). Stars come from how many steps need rules 4 to 6.
- Star battle: 1 Around a star, 2 Counting, 3 Squeeze (every way to fit a unit's stars touches a square, or never uses it), 4 Confined regions (regions whose stars must fall in certain rows or columns, and the other way round), 5 What if…. Stars come from how many steps need rules 3 to 5. 1 star each up to 9 × 9, 2 each on 10 × 10.

## Files

- `index.html`, `app.css`, `app.js`: the app (library, player, rules page)
- `engine.js`: nonograms: line solver, the rules and their hint text, rating, generator
- `tents.js`: tents: the rules and their hint text, contradiction checks (including tree-tent matching), rating, generator
- `stars.js`: star battle: the rules and their hint text, a solution counter, a generator that nudges region borders until there is exactly one answer, rating
- `worker.js` runs the generators in the background
- `qrcode.js`: QR code generator (Kazuhiko Arase, MIT licence)
- `tools/make-pack.js`, `tools/make-tents.js` and `tools/make-stars.js`: make the puzzle packs, one level at a time: `node tools/make-pack.js <level> <count>`
- `.github/workflows/pages.yml`: deploys to GitHub Pages on every push to main
