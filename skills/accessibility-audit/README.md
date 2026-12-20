# Accessibility audit (WCAG 2.2 A and AA)

A skill for Claude Code that checks a website against every WCAG 2.2 Level A and AA criterion, fixes what it finds, and gives the site a score from 0 to 100, like Chrome Lighthouse.

## Install

You need [Claude Code](https://claude.com/claude-code). Open it in any folder, type these two commands one at a time, and press Enter after each:

```
/plugin marketplace add ChenPeleg/skills
```

```
/plugin install accessibility-audit@chenpeleg-skills
```

Then run this, or close and reopen Claude Code:

```
/reload-plugins
```

That's it. Nothing else is needed: the tools the audit uses (Playwright, axe-core) are installed by the skill itself, in a separate folder, the first time it needs them.

**Check that it worked:** type `/plugin`, open the **Installed** tab, and look for `accessibility-audit`.

## Use

Open Claude Code in your site's project and ask, for example:

> Run an accessibility audit on this site.

> בדוק את הנגישות של האתר לפי WCAG AA.

Claude will:

1. Ask which pages or folders to audit.
2. Get the app running (it helps with old apps) and take "before" screenshots.
3. Read the code and write `a11y-audit/1-static-audit.md` (score and findings) and `a11y-audit/1-static-fixes.md` (a fix list).
4. Ask before fixing anything, then fix in small commits and check that nothing in the app or its look broke.
5. Test the running site in a browser and write the final report, `a11y-audit/4-browser-audit.md`.

Findings are graded from Severe to Minimal. The skill pays special attention to Hebrew and other right-to-left pages, for example checking that screen-reader labels are in the page's language. For Israeli sites it also checks the Israeli standard (IS 5568) and the accessibility statement (הצהרת נגישות) the regulations require.

## Update

You get new versions when they are published. To update now:

```
/plugin marketplace update chenpeleg-skills
```

Then `/reload-plugins`. To update automatically, type `/plugin`, open **Marketplaces**, choose `chenpeleg-skills` and turn on auto-update.

## Uninstall

```
/plugin uninstall accessibility-audit@chenpeleg-skills
```

## Questions or problems

Open an issue at https://github.com/ChenPeleg/skills/issues.
