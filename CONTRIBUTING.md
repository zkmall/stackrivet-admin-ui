# Contributing to stackrivet-admin-ui

Thanks for considering a contribution. This file covers the **admin frontend** (Vue 3.5 + Vite 8 + TypeScript 6 + Element Plus 2.14 + the StackRivet design system). The backend lives in the sibling repo `stackrivet-server`; public product docs are published at <https://stackrivet.zkthink.com/docs>.

## 1 · Before you start

Read these in order:

1. `AGENTS.md` — universal AI / contributor guide for this frontend repo.
2. `docs/development-standards.md` — design-system, TypeScript, routing and verification rules.
3. `llms.txt` — compact machine-readable repo map.
4. `CLAUDE.md` — optional Claude Code memory, subordinate to `AGENTS.md`.

If your change touches generated module UI, also read the public generator and design-system docs at <https://stackrivet.zkthink.com/docs>.

## 2 · Local setup

```bash
# Pre-reqs: Node 24 LTS + pnpm 11+ (corepack enable)
git clone https://github.com/zkmall/stackrivet-admin-ui.git
cd stackrivet-admin-ui

cp .env.example .env
vim .env                       # set VITE_API_PROXY to your backend

pnpm install
pnpm dev                       # http://localhost:5173
```

Default admin credentials (against a stock backend): `admin / stackrivet2026`. Rotate on the backend before exposing the instance.

## 3 · Branch + commit

- Branch: `feature/<short-slug>` · `fix/<slug>` · `hotfix/<slug>` · `docs/<slug>` · `chore/<slug>`.
- Slug ≤ 20 chars, lowercase, hyphen-separated. Branch lifespan ≤ 3 days.
- PR ≤ 500 LOC.
- Commit format = Conventional Commits + `Verified:` line.

```
<type>(<scope>): <imperative subject ≤ 70 chars>

- specific change 1
- specific change 2

Verified:
- pnpm typecheck → 0 errors
- pnpm build → exit 0, dist/ generated
- pnpm lint → exit 0
- Screenshot of /design-system showing brand-correct rendering (if visual)

Co-Authored-By: <tool name> <noreply@example.com>
```

## 4 · Verify before opening a PR

Always:

```bash
pnpm typecheck                 # vue-tsc --noEmit · 0 errors
pnpm lint                      # eslint --max-warnings=0
pnpm build                     # vite build · exit 0
```

Design system gate (mandatory whenever you touch `*.vue` / `*.scss` / `*.ts` styles):

```bash
# 1. No raw hex outside tokens.scss + DesignSystemView (showcase)
grep -rEn '#[0-9A-Fa-f]{3,8}' src/ --include='*.vue' --include='*.scss' --include='*.ts' \
  | grep -v 'src/styles/tokens.scss' \
  | grep -v 'src/views/DesignSystemView.vue' \
  | wc -l                      # must be 0

# 2. No raw px border-radius outside tokens.scss
grep -rEn 'border-radius:\s*[0-9]+px' src/ --include='*.vue' --include='*.scss' \
  | grep -v 'src/styles/tokens.scss' \
  | wc -l                      # must be 0

# 3. No inline font-family outside tokens.scss / fonts.scss
grep -rEn 'font-family:' src/ --include='*.vue' --include='*.scss' \
  | grep -vE 'src/styles/(tokens|fonts).scss' \
  | grep -vE 'font-family: inherit' \
  | wc -l                      # must be 0
```

Any non-zero count = the brand chrome will drift from the design system. **Reject the change** until it's 0.

## 5 · Proposal workflow

Non-trivial features (new feature page, new layout, new design token, breaking component refactor) go through a public issue/RFC **before** code. Include scope, non-goals, public API/UI impact and verification steps.

Small fixes (typo, single-line bug fix, copy edit) can skip the proposal step.

## 6 · Forbidden actions

- Commit `.env` or any file containing real backend secrets.
- Push directly to `main`; always go through PR.
- Force-push to `main` or any shared branch.
- Use `console.log` / `console.debug` / `console.warn` in production code (use the project's logger when one ships).
- Hard-code Chinese or English copy strings in `.vue` / `.ts` (use i18n keys — admin UI is bilingual zh-CN + en-US).
- Use raw `#hex` color or raw `Npx` radius outside `src/styles/tokens.scss`.
- Ship default Element Plus chrome (default blue `#409EFF`, default 4px radius, default drop shadows). The override layer in `src/styles/element-overrides.scss` exists precisely so you don't have to.
- Add a new abstraction (composable, store module, layout) without a public issue/RFC, ADR or clear PR note justifying it.

## 7 · Reporting issues

For functional bugs, open a GitHub or Gitee issue with: minimal reproduction steps, expected vs actual, screenshot, browser + version, and the network trace if the bug involves an API call. For visual / design-system bugs, attach a screenshot showing the actual computed style (Chrome DevTools → Computed tab).

## 8 · License

By contributing you agree your contribution is licensed under the Apache License 2.0 (see `LICENSE`).
