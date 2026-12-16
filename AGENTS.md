# Character Sheet Pro

## Project
A D&D 5e character sheet application.

## General Guidelines
- Preserve existing architecture unless necessary.
- Avoid unnecessary dependencies.
- Prioritize maintainability and readability.
- Do not introduce breaking changes without justification.
- Follow existing naming conventions.

## Development Workflow
- Inspect existing implementations before modifying them.
- Build the application after significant changes.
- Run relevant tests after modifications (unit tests: `node --test tests/` from `sources/`; they're fast and cheap, so run them every time).
- Browser checks (driving a real browser, screenshots) are opt-in: do them only when asked or for a large UI change, and say when you've skipped them.
- Investigate and fix regressions.
- Explain significant architectural decisions.

## Git
- Never commit changes without explicit permission.
- Never push changes without explicit permission.
- Preserve existing uncommitted changes.
## Commit email (keep it private)
This repo is meant to be public, so no personal email address may appear in any commit.
- Commit as `Elliryanna Mejia <310315032+elliryanna8@users.noreply.github.com>` (GitHub's private no-reply address), or as your tool's own bot address (for example `noreply@anthropic.com`). Never a personal address, including any address on Elli's machine or git config.
- Set it in every new clone before the first commit:
  `git config user.name "Elliryanna Mejia"` and `git config user.email "310315032+elliryanna8@users.noreply.github.com"`
- Before every push, check the new commits: `git log origin/main..HEAD --format='%ae %ce'`. Every address must end in `noreply.github.com` or be a bot's noreply address (GitHub's own web merges show `noreply@github.com`). If one doesn't, fix it with `git commit --amend --reset-author` (or a rebase) before pushing.
- History was rewritten on 2026-12-12 to remove a personal address. A clone from before then must be replaced: clone again, or `git fetch origin && git reset --hard origin/main` after saving any local work. Never merge or push the old history back.
