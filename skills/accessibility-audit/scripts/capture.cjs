#!/usr/bin/env node
// Take full-page screenshots of each URL at desktop and mobile sizes, for the baseline and
// for the regression check after fixes. Animations are turned off so runs compare cleanly.
// Usage: node capture.cjs --out a11y/baseline/screens [--viewports desktop,mobile] [--color-scheme dark] url... | --urls-file pages.txt
// All scripts also take --storage-state auth.json (saved login) and --ignore-https-errors (self-signed dev certs).
const { load, args, slug, VIEWPORTS, STABLE_CSS, open, writeJson, contextOptions } = require('./_lib.cjs');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = load('playwright');

(async () => {
  const o = args();
  if (!o.out || !o._.length) { console.error('Usage: node capture.cjs --out <dir> [--viewports desktop,mobile] [--color-scheme light|dark] <url...> | --urls-file <file>'); process.exit(1); }
  fs.mkdirSync(o.out, { recursive: true });
  const names = String(o.viewports || 'desktop,mobile').split(',');
  const scheme = o['color-scheme'] || 'light';
  const browser = await chromium.launch();
  const index = [];
  for (const name of names) {
    const ctx = await browser.newContext(contextOptions(o, { viewport: VIEWPORTS[name], deviceScaleFactor: 1, reducedMotion: 'reduce', colorScheme: scheme }));
    const page = await ctx.newPage();
    for (const url of o._) {
      const file = path.join(o.out, `${slug(url)}.${name}${scheme === 'dark' ? '.dark' : ''}.png`);
      try {
        await open(page, url);
        await page.addStyleTag({ content: STABLE_CSS });
        await page.waitForTimeout(200);
        await page.screenshot({ path: file, fullPage: true });
        index.push({ url, viewport: name, colorScheme: scheme, file: path.basename(file) });
        console.log(`saved ${file}`);
      } catch (e) {
        index.push({ url, viewport: name, colorScheme: scheme, error: e.message.split('\n')[0] });
        console.error(`FAILED ${url} (${name}): ${e.message.split('\n')[0]}`);
      }
    }
    await ctx.close();
  }
  await browser.close();
  writeJson(path.join(o.out, 'index.json'), index);
})().catch(e => { console.error(e); process.exit(1); });
