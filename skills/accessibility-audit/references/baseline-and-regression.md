# Baseline and regression check

The baseline is a record of the app **before any fix**: its pages, its tests, how it looks, and what the automated scans find. The regression check after the fixes repeats exactly the same steps and compares. Run everything from `a11y-audit/.tools` (see Setup in SKILL.md); `S` below is this skill's `scripts/` folder.

## Baseline (step 0)

### 1. List the pages

```bash
node $S/discover-pages.cjs http://localhost:3000/ --max 40 --out ../pages.txt
```

It follows same-origin links from the start page. Then edit `a11y-audit/pages.txt` by hand:

- Keep one page per template (one product page, not 300), plus every page with a form, a modal, a menu, tabs, a carousel, media, a table, or an error state.
- Add pages no link reaches: login, sign-up, password reset, checkout steps, 404 and 500 pages, search results (`/search?q=test`).
- Add the other language(s): if the site has `/he/` and `/en/`, include both versions of each key page. RTL and LTR pages fail in different ways.
- For single-page apps, routes are URLs too (`/#/settings` or `/settings`).

Use the same `pages.txt` for every later step.

### 2. Record tests, build and lint

Run whatever the project has (`npm test`, `npm run build`, `npm run lint`, `npm run typecheck`, `npx playwright test`, `phpunit`, `pytest`, `rspec` …) and save a short result in `a11y-audit/baseline/tests.md`: command, pass/fail counts, and the names of tests that already fail. Pre-existing failures are not the fixes' fault; new ones are.

### 3. Take screenshots

```bash
node $S/capture.cjs --out ../baseline/screens --urls-file ../pages.txt
# if the site has a dark theme:
node $S/capture.cjs --out ../baseline/screens --color-scheme dark --urls-file ../pages.txt
```

Each page is captured full-page at desktop (1280×800) and mobile (390×844) with animations off. Look at a few screenshots to check they show real content. If a page differs between runs (dates, random banners, ads, live data), note it: those differences will show up in the comparison and are not regressions. Capture the baseline twice and compare the two runs (`compare.cjs`) to learn which pages are noisy.

### 4. Run the automated scans

```bash
node $S/axe-scan.cjs    --out ../baseline/axe.json    --urls-file ../pages.txt
node $S/page-checks.cjs --out ../baseline/checks.json --urls-file ../pages.txt
```

Save the totals (failing elements by rule and impact, and the page-checks summary lines) in `a11y-audit/baseline/summary.md`. These are the "before" numbers for the final report.

## Regression check (step 3)

After the fixes are applied and committed:

1. **Restart the app** from the fixed code, the same way as before (`how-to-run.md`), with the same data and login.
2. **Tests, build, lint**: run the same commands. Any new failure is a regression: fix it (or revert that fix commit) before going on. Tests that look for old markup (`getByText` on a `div`, snapshot tests) may need updating because the markup changed on purpose: update them only when the new markup is the intended fix, and say so.
3. **Screenshots**: capture again into `after-fixes/screens` and compare:
   ```bash
   node $S/capture.cjs --out ../after-fixes/screens --urls-file ../pages.txt
   node $S/compare.cjs ../baseline/screens ../after-fixes/screens --out ../after-fixes/diff
   ```
   `compare.cjs` prints `SAME` or `CHANGED` with the percentage of changed pixels and any change in page height, and writes a diff image (changed pixels in red) for each changed screenshot. Exit code 1 means something changed.
4. **Look at every CHANGED screenshot** (open the diff and the after image) and sort each change:
   - **Expected**: the visible result of a fix. For example a focus ring, link underlines added for 1.4.1, a contrast change for 1.4.3, a layout that now reflows, Hebrew pages flipping to right-to-left after `dir="rtl"`, a label now shown above a field. Write which fix caused it.
   - **Regression**: anything else. Common ones: browser default styles on a new `<button>` (gray background, border, different font), new margins on a new `<h2>`, a border and padding on a new `<fieldset>`, bullets on a new `<ul>`, an icon that moved, a layout that broke in RTL. Fix the CSS (reset the native styles, match the old look) and capture again until the only changes left are expected ones.
   - **Noise**: changes you already saw between two baseline runs (live data, dates).
5. **Quick keyboard pass** on the pages you changed: Tab through them (`page-checks.cjs` on those pages prints the tab order) and check every changed control still works with Enter/Space, menus and modals still open and close, and nothing that worked before is now unreachable.
6. **Write `a11y-audit/3-regression-check.md`**: commands and results, the list of CHANGED screenshots with "expected (FIX-00x)", "fixed regression (what and how)" or "noise", and anything still open. Don't start the browser audit while a regression is still open.
