---
name: accessibility-audit
description: Audit a website for WCAG 2.2 Level A and AA conformance in two phases. First gets the app running (including old apps, with the user's help when needed) and records a baseline of screenshots, tests and automated scans. Phase 1 is a static audit of the code (HTML, templates, JSX/TSX, Vue, Svelte, CSS, scripts) against every A and AA criterion; its fixes are applied after the user approves, then checked against the baseline so nothing in the app or its styling broke. Phase 2 is a browser audit with Playwright and axe-core (keyboard, focus, reflow, zoom, text spacing, contrast). Each phase writes an audit report with a Lighthouse-style 0–100 score and grade, and a fixes report an agent can work through, graded from Severe to Minimal. Puts special weight on page language (lang, RTL, ARIA labels and alt text in the page's language, e.g. Hebrew) and on semantic HTML over ARIA. For Israeli sites, also checks the national changes in IS 5568 and the accessibility statement required by regulation 35ה. Use when asked for an accessibility audit, an a11y review, a WCAG or "A/AA" compliance check, or whether a site is accessible.
license: MIT
---

# Accessibility audit (WCAG 2.2 A and AA)

Audit a site against every WCAG 2.2 Level A and AA success criterion in two phases, fixing in between:

| Step | What happens | Output (in `a11y-audit/`) | Read |
| --- | --- | --- | --- |
| **0. Run the app and take a baseline** | Get the app running (help the user with old apps), list the pages, run its tests and build, take screenshots, run the automated scans | `how-to-run.md`, `baseline/` | [run-the-app.md](references/run-the-app.md), [baseline-and-regression.md](references/baseline-and-regression.md) |
| **1. Static audit** | Read the code and check every A and AA criterion | `1-static-audit.md` (provisional score), `1-static-fixes.md` | this file, [wcag-22-a-aa.md](references/wcag-22-a-aa.md), [reports.md](references/reports.md) |
| **2. Fix** | Apply the phase 1 fixes after the user approves, in small commits | commits | this file |
| **3. Regression check** | Build, tests, lint, screenshots compared with the baseline, a quick keyboard pass | `3-regression-check.md`, `after-fixes/` | [baseline-and-regression.md](references/baseline-and-regression.md) |
| **4. Browser audit** | Playwright + axe-core and the in-browser checks on the fixed app | `4-browser-audit.md` (final score), `4-browser-fixes.md` | [browser-audit.md](references/browser-audit.md), [reports.md](references/reports.md) |
| **5. Second round** (if the user wants) | Fix the phase 4 findings, then repeat steps 3 and 4 | updated reports | this file |

Phase 1 is the cheaper one: it finds most of the common problems from the code alone. Phase 2 needs the app running in a browser and finds what code can't show: real contrast, focus order, focus hidden under sticky headers, reflow, zoom, announcements.

**If the app can't be run** (after the steps in [run-the-app.md](references/run-the-app.md) and asking the user), do step 1 only, hand over both reports, and don't apply fixes: there is no way to check they didn't break anything. Say so plainly. Apply them only if the user asks, and mark them "not verified in a browser".

Two things get extra weight in every step, because they are often missed:

