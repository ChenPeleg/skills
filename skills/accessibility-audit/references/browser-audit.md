# Browser audit (phase 2)

Run the audit on the **fixed** app in a real browser, to find what the code review couldn't see and to settle what it couldn't decide. Run from `a11y-audit/.tools`; `S` is this skill's `scripts/` folder.

## 1. Run the scans

```bash
node $S/axe-scan.cjs    --out ../after-fixes/axe.json           --urls-file ../pages.txt
node $S/axe-scan.cjs    --out ../after-fixes/axe-mobile.json    --viewport mobile --urls-file ../pages.txt
node $S/page-checks.cjs --out ../after-fixes/checks.json        --urls-file ../pages.txt
```

- **axe-core** runs the WCAG 2.0, 2.1 and 2.2 A and AA rules. `violations` are failures. `incomplete` are elements axe couldn't decide (often contrast over images or gradients, or text hidden by overflow): check each one by hand.
- **page-checks** covers what axe doesn't, or covers only in part:

| Check | Criteria | What it reports |
| --- | --- | --- |
| Page basics | 3.1.1, 2.4.2, 1.4.4 | `lang` and whether it is valid, `dir`, a warning for an RTL language without `dir="rtl"` or RTL text without it, the title, zoom blocked in the viewport meta |
| Language of screen-reader text | 3.1.2, 4.1.2, 1.1.1, 2.5.3 | `aria-label`, `aria-description`, `alt`, `title`, `placeholder`, SVG titles, visually hidden text and the page title written in a different script from the page (or from the nearest `lang`), e.g. "Close" on a Hebrew page |
| Clickable but not focusable | 2.1.1, 4.1.2 | Elements with `onclick` or a pointer cursor that aren't native controls and can't get focus, e.g. `<div onClick>` |
| Reflow | 1.4.10 | Horizontal scrolling at 320×256 CSS px, and which elements stick out |
| 200% zoom | 1.4.4 | The same at 640 px wide (what a 1280 px screen shows at 200%) |
| Text spacing | 1.4.12 | Text that gets clipped after applying the 1.4.12 spacing values |
| Keyboard walk | 2.1.1, 2.1.2, 2.4.3, 2.4.7, 2.4.11 | The Tab order with names, a suspected trap, elements whose look doesn't change on focus, elements hidden under sticky/fixed content when focused, jumps backwards in DOM order, focusable elements never reached |
| Hidden but focusable | 2.4.3, 2.4.7, 4.1.2 | Elements that get focus while nobody can see them, with the reason: `opacity: 0` (on it or a parent), `visibility: hidden`, zero size, off-screen, or inside `aria-hidden="true"`. Typical: closed menus, off-canvas drawers, carousel slides |
| Toggle states (`--toggle-states`) | 4.1.2, 2.1.1 | Presses Enter on each toggle button (`aria-expanded`/`aria-pressed`) and reports those whose state didn't change: the attribute is never updated, or Enter does nothing. Skips submit buttons, links and names like delete/send/pay. Off by default; use it on a dev or staging server only |
| Target size | 2.5.8 | Interactive elements under 24×24 CSS px (inline links in text are skipped) |
| Positive tabindex, live regions | 2.4.3, 4.1.3 | `tabindex` > 0, and which live regions exist |
| Accessibility statement links | IS 5568 / regulation 35ה (Israel) | Links that look like a link to an accessibility statement ("הצהרת נגישות", `accessibility` in the address), whether they are visible and in the header or footer. See [israel-is-5568.md](israel-is-5568.md) |

Run page-checks with `--toggle-states` here (the app is a local or staging copy). Every page-checks result is a **candidate**: look at it before reporting it. For example, a small target may pass by the spacing exception, a backwards jump may be a correct skip link, and an English word on a Hebrew page may be a brand name.

## 2. Check by hand what scripts can't decide

With Playwright (a short script, or the Playwright MCP/browser tools if you have them) on the key pages:

- **Focus visible (2.4.7).** For every element the keyboard walk lists under "no visible focus change", take a screenshot of it focused and unfocused and compare. The indicator may be on a parent, or drawn in a way the style check misses.
- **Focus not obscured (2.4.11).** Tab through pages with a sticky header, cookie banner or chat widget, scrolling up and down: the focused element must never be fully covered.
- **Modals, menus, tabs, comboboxes.** Open each with the keyboard: focus moves in, Tab stays inside a modal, Esc closes it, focus returns to the control that opened it, arrow keys work where the APG pattern says they should, and `aria-expanded`/`aria-selected` update. For a modal, the fix of choice is the native `<dialog>` opened with `showModal()` (focus, Esc and an inert background for free); otherwise `inert` on the rest of the page, not a hand-written Tab trap.
- **Status messages (4.1.3).** Trigger them (submit a form with errors, add to cart, search): the message must be inside a live region that existed before the message was added, and in the page's language.
- **Hover and focus content (1.4.13).** Tooltips and popovers: Esc dismisses them, the pointer can move onto them, and they stay until dismissed.
- **Contrast in context (1.4.3, 1.4.11).** axe's `incomplete` contrast items: text over images or gradients, hover/focus states, placeholder text, focus rings against their background. Measure them from a screenshot.
- **Forms (3.3.1, 3.3.3, 3.3.7, 3.3.8).** Submit empty and invalid forms: errors are in text, tied to the field (`aria-describedby`), suggest a fix, in the page's language; login allows paste and password managers.
- **RTL pages.** Look at the screenshots of the Hebrew/Arabic pages: reading order, icons that point the wrong way, layouts that break.
- **Media.** Captions present and switchable, autoplay can be paused.

## 3. Settle phase 1

- For every phase 1 finding marked *likely*: confirm it (it becomes *certain*) or drop it (write why).
- For every criterion marked "Needs browser check": decide Pass or Fail.
- For every fix applied in step 2: check it worked in the browser (the axe rule passes, the name is announced, the focus ring shows). A fix that didn't work becomes a finding again.

## 4. Write the phase 2 reports

Write `a11y-audit/4-browser-audit.md` (the final report) and `a11y-audit/4-browser-fixes.md` (what is left to fix) with the templates in [reports.md](reports.md). The final report:

- scores **all** open findings, from both phases, with the full scoring (no longer provisional);
- shows the score history: phase 1 (provisional, before fixes) → after fixes (final), and the axe and page-checks totals at baseline and now;
- lists what remains for a person to check (Needs manual check), and which fixes are "check translation".
