# Reports and scoring

Every phase writes two reports into `a11y-audit/`: an **audit report** for people (score, grade, findings) and a **fixes report** for an agent (one task per root cause, ready to do). Finding IDs (`A11Y-001`) and fix IDs (`FIX-001`) stay the same across phases: a phase 1 finding keeps its ID in the final report, and new phase 2 findings continue the numbering.

| File | Written in | Contents |
| --- | --- | --- |
| `1-static-audit.md` | step 1 | Provisional score, findings from the code |
| `1-static-fixes.md` | step 1, updated in step 2 | Fix tasks for the phase 1 findings, marked ✅ when applied |
| `3-regression-check.md` | step 3 | Tests and screenshots compared with the baseline |
| `4-browser-audit.md` | step 4 | Final score, all open findings, score history, before/after numbers |
| `4-browser-fixes.md` | step 4 | Fix tasks for what is still open |

## Scoring

Compute a score out of 100, in the spirit of Lighthouse's accessibility score, so runs can be compared over time.

1. Start at **100**.
2. For each finding (grouped by root cause, as in step 1b of SKILL.md), subtract its weight: **Severe 15**, **Serious 8**, **Moderate 4**, **Minor 2**, **Minimal 0.5**.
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

Criteria marked "Needs manual check" or "Needs browser check" don't change the score, but the report must say that the conformance level holds only if those checks pass.

**Provisional and final.** The phase 1 score is *provisional*: it counts only what the code shows, and criteria waiting for the browser are left out, so it is usually higher than the truth. Label it "provisional (static)" everywhere. The phase 2 score is the *final* one. Don't compare a provisional score with a final one as if they measured the same thing; the score history in the final report says which is which.

Give a per-principle sub-score too (Perceivable, Operable, Understandable, Robust), computed the same way from the findings under each principle, so it's clear where the problems are.

## Audit report template

Use it for `1-static-audit.md` and `4-browser-audit.md`. The parts marked *(final only)* go only in `4-browser-audit.md`.

