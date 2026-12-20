---
name: codex-lean-statusline
description: Configure a compact one-line Codex CLI footer with model, Git branch, context used, and five-hour and weekly limits. Use when setting up, shortening, or restoring the Codex terminal status line.
license: MIT
---

# Lean Codex CLI status line

For a session-only preview, enter this in the Codex CLI chat input.

```text
/statusline model git-branch context-used five-hour-limit weekly-limit
```

## Save the layout

1. Open `config.toml` in `CODEX_HOME`, which defaults to `~/.codex`. Back up an existing file before changing it.
2. Set only `tui.status_line`. Reuse the existing `[tui]` table if present. Preserve other settings and comments. Skip the edit if the list already matches.

```toml
[tui]
status_line = ["model", "git-branch", "context-used", "five-hour-limit", "weekly-limit"]
```

3. Run `codex features list` to check that the configuration loads. If the edit caused a parse error, restore the prior setting and correct the TOML.
4. Check the footer in a fresh CLI session inside a Git repository. Use `/statusline` to inspect the fields supported by the installed version. The branch and limits depend on available Git and account data. Codex controls icons, percentages, and reset formatting.

To undo, restore the previous list or remove the added key if it was absent.

See the [Codex CLI commands](https://learn.chatgpt.com/docs/developer-commands?surface=cli) for interactive customization.
