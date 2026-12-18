---
name: accessibility-audit
description: Audit a website's code for WCAG 2.2 Level A and AA conformance. Goes over the site's source (HTML, templates, JSX/TSX, Vue, Svelte, CSS and the scripts that change the page), checks every A and AA success criterion, runs automated checks with axe-core in a headless browser where the site can be built or served, and writes two reports: an audit report with a 0–100 score and a letter grade (like Lighthouse), and a fixes report an agent can work through, both ordered from Severe to Minimal. Puts special weight on page language (lang, RTL, and ARIA labels and alt text in the page's own language, e.g. Hebrew) and on semantic HTML over ARIA. Use when asked for an accessibility audit, an a11y review, a WCAG or "A/AA" compliance check, or whether a site is accessible.
license: MIT
---

# Accessibility audit (WCAG 2.2 A and AA)

Check a site against every WCAG 2.2 Level A and AA success criterion and produce two reports:

1. **`accessibility-audit.md`**, the audit report: a score from 0 to 100, a letter grade, the WCAG level the site reaches, and every finding graded from Severe to Minimal.
2. **`accessibility-fixes.md`**, the fixes report: the same findings turned into fix tasks, ordered from Severe to Minimal, each with enough detail (files, current code, target code, how to verify) for an agent to do it without re-auditing.

The audit reads the code first and confirms in a browser where it can. It does not change the code unless the user asks for fixes.

Two things get extra weight throughout, because they are often missed:

- **Language.** The page's language must be declared, and every piece of text a screen reader reads (ARIA labels, `alt`, `title`, visually hidden text, live-region messages) must be in the language of the page. A Hebrew page with `aria-label="Close"` fails. See [Language checks](#language-checks).
- **Semantic HTML first.** Following the first rule of ARIA, use the native element when one exists: `<button>`, not `<div role="button" tabindex="0">`. ARIA is the fallback, never the first fix. See [Semantic HTML before ARIA](#semantic-html-before-aria).

The full list of criteria, with what to look for in code for each, is in [references/wcag-22-a-aa.md](references/wcag-22-a-aa.md). Read it before step 3.

## 1. Go over the site's code

Find everything that ends up as markup on a page:

- Plain pages: `**/*.html`, `**/*.htm`.
- Templates and components: `*.jsx`, `*.tsx`, `*.vue`, `*.svelte`, `*.astro`, `*.hbs`, `*.njk`, `*.liquid`, `*.ejs`, `*.erb`, `*.php`, `*.cshtml`, `*.twig`, Markdown/MDX that is rendered to pages.
- Styles: `*.css`, `*.scss`, `*.less`, CSS-in-JS, Tailwind config (colors, focus styles, `outline: none`, font sizes in `px`, fixed heights, `overflow: hidden`).
- Scripts that change the page: client-side routing, modals, menus, tabs, carousels, form validation, toasts, anything that adds `role`, `aria-*` or `tabindex`, or listens for `keydown`, `mouseover`, `click` on non-interactive elements.
- Media: `<img>`, `<svg>`, `<video>`, `<audio>`, `<iframe>`, and caption/transcript files (`*.vtt`, `*.srt`).

Skip `node_modules/`, build output (`dist/`, `build/`, `.next/`, `out/`) and vendored third-party code, unless the built HTML is the only source. Note the framework, the router, and the shared layout(s): a fault in a layout or shared component affects every page, so report it once and say so.

List the pages (routes) of the site. If there are many, audit every shared layout and component, plus one page of each kind (home, list, detail, form, search, login, error).

## 2. Run automated checks, if the site can be served

Automated tools find only about a third of WCAG failures, but they find them fast. Try, in this order, and keep going if one is not possible:

1. Build or start the site (look in `package.json` scripts, `README`, `Makefile`). For plain HTML, serve the folder with `npx http-server -p 8080` or `python3 -m http.server 8080`.
2. Run [axe-core](https://github.com/dequelabs/axe-core) in a headless browser on each page from step 1, tagged for A and AA:

   ```js
   // a11y-scan.mjs — run with: node a11y-scan.mjs http://localhost:8080/ http://localhost:8080/about
   import { chromium } from 'playwright';
   import { readFileSync } from 'node:fs';
   import { createRequire } from 'node:module';
   const require = createRequire(import.meta.url);
   const axeSource = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

   const browser = await chromium.launch();
   const page = await browser.newPage();
   for (const url of process.argv.slice(2)) {
     await page.goto(url, { waitUntil: 'networkidle' });
     await page.addScriptTag({ content: axeSource });
     const { violations } = await page.evaluate(() =>
       axe.run({ runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } }));
     for (const v of violations)
       for (const n of v.nodes)
         console.log([url, v.impact, v.id, v.tags.filter(t => /^wcag\d/.test(t)).join(' '), n.target.join(' '), v.help].join('\t'));
   }
   await browser.close();
   ```

   Install with `npm i --no-save axe-core playwright` in a scratch folder if the project doesn't have them. If the project already uses `@axe-core/playwright`, `pa11y`, `jest-axe` or Lighthouse, use that instead.
3. In the same browser, also check what axe can't fully see:
   - Reflow: set the viewport to 320×256 CSS px and look for horizontal scrolling (`document.documentElement.scrollWidth > innerWidth`) and cut-off content (1.4.10).
   - Text spacing: inject `* { line-height:1.5 !important; letter-spacing:.12em !important; word-spacing:.16em !important } p { margin-bottom:2em !important }` and look for clipped or overlapping text (1.4.12).
   - Keyboard: press Tab through the page, record `document.activeElement` each time, and check the order is logical, every control is reached, focus is visible, nothing traps focus, and focus is never hidden under a sticky header or cookie banner (2.1.1, 2.1.2, 2.4.3, 2.4.7, 2.4.11).
   - Zoom: set the page to 200% text size and look for lost content (1.4.4).

If the site can't be built or served, say so in the report and do the audit from the code alone.

## 3. Check every A and AA criterion in the code

Go through [references/wcag-22-a-aa.md](references/wcag-22-a-aa.md) criterion by criterion. For each one, search the code for the patterns listed there, read the matching places, and decide: **Pass**, **Fail**, **Not applicable** (the site has no such content, e.g. no video), or **Needs manual check** (only a person can decide, e.g. whether alt text is meaningful or captions are accurate).

Then do the two focused passes below: [Language checks](#language-checks) and [Semantic HTML before ARIA](#semantic-html-before-aria).

Rules for deciding:

- Report a failure only with evidence: a file and line, or a page and element. Quote the offending code.
- Confirm in the rendered page when you can; a component may get its label from a prop at the call site.
- Group repeated failures by root cause: one finding for "`<IconButton>` has no accessible name" with the list of places, not fifty findings.
- Don't count what is only a best practice as a WCAG failure. Report it as a finding with severity **Minimal** and mark it "best practice".
- 4.1.1 Parsing was removed in WCAG 2.2; don't fail anything under it.

### Language checks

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

### Semantic HTML before ARIA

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

## 4. Grade each finding

Grade every finding on this scale, from Severe to Minimal. Use the effect on users, not the criterion's level: an A criterion can produce a Minor finding and an AA one a Severe finding.

| Severity | Meaning | Examples |
| --- | --- | --- |
| **Severe** | Blocks a core task completely for a group of users. No workaround. | A form or checkout can't be submitted by keyboard; a focus trap; the main menu button has no accessible name; a login with paste blocked; key video with no captions; flashing content. |
| **Serious** | Blocks a secondary task, or makes a core task very hard. | Missing or wrong `<html lang>`; form fields with no labels; no visible focus on the site; body text contrast well under 4.5:1; modal that doesn't move focus; ARIA labels in the wrong language on main controls. |
| **Moderate** | Makes a task harder or confusing, with a workaround. | Illogical focus order; no skip link; vague link text ("read more"); status messages not announced; error messages not tied to their fields; small text contrast just under the minimum; hard-coded English `aria-label` on secondary controls of a translated page. |
| **Minor** | An annoyance, or affects little content. | Decorative image announced; a heading level skipped; one tooltip not dismissible with Esc; one target slightly under 24×24px. |
| **Minimal** | Best practice, robustness, or polish. Not a WCAG failure on its own. | `<div role="button">` that does work by keyboard (use `<button>`); redundant ARIA roles; RTL styling with physical instead of logical CSS properties; AAA improvements. |

## 5. Score and grade the site

Compute a score out of 100, in the spirit of Lighthouse's accessibility score, so runs can be compared over time.

1. Start at **100**.
2. For each finding (grouped by root cause, as in step 3), subtract its weight: **Severe 15**, **Serious 8**, **Moderate 4**, **Minor 2**, **Minimal 0.5**.
3. If a finding affects every page (a shared layout or component), multiply its weight by **1.5**.
4. Floor at 0 and round to a whole number.

Turn the score into a letter grade, and cap it by the worst finding:

| Score | Grade | Lighthouse-style band |
| --- | --- | --- |
| 95–100 | **A+** | green |
| 90–94 | **A** | green |
| 80–89 | **B** | orange |
| 65–79 | **C** | orange |
| 50–64 | **D** | orange |
| 0–49 | **F** | red |

- Any **Severe** finding caps the grade at **C**.
- Any **Serious** finding caps the grade at **B**.

Also state the **conformance level reached**, separately from the grade:

- **WCAG 2.2 AA**: no A or AA criterion fails.
- **WCAG 2.2 A**: no A criterion fails, but some AA criterion does.
- **Not conformant**: at least one A criterion fails.

Criteria marked "Needs manual check" don't change the score, but the report must say that the conformance level holds only if those checks pass.

Give a per-principle sub-score too (Perceivable, Operable, Understandable, Robust), computed the same way from the findings under each principle, so it's clear where the problems are.

## 6. Write the audit report

Write `accessibility-audit.md` in the repo root (or where the user asks), and give a short summary in chat with the score, grade, level and top problems. Use this layout:

```markdown
# Accessibility audit: <site name>

Standard: WCAG 2.2, Level A and AA · Date: <date> · Scope: <pages/components audited> · Page language(s): <he, en …> · Method: code review + axe-core <version> (or "code review only, because …")

## Score

| Score | Grade | Conformance level |
| --- | --- | --- |
| **72 / 100** | **C** (capped by 1 Severe finding) | Not conformant (fails 3 Level A criteria) |

| Perceivable | Operable | Understandable | Robust |
| --- | --- | --- | --- |
| 80 | 61 | 88 | 76 |

Findings: Severe 1 · Serious 2 · Moderate 4 · Minor 3 · Minimal 5
Criteria: 9 failed · 30 passed · 12 not applicable · 4 need manual check

## Summary

<One paragraph: the state of the site, who is most affected, and the 3–5 most serious problems. State that the level reached depends on the manual checks.>

## Findings

<All findings, ordered Severe → Serious → Moderate → Minor → Minimal, then by criterion number.>

### [Severe] A11Y-001: <short title>

**Criteria:** 2.1.1 Keyboard (A), 4.1.2 Name, Role, Value (A)
**Affects:** <keyboard users, screen reader users, …> · <every page / N pages / one page>
**Problem:** <what is wrong and what the user experiences>
**Where:** `src/components/Menu.tsx:42` (and 6 more, listed in the fixes report)
**Code:**
<the offending snippet>

## Needs manual check

<Criteria only a person can judge, each with what to check and where.>

## All criteria

| # | Criterion | Level | Result | Findings |
| --- | --- | --- | --- | --- |
| 1.1.1 | Non-text Content | A | Fail | A11Y-004 |
| … every one of the 55 A and AA criteria … |

## Scoring

<The deductions, one line per finding (ID, severity, weight, ×1.5 if site-wide), so the score can be checked and recomputed.>
```

## 7. Write the fixes report for an agent

Write `accessibility-fixes.md` next to the audit report. It is a work list for a coding agent (or a developer): each item must be doable on its own, without reading the audit report. Order the tasks **Severe → Serious → Moderate → Minor → Minimal**; inside a severity, put fixes to shared layouts and components first, since they fix many pages at once.

```markdown
# Accessibility fixes: <site name>

From: accessibility-audit.md (<date>, score <n>, grade <g>)
Page language(s): <he (rtl), en> · i18n: <library and where strings live, e.g. `src/locales/he.json`>

## How to work through this list

- Do the tasks in order. Each task lists the files to change, the current code, the target code, and how to verify.
- Fix the source component or layout, not built output.
- Use native HTML elements before ARIA (see the task notes).
- Put every new user-facing or screen-reader string (aria-label, alt, sr-only text, live messages) in the i18n files for every locale, not hard-coded, and in the page's language.
- After each task, run the verification step. After all tasks, re-run the audit.

## Severe

### FIX-001 [Severe] Replace clickable divs in the main menu with buttons (A11Y-001)

**Criteria:** 2.1.1 (A), 4.1.2 (A)
**Files:**
- `src/components/Menu.tsx:42`
- `src/components/MenuItem.tsx:10`

**Current:**
<div class="menu-toggle" onClick={toggle}><Icon name="menu" /></div>

**Target:**
<button type="button" class="menu-toggle" aria-expanded={open} aria-controls="main-menu" onClick={toggle}>
  <Icon name="menu" aria-hidden="true" />
  <span class="sr-only">{t('menu.open')}</span>  {/* he.json: "פתח תפריט" */}
</button>

**Also:** add `menu.open` to `src/locales/he.json` ("פתח תפריט") and `src/locales/en.json` ("Open menu"). Remove now-unneeded `role`/`tabindex`/key handlers. Keep the CSS class and make sure the button's default styles are reset.
**Verify:** Tab reaches the button, Enter and Space open the menu, `aria-expanded` toggles, axe reports no `button-name` violation, the screen reader announces "פתח תפריט, לחצן, מכווץ" on the Hebrew page.
**Effort:** S (under 30 min) · **Risk:** low

## Serious
…
## Moderate
…
## Minor
…
## Minimal
…
```

Rules for writing fix tasks:

- One task per root cause. List every file and line it touches.
- **Target code must use semantic HTML** where a native element exists (see [Semantic HTML before ARIA](#semantic-html-before-aria)); add ARIA only for what HTML can't express (`aria-expanded`, `aria-controls`, `aria-current`, `aria-live`, APG widget patterns).
- **Target strings must be in the page's language.** Write the actual translated text for each locale the site has (e.g. Hebrew for a Hebrew page) and say which i18n file and key to put it in. If the site has no i18n setup, write the string in the language of the page's visible text. If you're not sure of a translation, give your best one and mark it "check translation".
- Give a concrete verification step: a keyboard action, an axe rule that should pass, a contrast ratio to reach, or what a screen reader should announce.
- Estimate effort (S under 30 min, M under half a day, L more) and risk of breaking something (low/medium/high).
- Don't propose a fix that removes content or a feature to pass a check, unless no other fix exists; then say so.

## 8. Fixes (only if asked)

If the user asks you to fix the problems, work through `accessibility-fixes.md` in order, Severe first, in the source (the component or layout, not the built output). After fixing, run step 2 again, update both reports (results, score and grade), and mark each fix task done.
