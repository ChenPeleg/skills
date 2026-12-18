#!/usr/bin/env node
// Run axe-core on each URL with the WCAG 2.0/2.1/2.2 Level A and AA rules.
// Usage: node axe-scan.cjs --out a11y/baseline/axe.json [--viewport desktop|mobile] [--best-practice] url... | --urls-file pages.txt
// All scripts also take --storage-state auth.json (saved login) and --ignore-https-errors (self-signed dev certs).
// Needs axe-core installed where you run it from (a11y-audit/.tools, see Setup in SKILL.md).
// Prints one line per failing element: url, impact, rule, WCAG criteria, selector, help.
// The JSON has, per page, the violations and the "incomplete" results (axe could not decide: check by hand).
const { load, axeSource, args, VIEWPORTS, open, writeJson, contextOptions } = require('./_lib.cjs');
const { chromium } = load('playwright');

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22a', 'wcag22aa'];

// axe tags like "wcag143" -> "1.4.3", "wcag1410" -> "1.4.10"
const criteria = tags => tags.filter(t => /^wcag\d{3,4}$/.test(t)).map(t => { const d = t.slice(4); return `${d[0]}.${d[1]}.${d.slice(2)}`; });

(async () => {
  const o = args();
  if (!o.out || !o._.length) { console.error('Usage: node axe-scan.cjs --out <file.json> [--viewport desktop|mobile] [--best-practice] <url...> | --urls-file <file>'); process.exit(1); }
  const source = axeSource();
  const tags = o['best-practice'] ? [...TAGS, 'best-practice'] : TAGS;
  const browser = await chromium.launch();
  const page = await browser.newPage(contextOptions(o, { viewport: VIEWPORTS[o.viewport || 'desktop'] }));
  const pages = [];
  for (const url of o._) {
    try {
      await open(page, url);
      await page.addScriptTag({ content: source });
      const r = await page.evaluate(t => window.axe.run(document, { runOnly: { type: 'tag', values: t }, resultTypes: ['violations', 'incomplete'] }), tags);
      const simplify = list => list.map(v => ({
        rule: v.id, impact: v.impact, criteria: criteria(v.tags), bestPractice: v.tags.includes('best-practice'), help: v.help, helpUrl: v.helpUrl,
        nodes: v.nodes.map(n => ({ target: n.target.join(' '), html: n.html.slice(0, 300), summary: n.failureSummary })),
      }));
      const entry = { url, axeVersion: r.testEngine.version, violations: simplify(r.violations), incomplete: simplify(r.incomplete) };
      pages.push(entry);
      for (const v of entry.violations) for (const n of v.nodes)
        console.log([url, v.impact, v.rule, v.criteria.join(' ') || (v.bestPractice ? 'best-practice' : ''), n.target, v.help].join('\t'));
    } catch (e) {
      pages.push({ url, error: e.message.split('\n')[0] });
      console.error(`FAILED ${url}: ${e.message.split('\n')[0]}`);
    }
  }
  await browser.close();
  const count = (k) => pages.reduce((s, p) => s + (p[k] || []).reduce((a, v) => a + v.nodes.length, 0), 0);
  writeJson(o.out, { date: new Date().toISOString(), tags, pages });
  console.error(`\n${pages.length} page(s), ${count('violations')} failing element(s), ${count('incomplete')} to check by hand. Saved ${o.out}`);
})().catch(e => { console.error(e); process.exit(1); });
