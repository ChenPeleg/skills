#!/usr/bin/env node
// Compare two folders of screenshots (from capture.cjs) pixel by pixel, in the browser, with no
// extra packages. Writes a diff image for each changed screenshot (changed pixels in red).
// Usage: node compare.cjs <before-dir> <after-dir> [--out a11y/diff] [--fail-over 0.5]
// --fail-over: percent of changed pixels above which a screenshot is reported as CHANGED (default 0.5).
// Exit code 1 if any screenshot changed or is missing, so it can gate a fix round.
const { load, args, writeJson } = require('./_lib.cjs');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = load('playwright');

(async () => {
  const o = args();
  const [before, after] = o._;
  if (!before || !after) { console.error('Usage: node compare.cjs <before-dir> <after-dir> [--out <diff-dir>] [--fail-over 0.5]'); process.exit(1); }
  const out = o.out || path.join(path.dirname(path.resolve(after)), 'diff');
  const failOver = Number(o['fail-over'] ?? 0.5);
  fs.mkdirSync(out, { recursive: true });
  const files = fs.readdirSync(before).filter(f => f.endsWith('.png'));
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const results = [];
  for (const f of files) {
    const b = path.join(before, f), a = path.join(after, f);
    if (!fs.existsSync(a)) { results.push({ file: f, status: 'MISSING' }); continue; }
    const r = await page.evaluate(async ([bUrl, aUrl]) => {
      const img = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
      const [ib, ia] = await Promise.all([img(bUrl), img(aUrl)]);
      const w = Math.max(ib.width, ia.width), h = Math.max(ib.height, ia.height);
      const data = i => { const c = new OffscreenCanvas(w, h); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(i, 0, 0); return x.getImageData(0, 0, w, h).data; };
      const db = data(ib), da = data(ia);
      const c = new OffscreenCanvas(w, h), x = c.getContext('2d'), d = x.createImageData(w, h);
      let changed = 0;
      for (let p = 0; p < db.length; p += 4) {
        const diff = Math.abs(db[p] - da[p]) + Math.abs(db[p + 1] - da[p + 1]) + Math.abs(db[p + 2] - da[p + 2]);
        if (diff > 30) { changed++; d.data[p] = 255; d.data[p + 1] = 0; d.data[p + 2] = 0; d.data[p + 3] = 255; }
        else { const g = (db[p] + db[p + 1] + db[p + 2]) / 3; d.data[p] = d.data[p + 1] = d.data[p + 2] = 200 + g / 5; d.data[p + 3] = 255; }
      }
      x.putImageData(d, 0, 0);
      const blob = await c.convertToBlob({ type: 'image/png' });
      const buf = new Uint8Array(await blob.arrayBuffer());
      let bin = ''; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
      return { before: [ib.width, ib.height], after: [ia.width, ia.height], percent: (100 * changed) / (w * h), png: btoa(bin) };
    }, ['data:image/png;base64,' + fs.readFileSync(b).toString('base64'), 'data:image/png;base64,' + fs.readFileSync(a).toString('base64')]);
    const sizeChanged = r.before.join('x') !== r.after.join('x');
    const status = r.percent > failOver || sizeChanged ? 'CHANGED' : 'SAME';
    const entry = { file: f, status, changedPercent: Number(r.percent.toFixed(3)), sizeBefore: r.before.join('x'), sizeAfter: r.after.join('x') };
    if (status === 'CHANGED') { entry.diff = path.join(out, f.replace(/\.png$/, '.diff.png')); fs.writeFileSync(entry.diff, Buffer.from(r.png, 'base64')); }
    results.push(entry);
  }
  await browser.close();
  writeJson(path.join(out, 'compare.json'), results);
  for (const r of results) console.log([r.status.padEnd(7), r.file, r.changedPercent !== undefined ? `${r.changedPercent}%` : '', r.sizeBefore && r.sizeBefore !== r.sizeAfter ? `size ${r.sizeBefore} -> ${r.sizeAfter}` : ''].join('  ').trimEnd());
  process.exit(results.some(r => r.status !== 'SAME') ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
