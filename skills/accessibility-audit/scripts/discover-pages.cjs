#!/usr/bin/env node
// Find the pages of a running site by following same-origin links from a start URL.
// Usage: node discover-pages.cjs http://localhost:3000/ [--max 30] [--out pages.txt]
// All scripts also take --storage-state auth.json (saved login) and --ignore-https-errors (self-signed dev certs).
// Prints one URL per line. Review the list: drop duplicates of the same template and add
// pages that no link reaches (login, error, form steps).
const { load, args, open, contextOptions } = require('./_lib.cjs');
const fs = require('node:fs');
const { chromium } = load('playwright');

(async () => {
  const o = args();
  const start = o._[0];
  if (!start) { console.error('Usage: node discover-pages.cjs <start-url> [--max 30] [--out pages.txt]'); process.exit(1); }
  const max = Number(o.max || 30);
  const origin = new URL(start).origin;
  const seen = new Set(), queue = [start], found = [];
  const browser = await chromium.launch();
  const page = await browser.newPage(contextOptions(o));
  while (queue.length && found.length < max) {
    const url = queue.shift();
    const key = url.split('#')[0];
    if (seen.has(key)) continue;
    seen.add(key);
    try { await open(page, key, { waitMs: 200 }); } catch (e) { console.error(`skip ${key}: ${e.message.split('\n')[0]}`); continue; }
    found.push(key);
    const links = await page.$$eval('a[href]', as => as.map(a => a.href));
    for (const l of links) {
      try {
        const u = new URL(l);
        if (u.origin !== origin || /\.(pdf|zip|png|jpe?g|gif|svg|webp|mp4|mp3|docx?|xlsx?)$/i.test(u.pathname)) continue;
        u.hash = '';
        u.pathname = u.pathname.replace(/\/index\.html?$/i, '/');
        if (!seen.has(u.href)) queue.push(u.href);
      } catch (_) { /* mailto:, tel:, javascript: */ }
    }
  }
  await browser.close();
  const text = found.join('\n') + '\n';
  if (o.out) fs.writeFileSync(o.out, text);
  process.stdout.write(text);
})().catch(e => { console.error(e); process.exit(1); });
