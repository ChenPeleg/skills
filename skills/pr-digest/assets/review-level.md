# What the `claude-review` check means

You probably got here from a `claude-review` status on a pull request. Claude read the PR's changes automatically, usually after it was merged. It is a **basic check, not a full code review**.

## What it looks for

Only problems serious enough to act on:

- clear security holes: missing permission checks, exposed secrets, injection
- data loss or corruption
- likely bugs that would break a main flow in production
- tests removed or loosened just to pass

## What it does not do

- No nitpicking: style, naming, formatting and small improvements are left out.
- It does not run the code or the tests.
- It is not a security audit, and does not check architecture, performance or product decisions in depth.
- It does not replace a review by a person.

## How to read the result

| Status | Meaning |
| --- | --- |
| ✅ success | No critical issue was found at this level of checking. It does **not** mean that the code has no bugs or security problems. |
| ❌ failure | At least one critical issue was found, and a comment on the PR describes it. It may be a mistake, so check it before acting on it. |

The status covers the PR's changes as they were when the check ran.