```markdown
# Accessibility audit: <site name> — <Phase 1: static (code) | Phase 2: browser (final)>

Standard: WCAG 2.2, Level A and AA · Date: <date> · Commit: <sha> · Pages: <n, see pages.txt> · Page language(s): <he (rtl), en>
Scope: <whole site | the pages/folders the user named>
Method: <code review | code review + Playwright, axe-core <version>, page-checks>

## Score

| Score | Grade | Conformance level |
| --- | --- | --- |
| **72 / 100** <provisional (static) | final> | **C** (capped by 1 Severe finding) | Not conformant (fails 3 Level A criteria) |

| Perceivable | Operable | Understandable | Robust |
| --- | --- | --- | --- |
| 80 | 61 | 88 | 76 |

Findings: Severe 1 · Serious 2 · Moderate 4 · Minor 3 · Minimal 5
Criteria: 9 failed · 30 passed · 8 not applicable · 4 need browser check · 4 need manual check

### Score history (final only)

| Stage | Score | Grade | Level | axe failing elements | page-checks candidates |
| --- | --- | --- | --- | --- | --- |
| Baseline (before fixes) | — | — | — | 143 | 61 |
| Phase 1, static (provisional) | 72 | C | Not conformant | — | — |
| After phase 1 fixes (final) | 88 | B | A | 12 | 9 |

## Summary

<One paragraph: the state of the site, who is most affected, the 3–5 most serious problems, and (final only) what the fixes changed. Say that the level reached depends on the manual checks.>

**Why AA matters:** WCAG 2.2 AA includes every Level A and AA criterion of WCAG 2.0 and 2.1. The laws and standards that set the bar for websites point to one of those: for example the European Accessibility Act (through EN 301 549), the US ADA (Title II rule) and Section 508, and in Israel IS 5568 (WCAG 2.0 AA with national changes, see the Israel section) under the service accessibility regulations. Name the ones that apply to the site if the user said where it operates. This report is a technical audit, not legal advice.

## Findings

<All open findings, ordered Severe → Serious → Moderate → Minor → Minimal, then by criterion number.>

### [Severe] A11Y-001: <short title>

**Criteria:** 2.1.1 Keyboard (A), 4.1.2 Name, Role, Value (A)
**Confidence:** certain | likely (phase 1 only)
**Affects:** <keyboard users, screen reader users, …> · <every page / N pages / one page>
**Problem:** <what is wrong and what the user experiences>
**Where:** `src/components/Menu.tsx:42` (and 6 more, listed in the fixes report)
**Evidence:** <the offending code; in phase 2 also the axe rule or page-check result and the page URL>
**Fix:** FIX-001

## Fixed since phase 1 (final only)

<Each phase 1 finding that the fixes resolved, with its fix ID, and the phase 1 findings dropped after the browser check (with why).>

## Israel: IS 5568 and regulation 35 (Hebrew or Israeli sites only)

<From references/israel-is-5568.md. Not part of the WCAG score.>

| Requirement | Result | Notes |
| --- | --- | --- |
| Accessibility statement exists (35ה) | Pass / Fail | <URL> |
| Linked in a prominent place on every page | Pass / Fail | <where the link is> |
| Lists the adjustments made, and the standard and level | Pass / Fail | |
| Accessibility coordinator's details | Pass / Fail / Not required | |
| A way to ask for accessibility or report a problem | Pass / Fail | |
| Exemption and alternative accessibility stated | Pass / Fail / No exemption | |
| Date of last update | <date> / missing | |
| 2.4.10 Section Headings (AA in IS 5568) | Pass / Fail | <findings> |
| 1.2.4, 1.2.5 (AAA in IS 5568) | <WCAG result>; not required for IS 5568 | |
| 3.1.2 (not required on Hebrew pages in IS 5568) | <WCAG result>; not required for IS 5568 | |

**IS 5568 AA:** <Met / Not met>, based on the WCAG results plus the national changes above. The statement is a separate legal requirement under regulation 35ה.

## Needs manual check

<Criteria only a person can judge, each with what to check and where. Also every string marked "check translation" or "check wording", and every fix tagged **Needs content**.>

## Not checked

<What couldn't be checked and why: pages that didn't load, files a tool skipped, markup built at runtime that the static audit couldn't follow, guided checks not run. These are not passes.>

## Out of scope

<Problems seen outside the agreed scope (a shared package, a third-party widget, an excluded page). Listed, not fixed, not scored.>

## All criteria

| # | Criterion | Level | Result | Findings |
| --- | --- | --- | --- | --- |
| 1.1.1 | Non-text Content | A | Fail | A11Y-004 |
| … every one of the 55 A and AA criteria … |

## Scoring

<The deductions, one line per finding (ID, severity, weight, ×1.5 if site-wide), so the score can be checked and recomputed.>
```

## Fixes report template

Use it for `1-static-fixes.md` and `4-browser-fixes.md`. It is a work list for a coding agent (or a developer): each task must be doable on its own, without reading the audit report. Order tasks **Severe → Serious → Moderate → Minor → Minimal**; inside a severity, put fixes to shared layouts and components first, since they fix many pages at once.

