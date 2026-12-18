// Shared helpers for the accessibility-audit scripts. CommonJS so it runs with plain `node`.
const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');

// Load a package from the current directory first (where the user ran `npm i`), then from
// the script's own location and NODE_PATH.
function load(name) {
  const tries = [
    () => createRequire(path.join(process.cwd(), 'noop.js'))(name),
    () => require(name),
  ];
  for (const t of tries) { try { return t(); } catch (_) { /* try next */ } }
  console.error(`Cannot find "${name}". Install it in a11y-audit/.tools (see Setup in SKILL.md):  npm i ${name}`);
  process.exit(2);
}

function axeSource() {
  const tries = [
    () => createRequire(path.join(process.cwd(), 'noop.js')).resolve('axe-core/axe.min.js'),
    () => require.resolve('axe-core/axe.min.js'),
  ];
  for (const t of tries) { try { return fs.readFileSync(t(), 'utf8'); } catch (_) { /* next */ } }
  console.error('Cannot find "axe-core". Install it in a11y-audit/.tools (see Setup in SKILL.md):  npm i axe-core');
  process.exit(2);
}

// Parse `--key value` / `--flag` options; everything else is a positional argument.
// URLs can also come from --urls-file (one per line, # for comments).
// Flags that never take a value, so the URL after them is not read as their value.
const BOOLEAN_FLAGS = new Set(['ignore-https-errors', 'best-practice', 'toggle-states']);

function args(argv = process.argv.slice(2)) {
  const opts = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (BOOLEAN_FLAGS.has(key) || next === undefined || next.startsWith('--')) opts[key] = true;
      else { opts[key] = next; i++; }
    } else opts._.push(a);
  }
  if (opts['urls-file']) {
    const lines = fs.readFileSync(opts['urls-file'], 'utf8').split('\n')
      .map(l => l.trim()).filter(l => l && !l.startsWith('#'));
    opts._.push(...lines);
  }
  return opts;
}

// Turn a URL into a file-name-safe slug: http://localhost:3000/he/about?x=1 -> he_about_x-1
function slug(url) {
  const u = new URL(url);
  const s = (u.pathname + (u.search ? '_' + u.search.slice(1) : '')).replace(/^\/+|\/+$/g, '');
  return (s || 'home').replace(/[^a-zA-Z0-9\u0590-\u05FF\u0600-\u06FF-]+/g, '_').replace(/=/g, '-').slice(0, 80);
}

const VIEWPORTS = {
  desktop: { width: 1280, height: 800 },
  mobile: { width: 390, height: 844 },
};

// CSS that makes screenshots stable: no animations, transitions, carets or smooth scrolling.
const STABLE_CSS = `*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important;scroll-behavior:auto!important}`;

async function open(page, url, { waitMs = 500 } = {}) {
  await page.goto(url, { waitUntil: 'load', timeout: 60000 });
  try { await page.waitForLoadState('networkidle', { timeout: 10000 }); } catch (_) { /* long-polling apps never go idle */ }
  await page.waitForTimeout(waitMs);
}

// Browser context options shared by all scripts. --storage-state <file> reuses a saved login
// (cookies + localStorage), made once with e.g.: npx playwright codegen --save-storage=auth.json <login-url>
function contextOptions(o, extra = {}) {
  const opts = { ...extra };
  if (o['storage-state']) opts.storageState = o['storage-state'];
  if (o['ignore-https-errors']) opts.ignoreHTTPSErrors = true;
  return opts;
}

function writeJson(file, data) {
  fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

module.exports = { load, axeSource, args, slug, VIEWPORTS, STABLE_CSS, open, writeJson, contextOptions };
