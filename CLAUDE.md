# CLAUDE.md

## Git workflow

Most work is merged without a pull request. When one is needed, a bot opens it, not you (see [`.github/workflows/claude-open-pr.yml`](.github/workflows/claude-open-pr.yml)): it opens a PR for every pushed branch named `claude/pr-<short-topic>`, and ignores other `claude/` branches.

**Default, no PR:** work on a branch named `claude/<short-topic>`. When the work is done and the checks pass, merge it into the default branch yourself and push. If a check fails or the merge conflicts in a way you are not sure about, stop and tell the user.

**Ask for a PR instead of merging** when any of these holds:

- The user asked for a PR or wants to review the change.
- It touches security, permissions, secrets, CI workflows, or deletes or migrates data.
- It breaks existing behavior others rely on, or you made a significant choice you are not sure about.

To get the PR, push the work to `claude/pr-<short-topic>` (from another branch: `git push origin HEAD:refs/heads/claude/pr-<short-topic>`), push later changes there too, and do not merge it yourself. Tell the user why it needs review.

- The branch's first commit becomes the PR: its subject is the title and its body the description, so make it a clear one.
- Do **not** open a PR yourself: no `gh pr create`, no GitHub MCP `create_pull_request`, no "Create PR" button.
- To change the PR title or description after it is open, ask the user, or edit it only if they ask you to.

Checks in this repo: `claude plugin validate .`. The skill validation in `publish-skills.yml` runs only on PRs, so run this one before merging without a PR.