```markdown
# Accessibility fixes: <site name> — <phase 1 | phase 2>

From: <1-static-audit.md | 4-browser-audit.md> (<date>, score <n>, grade <g>)
Page language(s): <he (rtl), en> · i18n: <library and where strings live, e.g. `src/locales/he.json`>
How to run the app: a11y-audit/how-to-run.md

## How to work through this list

- Do the tasks in order. Each task lists the files to change, the current code, the target code, and how to verify.
- Fix the source component, layout or template, not built output.
- Use native HTML elements before ARIA, and reset their default styles so the look doesn't change.
- Put every new user-facing or screen-reader string (aria-label, alt, sr-only text, live messages, errors) in the i18n files for every locale, in that locale's language, not hard-coded.
- Commit in small groups with the fix IDs in the message. Mark each task ✅ with the commit.
- After all tasks, run the regression check (screenshots, tests) before the next audit.

## Severe

### FIX-001 [Severe] Replace clickable divs in the main menu with buttons (A11Y-001)

**Criteria:** 2.1.1 (A), 4.1.2 (A)
**Confidence:** certain
**Files:**
- `src/components/Menu.tsx:42`
- `src/components/MenuItem.tsx:10`

**Current:**
<div class="menu-toggle" onClick={toggle}><Icon name="menu" /></div>

**Target:**
<button type="button" class="menu-toggle" aria-expanded={open} aria-controls="main-menu" onClick={toggle}>
  <Icon name="menu" aria-hidden="true" />
  <span class="sr-only">{t('menu.open')}</span>
</button>

**Strings:** `menu.open` → `src/locales/he.json`: "פתח תפריט" · `src/locales/en.json`: "Open menu"
**Styles:** `.menu-toggle { all: unset; box-sizing: border-box; cursor: pointer; }` plus `.menu-toggle:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }`, so it looks as before and shows focus.
**Also:** remove the old `role`/`tabindex`/key handlers if any.
**Verify:** Tab reaches the button, Enter and Space open the menu, `aria-expanded` toggles, axe reports no `button-name` violation, the Hebrew page announces "פתח תפריט, לחצן, מכווץ"; the menu screenshot is unchanged apart from the focus ring.
**Effort:** S (under 30 min) · **Risk:** low
**Needs from you:** — | <the content only the owner can give, e.g. "alt text for hero.jpg: what should it tell the user?">
**Status:** open | ✅ <commit sha>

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
- **Target code uses semantic HTML** where a native element exists (see "Semantic HTML before ARIA" in SKILL.md). Add ARIA only for what HTML can't express (`aria-expanded`, `aria-controls`, `aria-current`, `aria-live`, APG widget patterns).
- **Target strings are in the page's language.** Write the actual text for each locale the site has (Hebrew for a Hebrew page) and say which i18n file and key it goes in. If the site has no i18n, use the language of the page's visible text. Mark translations you aren't sure of "check translation".
- **Say how to keep the look**: the CSS reset or style needed so the change doesn't show except where it should (focus ring, underline, contrast).
- Give a concrete verification step: a keyboard action, an axe rule or page-check that should pass, a contrast ratio to reach, what a screen reader should announce, which screenshot should stay the same.
- Estimate effort (S under 30 min, M under half a day, L more) and risk of breaking something (low/medium/high).
- In phase 1, write tasks for *likely* findings too, but mark them "confirm in phase 2 before fixing".
- Don't propose a fix that removes content or a feature to pass a check, unless no other fix exists; then say so.
- **Don't invent content.** When a fix needs alt text, link text, a title or a heading whose meaning only the owner knows, tag it **Needs content**, put a placeholder in the target code, and say in "Needs from you" exactly what is needed. Only propose wording when the purpose is plain from the code, and mark it "check wording".
- **Contrast fixes** change the token or variable that sets the color (`--color-muted`, `theme.colors.gray.500`), give the old and new value with both contrast ratios, and list every place the token is used, since all of them change.
- **One fix, many findings.** A clickable `<div>` often fails 2.1.1, 4.1.2 and the toggle-state check at once; turning it into a `<button>` fixes all three. Write one task and list every finding it closes.

## Regression check template

```markdown
# Regression check after <phase 1 | phase 2> fixes

Date: <date> · Fixes applied: FIX-001..FIX-012 (commits <sha>..<sha>) · Baseline: a11y-audit/baseline/

## Tests, build, lint

| Command | Baseline | Now |
| --- | --- | --- |
| npm test | 212 passed, 2 failed (already failing) | 212 passed, 2 failed (same) |
| npm run build | ok | ok |

## Screenshots

| Screenshot | Change | Verdict |
| --- | --- | --- |
| home.desktop.png | 2.0%, height 1615 → 1578 | Expected: FIX-003 adds dir="rtl"; layout mirrored |
| home.mobile.png | 0.4% | Fixed regression: new <button> had default gray background; reset in `menu.css` |
| about_html.desktop.png | 0% | Same |

## Keyboard pass

<Pages checked, and the result.>

## Open

<Anything still broken. The browser audit doesn't start while this list has a regression.>
```
