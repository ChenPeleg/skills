#!/usr/bin/env node
// Collects a person's pull requests for a digest. Read-only on GitHub.
//
//   node pr-digest.mjs list [--days 2 | --since <ISO time>] [--author <login>]...
//   node pr-digest.mjs diff <owner/repo> <number>... --out <dir>
//   node pr-digest.mjs link session <owner/repo> <prompt>
//   node pr-digest.mjs link issue <owner/repo> <title> <body>
//
// link prints a URL that opens a prefilled form; nothing starts until the user submits it.
// list needs only the search API (`gh api`). diff needs only git read access,
// so it works where the GitHub API is limited to some repositories.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

const run = (cmd, args) =>
  execFileSync(cmd, args, {
    encoding: 'utf8',
    maxBuffer: 512 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
  });

const fail = (message) => {
  console.error(message);
  process.exit(1);
};

function parse(argv) {
  const opts = { author: [], rest: [] };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (!arg.startsWith('--')) {
      opts.rest.push(arg);
      continue;
    }
    const key = arg.slice(2);
    if (!['days', 'since', 'author', 'out'].includes(key)) fail(`Unknown option ${arg}`);
    const value = argv[++i];
    if (value === undefined) fail(`${arg} needs a value`);
    if (key === 'author') opts.author.push(value);
    else opts[key] = value;
  }
  return opts;
}

function search(query) {
  const items = [];
  for (let page = 1; page <= 10; page++) {
    const result = JSON.parse(
      run('gh', ['api', '-X', 'GET', 'search/issues', '-f', `q=${query}`, '-F', 'per_page=100', '-F', `page=${page}`]),
    );
    items.push(...result.items);
    if (result.incomplete_results) console.error('Warning: GitHub returned incomplete results; the list may miss PRs.');
    if (result.items.length < 100) return items;
  }
  console.error('Warning: stopped at 1000 results, the search limit. Use a shorter period.');
  return items;
}

function list(opts) {
  const days = Number(opts.days ?? 2);
  if (!(days > 0)) fail('--days must be a positive number');
  const since = opts.since ? new Date(opts.since) : new Date(Date.now() - days * 86400_000);
  if (Number.isNaN(since.getTime())) fail(`Not a time: ${opts.since}`);
  const cutoff = since.toISOString().slice(0, 19) + 'Z';

  const me = run('gh', ['api', 'user', '--jq', '.login']).trim();
  const authors = opts.author.length ? opts.author : [me];
  // Several author: terms in one search are OR-ed.
  const found = search(`is:pr ${authors.map((a) => `author:${a}`).join(' ')} updated:>=${cutoff}`);
  // Copilot's coding agent authors its own PRs and assigns whoever asked for them.
  found.push(...search(`is:pr author:app/copilot-swe-agent assignee:${me} updated:>=${cutoff}`));

  // "updated" also matches a late comment or label, so keep only PRs that were
  // opened, merged or closed in the period.
  const inPeriod = (time) => time && new Date(time) >= since;
  const prs = [...new Map(found.map((pr) => [pr.html_url, pr])).values()].filter(
    (pr) => inPeriod(pr.created_at) || inPeriod(pr.closed_at),
  );

  const repos = new Map();
  for (const pr of prs) {
    const repo = pr.repository_url.split('/repos/')[1];
    if (!repos.has(repo)) repos.set(repo, []);
    repos.get(repo).push({
      number: pr.number,
      state: pr.pull_request.merged_at ? 'merged' : pr.state === 'open' ? (pr.draft ? 'draft' : 'open') : 'closed unmerged',
      title: pr.title,
      url: pr.html_url,
      author: pr.user.login,
      body: (pr.body ?? '').slice(0, 1200),
    });
  }
  const sorted = [...repos]
    .map(([repo, items]) => ({ repo, count: items.length, prs: items.sort((a, b) => a.number - b.number) }))
    .sort((a, b) => b.count - a.count);

  // Opened before the period and still open: easy to forget, since no later digest lists them.
  const stillOpen = [
    ...search(`is:pr is:open archived:false ${authors.map((a) => `author:${a}`).join(' ')} created:<${cutoff}`),
    ...search(`is:pr is:open archived:false author:app/copilot-swe-agent assignee:${me} created:<${cutoff}`),
  ];
  const waiting = [...new Map(stillOpen.map((pr) => [pr.html_url, pr])).values()]
    .map((pr) => ({
      repo: pr.repository_url.split('/repos/')[1],
      number: pr.number,
      state: pr.draft ? 'draft' : 'open',
      daysOpen: Math.floor((Date.now() - new Date(pr.created_at)) / 86400_000),
      title: pr.title,
      url: pr.html_url,
    }))
    .sort((a, b) => a.repo.localeCompare(b.repo) || a.number - b.number);

  console.log(JSON.stringify({ since: cutoff, authors, total: prs.length, repos: sorted, waiting }, null, 2));
}

