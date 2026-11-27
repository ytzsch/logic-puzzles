# Logic puzzles

Logic puzzles with hints that explain the reasoning, so you learn the rules instead of just getting the answer. Nonograms first; Tents, Star battle and others to follow.

Site: https://ytzsch.github.io/logic-puzzles/

- **Library**: 200 nonograms in five star levels (`pack/`), three picture puzzles, and new puzzles made on the phone at a chosen size and level. Progress is kept on the device.
- **Hints** come in three taps: where to look and which rule; the reasoning, with the squares marked; then fill it in. Mistakes are pointed out first. **Watch it solve** steps through the rest.
- **Share**: a QR code and link for the app (home page) or for one puzzle (in the player). A puzzle made on a phone travels in the link itself (`#c/<w>x<h>.<stars>.<hex>`) and is saved on the other phone when opened.
- **App**: installable (add to home screen) and works offline (`sw.js`, `manifest.webmanifest`).

## The five rules

Every hint uses the easiest rule that finds something: 1 Counting, 2 Overlap, 3 Finished block, 4 Reach, 5 Every arrangement. A puzzle's stars come from how many steps need rules 3 to 5.

## Files

- `index.html`, `app.css`, `app.js`: the app (library, player, rules page)
- `engine.js`: line solver, the five rules and their hint text, rating, generator; `worker.js` runs the generator in the background
- `qrcode.js`: QR code generator (Kazuhiko Arase, MIT licence)
- `tools/make-pack.js`: makes the puzzle pack, one level at a time: `node tools/make-pack.js <level> <count>`
- `.github/workflows/pages.yml`: deploys to GitHub Pages on every push to main