- **Language.** The page's language must be declared, right-to-left languages must have `dir="rtl"`, and every piece of text a screen reader reads (ARIA labels, `alt`, `title`, visually hidden text, live-region messages) must be in the language of the page. A Hebrew page with `aria-label="Close"` fails. See [1c. Language checks](#1c-language-checks).
- **Semantic HTML first.** Following the first rule of ARIA, use the native element when one exists: `<button>`, not `<div role="button" tabindex="0">`. ARIA is the fallback, never the first fix. See [1d. Semantic HTML before ARIA](#1d-semantic-html-before-aria).

## Setup

- Put everything in an `a11y-audit/` folder at the repo root. The reports (`*.md`) are worth keeping; ask the user whether to commit them. Keep screenshots, JSON results and tools out of git by adding these lines to `.git/info/exclude` (local only, nothing to commit):
  ```
  a11y-audit/.tools/
  a11y-audit/**/screens/
  a11y-audit/**/diff/
  a11y-audit/**/*.json
  ```
- The browser scripts are in this skill's [`scripts/`](scripts) folder. They need Node 18+, Playwright with Chromium, and axe-core. Install them in `a11y-audit/.tools` so the project's own dependencies are untouched, and run the scripts from there:
  ```bash
  mkdir -p a11y-audit/.tools && cd a11y-audit/.tools
  echo '{"private": true}' > package.json   # its own package.json, so npm never installs into the project
  npm i playwright axe-core
  npx playwright install chromium     # skip if a Chromium for Playwright is already installed
  S=<path to this skill>/scripts      # the guides use $S for this folder
  node $S/axe-scan.cjs                # prints its usage if everything loads
  ```
  If the project already has Playwright, the scripts can use it; axe-core still has to be installed where you run them.
- Every script takes `--storage-state auth.json` for pages behind a login, and `--ignore-https-errors` for self-signed dev certificates. By default they only load pages and press Tab; they never click or submit, so they are safe to run against a staging server. The one exception is `page-checks.cjs --toggle-states` in step 4, which presses Enter on menu and toggle buttons (never submit buttons, links, or buttons named delete, send or pay).

## Scope

Before step 0, agree with the user on what to audit: the whole site, some pages (URLs or routes), or some folders or components. If they named nothing, ask; audit the whole site only when they say so. Write the scope at the top of every report.

- Audit and score only what is in scope. A shared layout or component used by in-scope pages is in scope.
- Fix only files in scope. Problems found outside it (a shared package, a third-party widget, a page the user excluded) are listed under "Out of scope" in the report, not fixed and not scored.

## 0. Run the app and take a baseline

Follow [references/run-the-app.md](references/run-the-app.md) to get the app running and reachable at a URL, then [references/baseline-and-regression.md](references/baseline-and-regression.md) to:

1. List the pages to audit (`scripts/discover-pages.cjs`, then edit the list by hand).
2. Run the project's own tests, build and lint, and record the results, so later failures can be told apart from failures that were already there.
3. Take screenshots of every page at desktop and mobile sizes (`scripts/capture.cjs`), and in dark mode and the other language/direction if the site has them.
4. Run the automated scans on the unfixed app: `scripts/axe-scan.cjs` and `scripts/page-checks.cjs`. These numbers are the "before" in the final report. Don't analyze them in depth yet; step 1 may use them as evidence and step 4 compares against them.

## 1. Static audit

### 1a. Go over the site's code

Find everything that ends up as markup on a page:

- Plain pages: `**/*.html`, `**/*.htm`.
- Templates and components: `*.jsx`, `*.tsx`, `*.vue`, `*.svelte`, `*.astro`, `*.hbs`, `*.njk`, `*.liquid`, `*.ejs`, `*.erb`, `*.php`, `*.cshtml`, `*.jsp`, `*.twig`, AngularJS/Knockout templates, jQuery code that builds HTML strings, Markdown/MDX rendered to pages.
- Styles: `*.css`, `*.scss`, `*.less`, CSS-in-JS, Tailwind config (colors, focus styles, `outline: none`, font sizes in `px`, fixed heights, `overflow: hidden`, physical `left`/`right` properties on RTL sites).
- Scripts that change the page: client-side routing, modals, menus, tabs, carousels, form validation, toasts, anything that adds `role`, `aria-*` or `tabindex`, or listens for `keydown`, `mouseover`, `click` on non-interactive elements.
- Translations: the i18n library and the locale files (`locales/`, `i18n/`, `*.po`, `*.resx`, `messages_*.properties`), to check that ARIA strings are translated.
- Media: `<img>`, `<svg>`, `<video>`, `<audio>`, `<iframe>`, and caption/transcript files (`*.vtt`, `*.srt`).

Skip `node_modules/`, build output (`dist/`, `build/`, `.next/`, `out/`) and vendored third-party code, unless the built HTML is the only source. Note the framework, the router, and the shared layout(s): a fault in a layout or shared component affects every page, so report it once and say so.

Use the page list from step 0. If there are many pages, audit every shared layout and component, plus one page of each kind (home, list, detail, form, search, login, error).

### 1b. Check every A and AA criterion

Go through [references/wcag-22-a-aa.md](references/wcag-22-a-aa.md) criterion by criterion. For each one, search the code for the patterns listed there, read the matching places, and decide: **Pass**, **Fail**, **Not applicable** (the site has no such content, e.g. no video), **Needs browser check** (step 4 will decide: contrast over images, reflow, focus order, anything that depends on the rendered page), or **Needs manual check** (only a person can decide, e.g. whether alt text is meaningful or captions are accurate).

Rules for deciding:

- Report a failure only with evidence: a file and line. Quote the offending code. The baseline axe and page-check results can back it up.
- Follow the data: a component may get its label from a prop at the call site, or from a translation key.
- Mark each finding's **confidence**: *certain* (the code plainly fails) or *likely* (it probably fails, but the rendered page could prove otherwise). Only *certain* findings are fixed in step 2; *likely* ones wait for step 4 to confirm.
- Group repeated failures by root cause: one finding for "`<IconButton>` has no accessible name" with the list of places, not fifty findings.
- Don't count what is only a best practice as a WCAG failure. Report it with severity **Minimal** and mark it "best practice".
- 4.1.1 Parsing was removed in WCAG 2.2; don't fail anything under it.
- **Not checked is never Pass.** If a file type couldn't be read (markup built at runtime, a template language you can't follow), a page didn't load, or a script failed or skipped something, the affected criteria are "Needs browser check" or "Needs manual check", and the report lists what wasn't checked and why. Never count something as passing because no tool complained about it.
- **Don't invent content.** Some fixes need words only the site owner knows: the alt text of an informative image, the text of a vague link, a page `<title>`, an `<h1>`, a button whose purpose isn't clear from the code, captions and transcripts. Write the fix with a placeholder and the tag **Needs content**, and ask the user. Propose text only when the purpose is plain from the code and the page (an icon button that calls `closeDialog()` is "סגור"/"Close"), and mark it "check wording".

