# StackRivet Admin UI Agent Guide

This is the public, tool-neutral guide for AI agents and contributors working in
`stackrivet-admin-ui`. Read this before changing Vue, TypeScript or SCSS.

## Read First

1. `README.md` for local startup and project layout.
2. `docs/development-standards.md` for frontend rules and verification gates.
3. `llms.txt` for the machine-readable repo map.
4. Public product docs at `https://stackrivet.zkthink.com/docs` for concepts and
   edition boundaries.

`CLAUDE.md` is an optional Claude Code memory file. It must not contradict this
guide.

## Product And UI Rules

- This is a working admin app, not a landing page.
- Use the StackRivet design system. Do not ship default Element Plus chrome.
- The only brand accent is `#5E63E0`, surfaced through tokens and Element Plus
  CSS-variable overrides.
- Use 6px buttons/inputs, 8px cards and hairline borders by default.
- Do not hard-code colors, font families, spacing or radii in `.vue` files.
- Use `tabular-nums` for numeric, count, currency and timestamp columns.
- Keep UI dense, scannable and enterprise-appropriate.

## Architecture Rules

- API calls go through `src/api/client.ts`.
- Feature code belongs under `src/features/<feature>/`.
- Routes declare `meta.permission` or `null` for public routes.
- User-facing strings use i18n keys in both `src/locales/en-US.ts` and
  `src/locales/zh-CN.ts`.
- Keep generated code reviewable; do not hand-wave missing layers.

## Verification

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

For visual changes, run the app and inspect the changed screen plus
`/design-system` in a browser. Check desktop and mobile widths.

## PR Standard

- Keep PRs focused and reviewable.
- Include screenshots for UI changes.
- Include a reproducible `Verified:` block in commit messages or PR notes.

## Repository Remotes

Public docs may show GitHub/Gitee clone URLs for Community users. When working
inside an existing checkout, never infer push or merge targets from documentation;
inspect `git remote -v` and follow the configured remote for that workspace.
Maintainers may use an internal GitLab remote.

Public contribution rules such as "open a PR" or "do not push main" are for
external/community collaboration. In an internal maintainer checkout, if the
authenticated user explicitly asks you to commit or push `main`, follow the
current user instruction and the configured remote after normal verification.
