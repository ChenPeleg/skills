#!/usr/bin/env node
// Browser checks that axe-core does not cover, or covers only in part:
//   - page: lang, dir, title, viewport zoom lock                    (3.1.1, 2.4.2, 1.4.4)
//   - reflow at 320x256 CSS px: horizontal scrolling               (1.4.10)
//   - 200% zoom, approximated with a 640px-wide viewport           (1.4.4)
//   - text spacing: text clipped after the 1.4.12 spacing styles   (1.4.12)
//   - keyboard walk with Tab: order, traps, focus indicator,
//     focus hidden under sticky/fixed content, unreachable controls (2.1.1, 2.1.2, 2.4.3, 2.4.7, 2.4.11)
//   - clickable elements that can't be focused (div onClick)     (2.1.1, 4.1.2)
//   - hidden elements that still get focus: closed menus, off-screen
//     drawers, carousel slides, aria-hidden content               (2.4.3, 2.4.7, 4.1.2)
//   - links to an accessibility statement (הצהרת נגישות), for Israeli
//     sites (IS 5568 / regulation 35ה)
//   - with --toggle-states: buttons whose aria-expanded/aria-pressed
//     doesn't change when pressed with Enter                       (4.1.2, 2.1.1)
//   - target size under 24x24 CSS px                               (2.5.8)
//   - language of screen-reader text: aria-label, alt, title,
//     placeholder, visually hidden text in another script than
//     the page language (e.g. English labels on a Hebrew page)     (3.1.2, 4.1.2, 2.5.3)
// Every result is a candidate for a finding: look at it before reporting it.
// Usage: node page-checks.cjs --out a11y/baseline/checks.json [--max-tabs 150] [--toggle-states] url... | --urls-file pages.txt
// By default the script only loads pages and presses Tab. --toggle-states also presses Enter on toggle buttons
// (aria-expanded / aria-pressed, never submit buttons or links): use it on a dev or staging server only.
// All scripts also take --storage-state auth.json (saved login) and --ignore-https-errors (self-signed dev certs).
const { load, args, open, writeJson, contextOptions } = require('./_lib.cjs');
const { chromium } = load('playwright');

const SPACING_CSS = `*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}p{margin-bottom:2em!important}`;

// Runs in the page: elements that stick out past the viewport's right/left edge.
function overflowCheck() {
  const vw = document.documentElement.clientWidth;
  const scroll = document.documentElement.scrollWidth;
  const exempt = el => el.closest('table, pre, code, canvas, svg, video, iframe, [role=application], [role=grid], .map, [class*=map]');
  const off = [];
  for (const el of document.body.querySelectorAll('*')) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.position === 'fixed' && r.width <= vw) continue;
    if ((r.right > vw + 1 || r.left < -1) && !exempt(el)) {
      // keep only the outermost offender of each branch
      if (!off.some(o => o.el.contains(el))) off.push({ el, r });
    }
  }
  const describe = el => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 3).join('.') : '');
  return { viewportWidth: vw, scrollWidth: scroll, horizontalScroll: scroll > vw + 1, offenders: off.slice(0, 15).map(o => ({ element: describe(o.el), left: Math.round(o.r.left), right: Math.round(o.r.right), width: Math.round(o.r.width) })) };
}

// Runs in the page: elements whose text is cut off (content bigger than a box that hides overflow).
function clippedText() {
  const out = [];
  for (const el of document.body.querySelectorAll('*')) {
    if (!el.innerText || !el.innerText.trim() || el.children.length > 20) continue;
    const cs = getComputedStyle(el);
    const hides = /hidden|clip/.test(cs.overflow + cs.overflowX + cs.overflowY);
    const lineClamp = cs.webkitLineClamp && cs.webkitLineClamp !== 'none';
    if (!hides && !lineClamp) continue;
    if (el.scrollHeight > el.clientHeight + 2 || el.scrollWidth > el.clientWidth + 2) {
      // skip visually hidden helpers (1px sr-only boxes) on purpose
      if (el.clientWidth <= 1 || el.clientHeight <= 1) continue;
      out.push((el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).slice(0, 3).join('.') : '')) + ' :: ' + el.innerText.trim().slice(0, 60));
    }
  }
  return out;
}

