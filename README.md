# Logic puzzles

Logic puzzles with hints that explain the reasoning, so you learn the rules instead of just getting the answer. Nonograms and Tents so far; Star battle and others to follow.

Site: https://ytzsch.github.io/logic-puzzles/

- **Library**: a tab per puzzle type. 200 nonograms and 200 tents puzzles in five star levels (`pack/`), three picture nonograms, and new puzzles made on the phone at a chosen size and level. Progress is kept on the device.
- **Hints** come in three taps: where to look and which rule; the reasoning, with the squares marked; then fill it in. Mistakes are pointed out first. **Watch it solve** steps through the rest.
- **Share**: a QR code and link for the app (home page) or for one puzzle (in the player). A puzzle made on a phone travels in the link itself (`#c/<w>x<h>.<stars>.<hex>` for nonograms, `#t/<w>x<h>.<stars>.<squares>` for tents) and is saved on the other phone when opened.
- **App**: installable (add to home screen) and works offline (`sw.js`, `manifest.webmanifest`).

## The rules

Every hint uses the easiest rule that finds something.

- Nonograms: 1 Counting, 2 Overlap, 3 Finished block, 4 Reach, 5 Every arrangement. Stars come from how many steps need rules 3 to 5.
- Tents: 1 No tree nearby, 2 Around a tent, 3 Counting, 4 Pairing, 5 Fit the count, 6 What if… (suppose a square, follow the easier rules, find what breaks). Stars come from how many steps need rules 4 to 6.

## Files

- `index.html`, `app.css`, `app.js`: the app (library, player, rules page)
- `engine.js`: nonograms: line solver, the rules and their hint text, rating, generator
- `tents.js`: tents: the rules and their hint text, contradiction checks (including tree-tent matching), rating, generator
- `worker.js` runs the generators in the background
- `qrcode.js`: QR code generator (Kazuhiko Arase, MIT licence)
- `tools/make-pack.js` and `tools/make-tents.js`: make the puzzle packs, one level at a time: `node tools/make-pack.js <level> <count>`
- `.github/workflows/pages.yml`: deploys to GitHub Pages on every push to main