### 1c. Language checks

Do this pass on every page and shared component. Find the page language first: `<html lang>`, the i18n setup (`i18next`, `react-intl`, `next-intl`, `vue-i18n`, `locales/` folders), and the actual text on the page.

1. **Page language declared (3.1.1).** `<html lang="…">` exists, is a valid code (`he`, `en`, `ar`, `en-GB`, not `iw` in new code, not `"hebrew"`), and matches the content. In multi-language sites, `lang` changes with the locale (check the layout reads it from the router/i18n, not a hard-coded `"en"`). SPAs that switch language at runtime update `document.documentElement.lang`.
2. **Direction.** Right-to-left languages (Hebrew `he`, Arabic `ar`, Persian `fa`, Urdu `ur`, Yiddish `yi`) have `dir="rtl"` on `<html>` (or the right container). Look for layouts that break in RTL: `margin-left`/`padding-left`/`left:` instead of logical properties (`margin-inline-start`, `inset-inline-start`), icons that point the wrong way (back/forward arrows), `text-align: left`. A broken RTL reading order is a 1.3.2 failure; RTL styling slips that don't change meaning are Minimal.
3. **Accessible text in the page's language.** Every string a screen reader announces must be in the page's language, or be marked with its own `lang`. Check: `aria-label`, `aria-labelledby` targets, `aria-description`/`aria-describedby` targets, `alt`, `title`, `placeholder`, visually hidden text (`.sr-only`, `.visually-hidden`), `aria-live`/`role="status"`/`role="alert"` messages, `<title>` and `document.title`, form error messages, `aria-roledescription`, SVG `<title>`/`<desc>`. Typical failures:
   - A Hebrew page with `aria-label="Close"`, `aria-label="Menu"`, `alt="logo"`, or "Loading…" in a live region. The screen reader reads English words with a Hebrew voice, or the user doesn't understand them. Report under 4.1.2 / 1.1.1 / 2.4.6 (and 3.1.2 if the text is legitimately in another language but has no `lang`).
   - Hard-coded English ARIA strings in components whose visible text is translated (`t('save')` in the button, `aria-label="Save"` next to it). The fix is to translate the ARIA string with the same i18n function.
   - `aria-label` that repeats the visible text in another language: also a 2.5.3 Label in Name failure, because the name no longer contains the visible label.
4. **Language of parts (3.1.2).** Passages, quotes, buttons or menu items in a different language from the page have `lang` on their element: an English quote in a Hebrew article (`<blockquote lang="en">`), the language switcher's options (`<a lang="en" hreflang="en">English</a>` on a Hebrew page). Proper names, brand names and technical terms are exempt.
5. **Mixed-direction text.** Inline text in the other direction (English product names or numbers inside Hebrew text) is wrapped in `<bdi>` or has `dir` set where the order would otherwise read wrong.