(async () => {
  const o = args();
  if (!o.out || !o._.length) { console.error('Usage: node page-checks.cjs --out <file.json> [--max-tabs 150] <url...> | --urls-file <file>'); process.exit(1); }
  const maxTabs = Number(o['max-tabs'] || 150);
  const browser = await chromium.launch();
  const results = [];
  for (const url of o._) {
    const res = { url };
    try {
      // --- page basics, language of accessible text, target size, tabindex (desktop) ---
      const ctx = await browser.newContext(contextOptions(o, { viewport: { width: 1280, height: 800 } }));
      const page = await ctx.newPage();
      await open(page, url);
      Object.assign(res, await page.evaluate(() => {
        const html = document.documentElement;
        const lang = (html.getAttribute('lang') || '').trim();
        const base = lang.toLowerCase().split('-')[0];
        const rtlLangs = ['he', 'iw', 'ar', 'fa', 'ur', 'yi', 'ps', 'sd', 'ug', 'dv', 'ckb'];
        const meta = document.querySelector('meta[name=viewport]');
        const vp = meta ? meta.content : '';
        const isVisible = el => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
        const describe = el => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '');

        // Script of a string: hebrew / arabic / latin / cyrillic / none (digits, symbols)
        const script = s => {
          const counts = { hebrew: (s.match(/[\u0590-\u05FF]/g) || []).length, arabic: (s.match(/[\u0600-\u06FF\u0750-\u077F]/g) || []).length,
            latin: (s.match(/[A-Za-z\u00C0-\u024F]/g) || []).length, cyrillic: (s.match(/[\u0400-\u04FF]/g) || []).length };
          const best = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
          return best[1] >= 2 ? best[0] : 'none';
        };
        const expected = { he: 'hebrew', iw: 'hebrew', yi: 'hebrew', ar: 'arabic', fa: 'arabic', ur: 'arabic', ru: 'cyrillic', uk: 'cyrillic', bg: 'cyrillic' }[base] || (base ? 'latin' : null);
        // The page's own text decides when lang is missing or wrong.
        const bodyScript = script((document.body.innerText || '').slice(0, 5000));
        const pageScript = expected && expected === bodyScript ? expected : bodyScript;
        const langOf = el => (el.closest('[lang]') || html).getAttribute('lang') || '';
        const scriptOfLang = l => ({ he: 'hebrew', iw: 'hebrew', yi: 'hebrew', ar: 'arabic', fa: 'arabic', ur: 'arabic', ru: 'cyrillic', uk: 'cyrillic', bg: 'cyrillic' }[l.toLowerCase().split('-')[0]] || (l ? 'latin' : null));
        const srOnly = el => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return (r.width <= 1 || r.height <= 1) && (cs.position === 'absolute' || /rect|inset/.test(cs.clip + cs.clipPath)) && el.textContent.trim(); };
        const wrongLanguage = [];
        const check = (el, attr, text) => {
          if (!text || !text.trim()) return;
          const s = script(text);
          const local = scriptOfLang(langOf(el)) || pageScript;
          if (s !== 'none' && local && s !== local) wrongLanguage.push({ element: describe(el), attribute: attr, text: text.trim().slice(0, 80), textScript: s, expectedScript: local, lang: langOf(el) || '(none)' });
        };
        for (const el of document.querySelectorAll('[aria-label]')) check(el, 'aria-label', el.getAttribute('aria-label'));
        for (const el of document.querySelectorAll('[aria-description]')) check(el, 'aria-description', el.getAttribute('aria-description'));
        for (const el of document.querySelectorAll('img[alt], area[alt], input[type=image][alt]')) check(el, 'alt', el.getAttribute('alt'));
        for (const el of document.querySelectorAll('[title]')) if (el !== html) check(el, 'title', el.getAttribute('title'));
        for (const el of document.querySelectorAll('[placeholder]')) check(el, 'placeholder', el.getAttribute('placeholder'));
        for (const el of document.querySelectorAll('svg title, svg desc')) check(el, el.tagName.toLowerCase(), el.textContent);
        for (const el of document.querySelectorAll('body *')) if (el.children.length === 0 && srOnly(el)) check(el, 'visually-hidden text', el.textContent);
        check(html, 'document title', document.title);

        // Target size (2.5.8): interactive elements smaller than 24x24, except links inside running text.
        const interactive = 'a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button], [role=link], [role=checkbox], [role=radio], [role=switch], [role=tab], [role=menuitem], [onclick], [tabindex]:not([tabindex="-1"])';
        const smallTargets = [];
        for (const el of document.querySelectorAll(interactive)) {
          if (!isVisible(el)) continue;
          const r = el.getBoundingClientRect();
          if (r.width >= 24 && r.height >= 24) continue;
          const inText = el.tagName === 'A' && getComputedStyle(el).display === 'inline' && el.parentElement && (el.parentElement.innerText || '').trim().length > (el.innerText || '').trim().length + 15;
          if (inText) continue;
          smallTargets.push({ element: describe(el), name: (el.getAttribute('aria-label') || el.innerText || el.value || '').trim().slice(0, 40), width: Math.round(r.width), height: Math.round(r.height) });
        }
        // 2.1.1: things that look clickable (onclick attribute or pointer cursor) but are not native controls and
        // can't get keyboard focus. Frameworks (React, Vue) don't leave an onclick attribute, so the pointer cursor
        // catches most of them; check each one in the code.
        const nativeInteractive = 'a[href], button, input, select, textarea, summary, label, option, iframe, video, audio';
        const clickableNotFocusable = [];
        for (const el of document.querySelectorAll('body *')) {
          if (!isVisible(el) || el.matches(nativeInteractive) || el.closest(nativeInteractive)) continue;
          const pointer = getComputedStyle(el).cursor === 'pointer' && (!el.parentElement || getComputedStyle(el.parentElement).cursor !== 'pointer');
          if (!(el.hasAttribute('onclick') || pointer)) continue;
          if (el.tabIndex >= 0 && el.hasAttribute('tabindex')) continue;
          clickableNotFocusable.push({ element: describe(el), role: el.getAttribute('role') || null, text: (el.getAttribute('aria-label') || el.innerText || '').trim().slice(0, 40), why: el.hasAttribute('onclick') ? 'onclick' : 'cursor:pointer' });
        }
        const positiveTabindex = [...document.querySelectorAll('[tabindex]')].filter(el => Number(el.getAttribute('tabindex')) > 0).map(el => `${describe(el)} tabindex=${el.getAttribute('tabindex')}`);
        const liveRegions = [...document.querySelectorAll('[aria-live], [role=status], [role=alert], [role=log], output')].map(describe);
        // Accessibility statement links (Israel, regulation 35ה): by text or address.
        const statementLinks = [...document.querySelectorAll('a[href]')].filter(a => {
          const text = ((a.getAttribute('aria-label') || '') + ' ' + (a.innerText || '')).trim();
          return /הצהרת\s*נגישות|נגישות|accessibility/i.test(text) || /accessib|negishut|%D7%A0%D7%92%D7%99%D7%A9%D7%95%D7%AA/i.test(a.getAttribute('href'));
        }).map(a => ({ text: ((a.getAttribute('aria-label') || a.innerText || '').trim().replace(/\s+/g, ' ')).slice(0, 60), href: a.href, visible: isVisible(a), inFooterOrHeader: !!a.closest('footer, header, [role=contentinfo], [role=banner]') })).slice(0, 10);
        return {
          page: { lang: lang || null, langValid: /^[a-zA-Z]{2,3}(-[a-zA-Z0-9]{2,8})*$/.test(lang), dir: html.getAttribute('dir') || getComputedStyle(html).direction, rtlLanguage: rtlLangs.includes(base), bodyTextScript: bodyScript, title: document.title, viewportMeta: vp, zoomBlocked: /user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1(\.0*)?\b/.test(vp) },
          wrongLanguage, statementLinks, clickableNotFocusable: clickableNotFocusable.slice(0, 40), smallTargets: smallTargets.slice(0, 40), positiveTabindex, liveRegions,
        };
      }));
      if (res.page.rtlLanguage && res.page.dir !== 'rtl') res.page.warning = 'RTL language without dir="rtl"';
      if (!res.page.rtlLanguage && ['hebrew', 'arabic'].includes(res.page.bodyTextScript) && res.page.dir !== 'rtl') res.page.warning = 'Page text is right-to-left but the page is not dir="rtl" (and lang may be wrong)';

      // --- text spacing (1.4.12): clipped text that was not clipped before ---
      const before = new Set(await page.evaluate(clippedText));
      await page.addStyleTag({ content: SPACING_CSS });
      await page.waitForTimeout(200);
      res.textSpacingClipped = (await page.evaluate(clippedText)).filter(x => !before.has(x)).slice(0, 25);

      // --- keyboard walk ---
      await open(page, url);
      res.keyboard = await page.evaluate(() => {
        const sel = 'a[href], button, input:not([type=hidden]), select, textarea, summary, iframe, [tabindex], [contenteditable=""], [contenteditable=true], audio[controls], video[controls]';
        const vis = el => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && !el.closest('[inert]'); };
        const all = [...document.querySelectorAll(sel)].filter(el => !el.disabled && el.getAttribute('tabindex') !== '-1' && vis(el));
        const sig = el => { const s = getComputedStyle(el), a = getComputedStyle(el, '::after'), b = getComputedStyle(el, '::before');
          return [s.outlineStyle, s.outlineWidth, s.outlineColor, s.boxShadow, s.borderColor, s.borderWidth, s.backgroundColor, s.color, s.textDecorationLine, a.boxShadow, a.outlineStyle, a.backgroundColor, b.boxShadow, b.outlineStyle, b.backgroundColor].join('|'); };
        window.__a11yIdx = new Map(all.map((el, i) => [el, i]));
        window.__a11ySig = new Map(all.map(el => [el, sig(el)]));
        window.__a11yCount = all.length;
        return { focusableCount: all.length };
      });
      const steps = [];
      await page.evaluate(() => { document.activeElement && document.activeElement.blur(); window.scrollTo(0, 0); });
      for (let i = 0; i < maxTabs; i++) {
        await page.keyboard.press('Tab');
        await page.waitForTimeout(40);
        const s = await page.evaluate(() => {
          const el = document.activeElement;
          if (!el || el === document.body || el === document.documentElement) return { body: true };
          const describe = e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '');
          const s = getComputedStyle(el), a = getComputedStyle(el, '::after'), b = getComputedStyle(el, '::before');
          const now = [s.outlineStyle, s.outlineWidth, s.outlineColor, s.boxShadow, s.borderColor, s.borderWidth, s.backgroundColor, s.color, s.textDecorationLine, a.boxShadow, a.outlineStyle, a.backgroundColor, b.boxShadow, b.outlineStyle, b.backgroundColor].join('|');
          const before = window.__a11ySig.get(el);
          const r = el.getBoundingClientRect();
          // Focus on something a sighted user can't see: closed menu, off-canvas drawer, hidden slide, aria-hidden content.
          // (A skip link that appears on focus is fine: this is measured while it has focus.)
          const hiddenWhy = (() => {
            if (el.closest('[aria-hidden="true"]')) return 'inside aria-hidden="true"';
            if (r.width < 2 || r.height < 2) return 'zero size';
            for (let n = el; n && n !== document.documentElement; n = n.parentElement) {
              const c = getComputedStyle(n);
              if (c.visibility === 'hidden') return 'visibility: hidden';
              if (Number(c.opacity) === 0) return 'opacity: 0' + (n !== el ? ' on ' + describe(n) : '');
            }
            // The browser scrolls a focused element into view; if it is still outside the window, nobody can see it.
            if (r.right <= 0 || r.left >= innerWidth || r.bottom <= 0 || r.top >= innerHeight) return 'off-screen';
            return null;
          })();
          // 2.4.11: is any part of the element visible, or is it fully under other content?
          const pts = [[r.left + r.width / 2, r.top + r.height / 2], [r.left + 2, r.top + 2], [r.right - 2, r.top + 2], [r.left + 2, r.bottom - 2], [r.right - 2, r.bottom - 2]];
          const hits = pts.map(([x, y]) => (x >= 0 && y >= 0 && x < innerWidth && y < innerHeight) ? document.elementFromPoint(x, y) : null);
          // Ignore transparent layers on top (opacity 0 / visibility hidden): they don't hide anything.
          const seen = h => { for (let n = h; n; n = n.parentElement) { const c = getComputedStyle(n); if (Number(c.opacity) === 0 || c.visibility === 'hidden') return false; } return true; };
          const visiblePart = hits.some(h => h && (h === el || el.contains(h) || h.contains(el) || !seen(h)));
          const cover = hits.find(h => h && !(h === el || el.contains(h) || h.contains(el)) && seen(h));
          const coverFixed = cover && (() => { for (let n = cover; n; n = n.parentElement) { const p = getComputedStyle(n).position; if (p === 'fixed' || p === 'sticky') return describe(n); } return null; })();
          return {
            element: describe(el), index: window.__a11yIdx.has(el) ? window.__a11yIdx.get(el) : null,
            name: (el.getAttribute('aria-label') || el.innerText || el.value || el.getAttribute('title') || el.getAttribute('alt') || '').trim().replace(/\s+/g, ' ').slice(0, 50),
            role: el.getAttribute('role') || el.tagName.toLowerCase(),
            focusStyleChanged: before === undefined ? null : before !== now,
            focusVisibleMatches: (() => { try { return el.matches(':focus-visible'); } catch (_) { return null; } })(),
            hidden: hiddenWhy,
            obscured: !hiddenWhy && !visiblePart, obscuredBy: !hiddenWhy && !visiblePart ? (coverFixed || (cover ? describe(cover) : 'off-screen')) : null,
            top: Math.round(r.top), left: Math.round(r.left),
          };
        });
        steps.push(s);
        const n = steps.length;
        // Back at the start (wrapped through the address bar) -> one full cycle done.
        if (n > 1 && !s.body && s.element === steps[0].element && s.index === steps[0].index) { steps.pop(); break; }
        if (s.body && n > 1) break;
        // Same element 3 times in a row: focus is stuck.
        if (n >= 3 && steps.slice(-3).every(x => !x.body && x.element === s.element && x.index === s.index)) { s.trap = true; break; }
      }
      const reached = new Set(steps.filter(s => s.index !== null && s.index !== undefined).map(s => s.index));
      const kb = res.keyboard;
      kb.tabStops = steps.filter(s => !s.body).length;
      kb.order = steps.filter(s => !s.body).map(s => `${s.element}${s.name ? ' "' + s.name + '"' : ''}`);
      kb.trapSuspected = steps.some(s => s.trap) ? steps.find(s => s.trap).element : (steps.length >= maxTabs ? `stopped after ${maxTabs} tabs without completing a cycle: check for a trap or raise --max-tabs` : null);
      kb.noVisibleFocusChange = steps.filter(s => s.focusStyleChanged === false).map(s => `${s.element}${s.name ? ' "' + s.name + '"' : ''}`);
      kb.obscured = steps.filter(s => s.obscured).map(s => `${s.element} under ${s.obscuredBy}`);
      kb.hiddenFocusable = steps.filter(s => s.hidden).map(s => `${s.element}${s.name ? ' "' + s.name + '"' : ''}: ${s.hidden}`);
      // Order jumps: DOM index going backwards (could be fine for modals/skip links; look at them).
      kb.orderJumpsBack = steps.filter((s, i) => i > 0 && s.index !== null && steps[i - 1].index !== null && s.index < steps[i - 1].index).map(s => s.element);
      kb.notReached = await page.evaluate(r => { const out = []; for (const [el, i] of window.__a11yIdx) if (!r.includes(i)) out.push(el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + ' "' + ((el.getAttribute('aria-label') || el.innerText || '').trim().slice(0, 40)) + '"'); return out.slice(0, 30); }, [...reached]);
      if (kb.trapSuspected) kb.notReached = ['(walk ended early; list not reliable)'];

      // --- toggle states (opt-in): does aria-expanded / aria-pressed change when the button is pressed? ---
      if (o['toggle-states']) {
        await open(page, url);
        const findToggles = () => {
          const describe = e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '');
          const risky = /delete|remove|logout|log out|sign out|buy|pay|send|submit|מחק|הסר|התנתק|שלח|קנה|שלם|حذف|إرسال/i;
          return [...document.querySelectorAll('[aria-expanded], [aria-pressed]')].map((el, i) => {
            const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
            const name = (el.getAttribute('aria-label') || el.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 40);
            const isButton = el.tagName === 'BUTTON' || el.getAttribute('role') === 'button' || el.tagName === 'SUMMARY';
            const submits = el.tagName === 'BUTTON' && (el.getAttribute('type') || (el.form ? 'submit' : 'button')) === 'submit';
            const ok = isButton && !submits && !el.closest('a[href]') && !risky.test(name) && r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && !el.disabled;
            return ok ? { i, element: describe(el), name, attribute: el.hasAttribute('aria-expanded') ? 'aria-expanded' : 'aria-pressed' } : null;
          }).filter(Boolean).slice(0, 20);
        };
        const toggles = await page.evaluate(findToggles);
        res.toggleStates = [];
        for (const t of toggles) {
          await open(page, url);
          const startUrl = page.url();
          const h = (await page.$$('[aria-expanded], [aria-pressed]'))[t.i];
          if (!h) continue;
          const before = await h.getAttribute(t.attribute);
          await h.focus();
          await page.keyboard.press('Enter');
          await page.waitForTimeout(250);
          if (page.url() !== startUrl) { res.toggleStates.push({ ...t, before, after: null, changed: null, note: 'Enter navigated away; check by hand' }); continue; }
          const after = await h.getAttribute(t.attribute).catch(() => null);
          res.toggleStates.push({ ...t, before, after, changed: before !== after });
        }
        // Unchanged means one of two bugs: the state attribute is never updated, or Enter does nothing (no key handler).
        res.toggleStatesUnchanged = res.toggleStates.filter(t => t.changed === false).map(t => `${t.element} "${t.name}" ${t.attribute} stayed "${t.before}" after Enter`);
      }
      await ctx.close();

      // --- reflow at 320x256 and 200% zoom (640 wide) ---
      for (const [key, vp] of [['reflow320', { width: 320, height: 256 }], ['zoom200', { width: 640, height: 400 }]]) {
        const c = await browser.newContext(contextOptions(o, { viewport: vp }));
        const p = await c.newPage();
        await open(p, url);
        res[key] = await p.evaluate(overflowCheck);
        await c.close();
      }
    } catch (e) {
      res.error = e.message.split('\n')[0];
      console.error(`FAILED ${url}: ${res.error}`);
    }
    results.push(res);
    // short summary per page
    if (!res.error) {
      const k = res.keyboard;
      console.log(`\n${url}`);
      console.log(`  lang=${res.page.lang} dir=${res.page.dir} title="${res.page.title}"${res.page.zoomBlocked ? '  ZOOM BLOCKED' : ''}${res.page.warning ? '  ' + res.page.warning : ''}`);
      console.log(`  accessibility statement links: ${res.statementLinks.length ? res.statementLinks.map(l => '"' + l.text + '"').join(', ') : 'none'}`);
      console.log(`  wrong-language texts: ${res.wrongLanguage.length}  clickable but not focusable: ${res.clickableNotFocusable.length}  small targets: ${res.smallTargets.length}  positive tabindex: ${res.positiveTabindex.length}`);
      console.log(`  reflow 320px: ${res.reflow320.horizontalScroll ? 'HORIZONTAL SCROLL' : 'ok'}  zoom 200%: ${res.zoom200.horizontalScroll ? 'HORIZONTAL SCROLL' : 'ok'}  text spacing clipped: ${res.textSpacingClipped.length}`);
      console.log(`  keyboard: ${k.tabStops}/${k.focusableCount} stops, no visible focus: ${k.noVisibleFocusChange.length}, obscured: ${k.obscured.length}, hidden but focusable: ${k.hiddenFocusable.length}, not reached: ${k.notReached.length}${k.trapSuspected ? ', TRAP? ' + k.trapSuspected : ''}`);
      if (res.toggleStates) console.log(`  toggles: ${res.toggleStates.length} pressed, state unchanged: ${res.toggleStatesUnchanged.length}`);
    }
  }
  await browser.close();
  writeJson(o.out, { date: new Date().toISOString(), results });
  console.error(`\nSaved ${o.out}`);
})().catch(e => { console.error(e); process.exit(1); });
