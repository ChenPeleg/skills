# CLAUDE.md

## Git workflow

Every change goes through a pull request, so the user can follow what was done. Unless the user says otherwise, you open it and merge it yourself. Never push straight to the default branch.

**Default, open and merge:** work on a branch named `claude/<short-topic>` and push it. When the work is done, open a PR with a clear title and a description of what changed and why, wait for its checks to pass, merge it, and give the user the link. If a check fails and you cannot fix it, or the merge conflicts in a way you are not sure about, leave the PR open and tell the user.

**Leave it for the user to review** when any of these holds, unless the user told you to merge it:

- The user wants to review the change.
- It touches security, permissions, secrets, CI workflows, or deletes or migrates data.
- It breaks existing behavior others rely on, or you made a significant choice you are not sure about.

For these, push to a branch named `claude/pr-<short-topic>` instead (from another branch: `git push origin HEAD:refs/heads/claude/pr-<short-topic>`). A bot opens the PR and requests the user's review (see [`.github/workflows/claude-open-pr.yml`](.github/workflows/claude-open-pr.yml)). Push later changes there too, do not merge it, and tell the user why it needs review.

- The branch's first commit becomes the PR: its subject is the title and its body the description, so make it a clear one.
- Do **not** open a PR for a `claude/pr-` branch yourself.
- To change the PR title or description after it is open, ask the user, or edit it only if they ask you to.

Checks in this repo: run `claude plugin validate .` before opening the PR; the skill validation in `publish-skills.yml` then runs on the PR.
