---
name: repo-plans
description: Conventions for plan files kept in a repo - where they go, how they are numbered and named, what each plan contains, how its status is tracked across sessions, and how finished plans are archived. Use when writing a plan into a repo, continuing or updating an existing plan, marking a plan as done, archiving plans, or setting up a plans folder.
license: MIT
---

# Plans in a repo

A plan is a Markdown file that an agent or a person can pick up and carry out, over several sessions if needed.

**The repo's own rules come first.** Before writing or changing a plan, look for rules in the README or overview file of its plans folder, in `AGENTS.md` and in `CLAUDE.md`, and look at how the existing plans are written. Use the rules below for whatever the repo doesn't settle.

## Folder

- Use the plans folder the repo already has: `plan`, `plans`, `_plan` or `_plans`. Don't rename it.
- If there is none, create `_plans/`.
- Every plans folder has an `archive/` subfolder for finished plans.

### Only plans in the root are carried out

Carry out only plans that sit directly in the plans folder. Anything in a subfolder, such as `archive/`, a spec folder or `future-plans/`, is not for execution, whatever its status says. You can read those files for background, but don't carry them out.

## File names

- `NN-short-name.md`: a two-digit number and a short kebab-case name, such as `02-audio-capture.md`. Sub-plans of a big plan are `NN.NN-short-name.md` (see [Master plans and sub-plans](#master-plans-and-sub-plans)).
- Take the number after the highest one in use, counting the archive and other subfolders too. A number is never reused.
- Supporting files, such as images, go in a subfolder named after the plan: `images/02-audio-capture/`.

## What a plan contains

```markdown
# 02 Audio capture

**Status:** In progress
**Resume at:** Step 2
**Notes:** anything the next session has to know

## Goal

What will be different when this is done, and why.

## Scope

What is included, and what is not.

## Steps

- [x] 1. First step
- [ ] 2. Second step
- [ ] 3. Third step

## Done when

- [ ] A check that shows the plan is finished, such as a test that passes or a screen that works.
```

Write it for a session that knows nothing about the conversation it came from: name the files, commands and decisions it needs. Leave out `Resume at` and `Notes` until there is something to say.

## Master plans and sub-plans

Split a plan that is too big for one session into a master plan and sub-plans that share its number. All of them sit directly in the plans folder:

```
04.00-new-checkout.md            master plan
04.01-payment-form.md            sub-plan
04.02-order-summary.md           sub-plan
04.03a-receipt-email.md          sub-plan 04.03, split in two
04.03b-receipt-pdf.md
```

**The master plan** has what all the sub-plans share: the goal and the end state, the scope, why the work is in this order, the rules and checks for every sub-plan, and a table of the sub-plans:

```markdown
| Plan | What | Status |
| --- | --- | --- |
| [04.01](04.01-payment-form.md) | Payment form | Done |
| [04.02](04.02-order-summary.md) | Order summary | Approved |
```

**A sub-plan** is a normal plan, sized for one session. It links to the master plan at the top, says which sub-plans have to be done first, and doesn't repeat the shared rules.

- To work on one, read the master plan first, then the sub-plan. Carry out one sub-plan at a time, in the order of the table, unless the master plan says otherwise. The master plan itself is not carried out.
- Approving the master plan approves the sub-plans in its table. Work outside the master plan's scope needs a new approval.
- When a sub-plan is done, update its own status and the master plan's table, in the same commit as the work.
- If a sub-plan turns out too big, split it with letters, and add the parts to the table.
- The master plan is done when all its sub-plans are done and its own "Done when" holds. Then archive the whole group together.

## Bugs found along the way

If the repo or the plan says what to do with bugs, do exactly that. Otherwise:

- A bug that is part of the plan's work is fixed in the plan.
- A bug that is not related to the plan gets its own file in the bugs folder, and is not fixed as part of the plan. Use the bugs folder the repo already has, or create `_bugs/` next to the plans folder.
- A bug file is written like a plan: `NN-short-name.md`, with the bugs folder's own numbering. It says when and in which plan the bug was found, what happens and what should happen, the cause if known, a suggested fix, its status, and checkboxes for the steps and for "Done when".
- The plan only links to the bug file. It doesn't describe the bug again.

## Links between plans and bugs

Plans and bugs refer to each other, so a reader can follow how the work is connected. Use relative links, and say in a few words what the connection is:

- A plan links to plans it depends on, continues or replaces, and to plans that touch the same code.
- A plan links to the bugs found while working on it: `Found: [bug 07](../_bugs/07-total-is-wrong.md), the total ignores discounts.`
- A bug links to the plan it was found in, and to the plan that fixes it.

When a link says that one plan replaced or continues another, add the link in both files.

## Status

| Status | Meaning |
| --- | --- |
| `Draft` | Still being written, or waiting for the user's approval. Don't start it. |
| `Approved` | The user agreed to it. Ready to start, if it is in the root of the plans folder. |
| `In progress` | Started and not finished. `Resume at` says where to continue. |
| `Done` | Everything under "Done when" holds. |

- Only the user approves a plan.
- After each step, tick its checkbox and update `Status` and `Resume at`, in the same commit as the work. Another session may continue from there.

## Index

The plans folder has a `README.md` with a table of the current plans:

```markdown
| # | Plan | Status | Summary |
| --- | --- | --- | --- |
| 02 | [Audio capture](02-audio-capture.md) | In progress | Record from the microphone and show the level |
```

A master plan gets one row, without its sub-plans. Update the table whenever a plan is added, changes status or is archived.

## Archive

When a plan is done, or another plan replaced it (sub-plans wait for their master plan):

1. Move decisions that people will still need into the repo's documentation.
2. Move any work that was left out into the plan that will do it, or into a new one.
3. Move the file, and its supporting files, to `archive/` inside the plans folder. Keep its name and number, and don't delete it.
4. Move its row from the index to the same kind of table in `archive/README.md`. If it was replaced, say by which plan.
5. Fix the links: those in other plans and bugs that point to the moved file, and those inside it.
