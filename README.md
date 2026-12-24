# Skills

A small, hand-picked collection of agent skills I use and find worth sharing.

Each skill lives in its own folder under [`skills/`](skills) as a `SKILL.md` file, following the [Agent Skills](https://agentskills.io) format.

## Skills

| Skill | What it does |
| --- | --- |
| [accessibility-audit](skills/accessibility-audit/SKILL.md) | Audits a site for WCAG 2.2 Level A and AA in two phases: a static code audit, fixes checked against a baseline of screenshots and tests, then a browser audit with Playwright and axe-core. Helps get old apps running, grades findings from Severe to Minimal with a Lighthouse-style score, writes fix lists an agent can work through, and checks that ARIA labels and alt text are in the page's language (e.g. Hebrew) and that semantic HTML is used before ARIA. |
| [claude-bot-prs](skills/claude-bot-prs/SKILL.md) | Has Claude Code sessions push a `claude/pr-<topic>` branch when you should review a change, and a workflow open the PR as a GitHub App bot, so Claude's PRs are not authored by your own account. |
| [concatenated-component-tree](skills/concatenated-component-tree/SKILL.md) | Structures a complex feature's components as a flat folder where each file name is its parent's name plus one segment, so the file list reads as the component tree. |
| [claude-code-lean-statusline](skills/claude-code-lean-statusline/SKILL.md) | A lean, one-line Claude Code status line with pie icons for usage, plus a bundled Nerd Font and Windows setup steps. |
| [codex-lean-statusline](skills/codex-lean-statusline/SKILL.md) | Shows the model, Git branch, context used, and five-hour and weekly limits in the native Codex CLI footer. |
| [pr-digest](skills/pr-digest/SKILL.md) | Sums up all your recent pull requests across every repo, whichever agent opened them: a short summary per repo, the open issues worth checking after reading the diffs, each with a suggested step and a link that starts a Claude session, then one sentence per PR. Can also publish a basic review result per merged PR. Fits a scheduled run every few days. |
| [repo-plans](skills/repo-plans/SKILL.md) | Conventions for plan files kept in a repo: folder, numbering, what a plan contains, status that lets another session continue, and archiving finished plans. |
| [where-to-put-skills](skills/where-to-put-skills/SKILL.md) | Sets up one shared place for a repo's agent skills (`.agents/skills/`), listed in `AGENTS.md`, with pointer files for Claude Code and a line for Copilot, so every agent reads the same files. |

## Install

With the [GitHub CLI](https://cli.github.com) (v2.90.0 or later):

```bash
gh skill install ChenPeleg/skills concatenated-component-tree
```

Or copy a skill's folder into your project's `.claude/skills/` directory (or `~/.claude/skills/` to use it everywhere):

```bash
cp -r skills/concatenated-component-tree ~/.claude/skills/
```

### Optional: install all skills as a Claude Code plugin

This repo is also a Claude Code plugin marketplace (`chenpeleg-skills`) with one plugin (`chen-skills`) that holds every skill. Installing it gives you all the skills on any machine, and updates come with one command.

In Claude Code (2.1.275 or later):

```
/plugin install chen-skills --marketplace ChenPeleg/skills
```

On older versions, use two steps:

```
/plugin marketplace add ChenPeleg/skills
/plugin install chen-skills@chenpeleg-skills
```

**Only the accessibility audit.** The same marketplace has a second plugin, `accessibility-audit`, that holds just that skill:

```
/plugin install accessibility-audit --marketplace ChenPeleg/skills
```

or `/plugin install accessibility-audit@chenpeleg-skills` after adding the marketplace. Install one plugin or the other, not both, or the skill loads twice.

Inside the plugin, skills are prefixed with the plugin name, for example `chen-skills:where-to-put-skills`. If you also copied a skill into `~/.claude/skills/`, remove that copy so you don't load it twice.

**Getting updates.** New versions are picked up when the version in [`.claude-plugin/plugin.json`](.claude-plugin/plugin.json) changes. To update:

```
/plugin marketplace update chenpeleg-skills
/reload-plugins
```

Or turn on auto-update for this marketplace in `/plugin` → Marketplaces, and Claude Code will check for a new version when it starts.

### Publishing changes (for maintainers and forks)

The repo has a project skill, [`publish-plugin`](.claude/skills/publish-plugin/SKILL.md), that releases a change to the plugin. It lives in `.claude/skills/`, outside `skills/`, so it isn't shipped in the plugin. After editing a skill, open Claude Code in this repo and run `/publish-plugin` (or say "publish the plugin"). It:

1. Checks what changed under `skills/` and `.claude-plugin/`.
2. Updates the skills table in this README if a skill was added, removed or renamed.
3. Bumps `version` in `.claude-plugin/plugin.json`: patch for fixes, minor for a new skill, major for a removed or renamed skill. Installed copies are cached by version, so without a bump nobody gets the change.
4. Runs `claude plugin validate .`.
5. Commits only the intended files and pushes. It never force-pushes.
6. Runs `claude plugin marketplace update chenpeleg-skills` and `claude plugin update chen-skills@chenpeleg-skills` to update the copy on this machine.
7. Reminds you to run `/reload-plugins` in any open session.

If you fork the repo, change the marketplace and plugin names in [`.claude-plugin/`](.claude-plugin) and in the commands above to your own.

## License

[MIT](LICENSE)