// Left out of the diff text (still counted in the stat): nobody reviews these by eye.
const NOISE = ['*package-lock.json', '*pnpm-lock.yaml', '*yarn.lock', '*poetry.lock', '*uv.lock', '*Cargo.lock', '*.min.js', '*.min.css', '*.map', '*.svg', '*.snap'];

function diff(opts) {
  const [repo, ...numbers] = opts.rest;
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo ?? '') || !numbers.length || !numbers.every((n) => /^\d+$/.test(n)) || !opts.out)
    fail('Usage: diff <owner/repo> <number>... --out <dir>');
  const out = resolve(opts.out);
  const name = repo.replace('/', '__');
  const dir = join(out, `${name}.git`);
  mkdirSync(out, { recursive: true });
  if (!existsSync(dir)) run('git', ['init', '-q', '--bare', dir]);
  const git = (...args) => run('git', ['-C', dir, ...args]);

  // History without file contents; git downloads only the contents a diff needs.
  git('fetch', '-q', '--no-tags', '--filter=blob:none', `https://github.com/${repo}`,
    '+HEAD:refs/digest/base', ...numbers.map((n) => `+refs/pull/${n}/head:refs/digest/${n}`));

  for (const n of numbers) {
    const head = git('rev-parse', `refs/digest/${n}`).trim();
    // After a merge commit the head is already in the default branch, so compare
    // with that branch as it was just before the commit that brought the head in.
    let base = 'refs/digest/base';
    const firstParents = new Set(git('rev-list', '--first-parent', base).split('\n'));
    const path = git('rev-list', '--ancestry-path', `${head}..${base}`).trim().split('\n');
    const merge = path.filter((c) => firstParents.has(c)).pop();
    let from;
    if (firstParents.has(head)) {
      console.log(`\n## ${repo}#${n}: head is directly on the default branch (fast-forward); cannot tell where the PR starts. Commits:`);
      console.log(git('log', '--oneline', '-5', head));
      continue;
    }
    if (merge) base = `${merge}^1`;
    try {
      from = git('merge-base', base, head).trim();
    } catch {
      console.log(`\n## ${repo}#${n}: no common history with the default branch; not compared.`);
      continue;
    }
    const file = join(out, `${name}-${n}.diff`);
    writeFileSync(file, git('diff', from, head, '--', '.', ...NOISE.map((p) => `:(exclude)${p}`)));
    console.log(`\n## ${repo}#${n} -> ${file}`);
    console.log(git('diff', '--stat=120', from, head).trimEnd() || '(no changes)');
  }
}

function link([kind, repo, ...text]) {
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo ?? '') || text.length !== { session: 1, issue: 2 }[kind] || !text.every(Boolean))
    fail('Usage: link session <owner/repo> <prompt> | link issue <owner/repo> <title> <body>');
  const enc = encodeURIComponent;
  // Parentheses would end a Markdown link early, and encodeURIComponent leaves them as they are.
  const url =
    kind === 'session'
      ? `https://claude.ai/code?repositories=${enc(repo)}&prompt=${enc(text[0])}`
      : `https://github.com/${repo}/issues/new?title=${enc(text[0])}&body=${enc(text[1])}`;
  console.log(url.replace(/[()']/g, (c) => `%${c.charCodeAt(0).toString(16)}`));
}

const [command, ...argv] = process.argv.slice(2);
try {
  if (command === 'list') list(parse(argv));
  else if (command === 'diff') diff(parse(argv));
  else if (command === 'link') link(argv);
  else fail('Usage: pr-digest.mjs list|diff|link ... (see the top of this file)');
} catch (error) {
  fail(`${error.message}\n${error.stderr ?? ''}`);
}
