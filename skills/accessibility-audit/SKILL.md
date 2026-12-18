---
name: accessibility-audit
description: Audit a website's code for WCAG 2.2 Level A and AA conformance. Goes over the site's source (HTML, templates, JSX/TSX, Vue, Svelte, CSS and the scripts that change the page), checks every A and AA success criterion, runs automated checks with axe-core in a headless browser where the site can be built or served, and writes a report with each failure, its criterion, file and line, and the fix. Use when asked for an accessibility audit, an a11y review, a WCAG or "A/AA" compliance check, or whether a site is accessible.
license: MIT
---

# Accessibility audit (WCAG 2.2 A and AA)

Check a site against every WCAG 2.2 Level A and AA success criterion and report what fails, where, and how to fix it. The audit reads the code first and confirms in a browser where it can. It does not change the code unless the user asks for fixes.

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

Rules for deciding:

- Report a failure only with evidence: a file and line, or a page and element. Quote the offending code.
- Confirm in the rendered page when you can; a component may get its label from a prop at the call site.
- Group repeated failures: one finding for "`<IconButton>` has no accessible name" with the list of places, not fifty findings.
- Don't count what is only a best practice as a WCAG failure. Put it under "Other recommendations".
- 4.1.1 Parsing was removed in WCAG 2.2; don't fail anything under it.

## 4. Write the report

Write the report to `accessibility-audit.md` in the repo root (or where the user asks), and give a short summary in chat. Use this layout:

```markdown
# Accessibility audit: <site name>

Standard: WCAG 2.2, Level A and AA · Date: <date> · Scope: <pages/components audited> · Method: code review + axe-core <version> (or "code review only, because …")

## Summary

<One paragraph: does the site conform to A and AA? (It conforms only if no A or AA criterion fails.) Count of criteria failed / passed / not applicable / needing manual check, and the 3–5 most serious problems.>

## Failures

### <criterion number> <criterion name> (Level A|AA) — <High|Medium|Low>

**Problem:** <what is wrong and who it affects (screen reader users, keyboard users, low-vision users …)>
**Where:** `path/to/file.tsx:42`, `path/to/other.html:10` (and N more: …)
**Code:**
<the offending snippet>
**Fix:**
<the corrected snippet or the exact change>

## Needs manual check

<Criteria only a person can judge, each with what to check and where.>

## All criteria

| # | Criterion | Level | Result | Notes |
| --- | --- | --- | --- | --- |
| 1.1.1 | Non-text Content | A | Fail | 12 images without alt |
| … every one of the 55 A and AA criteria … |

## Other recommendations

<Best practices and AAA items worth doing, clearly marked as not required for A/AA.>
```

Severity: **High** blocks a task for some users (a form can't be submitted by keyboard, a button has no name, a focus trap, missing captions on key video). **Medium** makes a task hard (low contrast body text, illogical focus order, missing labels on optional fields). **Low** is an annoyance or affects little content.

Order the failures by severity, then by criterion number.

## 5. Fixes (only if asked)

If the user asks you to fix the problems, fix them in the source (the component or layout, not the built output), smallest change first, highest severity first. Prefer native HTML (`<button>`, `<label>`, `<nav>`, `<dialog>`) over ARIA. After fixing, run step 2 again and update the report's results.