Language findings are never lower than **Moderate** when a screen reader would read a control's name in the wrong language. Missing or wrong `<html lang>` is **Serious**.

### 1d. Semantic HTML before ARIA

Follow the [first rule of ARIA use](https://www.w3.org/TR/using-aria/#rule1): if a native HTML element has the role and behavior you need, use it instead of adding ARIA to a generic element. Native elements bring keyboard support, focus, states and names for free; ARIA only changes what is announced.

Flag every case where ARIA or a script recreates a native element, and in the fix always propose the native element:

| Found in code | Propose instead |
| --- | --- |
| `<div role="button" tabindex="0" onClick>` / `<span onClick>` | `<button type="button">` |
| `<a onClick>` with no `href`, or `href="#"` / `href="javascript:…"` to run an action | `<button type="button">`; keep `<a href>` only for navigation |
| `<div role="link">` | `<a href="…">` |
| `<div role="checkbox" aria-checked>` | `<input type="checkbox">` with `<label>` |
| `<div role="radiogroup">` of `role="radio"` | `<fieldset><legend>` with `<input type="radio">` |
| `<div role="switch">` | `<input type="checkbox" role="switch">` (native input, ARIA role only for the announcement) or `<button aria-pressed>` |
| Custom select built from `<div>`s | `<select>`, unless it really needs a combobox; then follow the APG combobox pattern |
| `<div role="dialog">` with hand-written focus trap | `<dialog>` opened with `showModal()` |
| `<div role="heading" aria-level="2">`, styled `<div class="title">` | `<h2>` |
| `<div role="list">`/`role="listitem"` | `<ul>`/`<li>` |
| `<div role="navigation">`, `role="main"`, `role="banner"`, `role="contentinfo"` | `<nav>`, `<main>`, `<header>`, `<footer>` |
| `<div role="table">` grid for tabular data | `<table>` with `<th scope>` and `<caption>` |
| `<span aria-label="…">` used as a field label | `<label for="…">` |
| `<div role="img" aria-label>` wrapping a picture | `<img alt="…">` |
| Disclosure built with `aria-expanded` on a `<div>` | `<details>`/`<summary>`, or a `<button aria-expanded>` |
| `<div role="progressbar">` | `<progress>` |
| `<div role="separator">` | `<hr>` |
| Redundant ARIA: `<button role="button">`, `<nav role="navigation">`, `<main role="main">` | remove the role |

Severity of these findings depends on what is broken. A `<div role="button">` that has no keyboard support is a 2.1.1 failure (Severe or Serious). One that already works by keyboard still gets a **Minimal** "best practice" finding with the native replacement, because it is fragile.

When the fix needs ARIA (no native element exists: tabs, tree, menu bar, combobox), follow the [ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/patterns/) pattern for keyboard behavior and states.

### 1e. Grade each finding

Grade every finding on this scale, from Severe to Minimal. Use the effect on users, not the criterion's level: an A criterion can produce a Minor finding and an AA one a Severe finding.

| Severity | Meaning | Examples |
| --- | --- | --- |
| **Severe** | Blocks a core task completely for a group of users. No workaround. | A form or checkout can't be submitted by keyboard; a focus trap; the main menu button has no accessible name; a login with paste blocked; key video with no captions; flashing content. |
| **Serious** | Blocks a secondary task, or makes a core task very hard. | Missing or wrong `<html lang>`; form fields with no labels; no visible focus on the site; body text contrast well under 4.5:1; modal that doesn't move focus; ARIA labels in the wrong language on main controls. |
| **Moderate** | Makes a task harder or confusing, with a workaround. | Illogical focus order; no skip link; vague link text ("read more"); status messages not announced; error messages not tied to their fields; small text contrast just under the minimum; hard-coded English `aria-label` on secondary controls of a translated page. |
| **Minor** | An annoyance, or affects little content. | Decorative image announced; a heading level skipped; one tooltip not dismissible with Esc; one target slightly under 24×24px. |
| **Minimal** | Best practice, robustness, or polish. Not a WCAG failure on its own. | `<div role="button">` that does work by keyboard (use `<button>`); redundant ARIA roles; RTL styling with physical instead of logical CSS properties; AAA improvements. |

### 1f. Israeli sites: IS 5568 and the accessibility statement

If the site is in Hebrew, has a Hebrew version, or serves people in Israel, also follow [references/israel-is-5568.md](references/israel-is-5568.md). Israel's standard, IS 5568, is WCAG 2.0 AA with a few national changes: it adds **2.4.10 Section Headings** at AA, drops 1.2.4 and 1.2.5 to AAA, and doesn't require 3.1.2 on Hebrew pages. Regulation 35ה also requires an **accessibility statement** (הצהרת נגישות) in a prominent place, with the adjustments made, the accessibility coordinator's details and a way to report problems. Report these in a separate "Israel" section of the audit report; they don't change the WCAG score.

### 1g. Write the phase 1 reports

Write `a11y-audit/1-static-audit.md` and `a11y-audit/1-static-fixes.md` using the templates and the scoring in [references/reports.md](references/reports.md). The phase 1 score is **provisional**: it is based on code alone, and the criteria marked "Needs browser check" are not scored yet. Give the user a short summary in chat: score, grade, the most serious problems, and the number of fixes by severity.

## 2. Fix

1. **Ask first.** Show the fixes report summary and ask which fixes to apply: all *certain* fixes (the default suggestion), only Severe and Serious, or a chosen list. Don't apply *likely* fixes yet.
2. Work on a branch. Apply fixes in the order of `1-static-fixes.md`, Severe first, in the source (components, layouts, templates, locale files), never in built output.
3. **Commit in small groups**: one commit per severity level, or per shared component, with the fix IDs in the message (`a11y: FIX-001..FIX-004 replace clickable divs with buttons`). A fix that breaks something can then be reverted alone.
4. Keep the look the same. Native elements bring browser default styles: when swapping `<div>` for `<button>`, reset them (`button.x { all: unset; box-sizing: border-box; cursor: pointer; }` or the project's own reset class) and then add a visible `:focus-visible` style back. Headings bring margins; `<fieldset>` brings a border and padding; `<ul>` brings bullets and padding.
5. Add every new string (ARIA labels, alt text, visually hidden text, live messages, error text) to **every** locale file, in that language, through the project's i18n. Mark translations you aren't sure of "check translation" in the fixes report.
6. Don't change behavior beyond the fix, and don't upgrade dependencies to make a fix easier.
7. **Fixes tagged Needs content** wait for the user's text. Don't fill them with made-up wording to get the finding closed.
8. **Contrast fixes go in the design system.** Change the color token, CSS variable or theme value that drives the color, not a one-off hex on one element, so the fix holds everywhere. Contrast changes the look, so show the user the old and new colors (and the ratios) before applying, and leave the choice of shade to them if the brand colors are strict.
9. Mark each applied fix in `1-static-fixes.md` (✅ and the commit).

## 3. Regression check

Follow the "Regression check" part of [references/baseline-and-regression.md](references/baseline-and-regression.md): rebuild and restart the app, run the same tests, build and lint as the baseline, take the same screenshots and compare them with `scripts/compare.cjs`, and do a quick keyboard pass on the pages you changed. Every visual change must be explained by a fix (for example "button now has the reset style") or fixed. Write `a11y-audit/3-regression-check.md`. Don't start step 4 while something the fixes broke is still broken.

## 4. Browser audit

Follow [references/browser-audit.md](references/browser-audit.md): run `scripts/axe-scan.cjs` and `scripts/page-checks.cjs` on the fixed app, check by hand what the scripts can only point at, confirm or drop the *likely* findings from phase 1, and decide every "Needs browser check" criterion. Then write `a11y-audit/4-browser-audit.md` (the final report, with the full score, the grade, the conformance level, and before/after numbers against the baseline) and `a11y-audit/4-browser-fixes.md` for what is left, using [references/reports.md](references/reports.md).

## 5. Second round

If the user wants the remaining issues fixed, apply `4-browser-fixes.md` as in step 2, then repeat step 3 (against the same baseline screenshots, explaining each change) and step 4. Update the score history in `4-browser-audit.md`, with the number of open findings by severity after each round, so progress is visible.

Stop at the first of these:

- No A or AA criterion fails.
- **Three rounds** of fixing (phase 1 fixes count as round 1), unless the user asks for more.
- **No progress**: a round closes no finding, or the same findings come back. They probably need a design decision, real content or a change outside the scope; list them for the user rather than trying again.
- The user says so.

Whatever is left goes in `4-browser-fixes.md` with the reason it is still open.
