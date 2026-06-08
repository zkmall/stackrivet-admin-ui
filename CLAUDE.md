# stackrivet-admin-ui · Claude Code project memory

> Scope: admin frontend only. Vue 3.5 + Vite 8 + TypeScript 6 + Element Plus 2.14 + Pinia 3 + Vue Router 5 + pnpm 11.
> Backend lives at `../stackrivet-server/` (separate git repo, JDK 21 + Spring Boot 4.0).
> Public docs are published at https://stackrivet.zkthink.com/docs.
> This file is Claude-specific memory; `AGENTS.md` is the tool-neutral authority.

## §1 · Authority

- **API contract** is mirrored in `src/api/client.ts` (`ApiResponse<T>`, `PageResponse<T>`); base path `/api/v1`; response shape `{code, message, data, traceId}`.
- **Design system** rules live in `AGENTS.md` and `docs/development-standards.md`. Mandatory before any `.vue` or `.scss` change.
- **Engineering governance** is public and repo-local: `AGENTS.md`, `docs/development-standards.md`, `CONTRIBUTING.md`, tests and CI.
- Public website copy rules do not override admin implementation rules; use them
  only as product context.
- **Page-level requirements** should cite a public issue/RFC or docs section when non-trivial.

## §2 · Hard rules

1. **No default Element Plus chrome.** Generated pages must not look like default EP blue (`#409EFF`) + 4px button radius + drop shadows. Use StackRivet tokens from `src/styles/tokens.scss`.
2. **No inline color / spacing / radius / font hex in `.vue` files.** Every value comes from a SCSS variable. Grep `#[0-9a-fA-F]{3,8}` in `src/**/*.vue` should return zero hits outside hex used in non-color contexts.
3. **Use `tabular-nums` on every numeric column** (currency, count, timestamp). Either `class="sr-tabular"` or `font-variant-numeric: tabular-nums` in scoped style.
4. **Routes always declare a `meta.permission`** (string or `null` for public). UI hides what the user lacks; backend still enforces it.
5. **API calls go through `src/api/client.ts`.** No raw `axios.get(...)` scattered in components.
6. **i18n keys for all user-facing strings.** i18n is shipped (`src/locales/en-US.ts` + `zh-CN.ts`, vue-i18n); new code adds keys to both locales, not hard-coded strings.

## §3 · Tech defaults

| Layer | Pinned | Notes |
|---|---|---|
| Vue | 3.5.x | Composition API + `<script setup>` |
| Vite | 8.x | Rolldown bundler; `manualChunks` must be a function (or omitted) |
| TypeScript | 6.x | `baseUrl` is deprecated; use relative `./src/*` paths in `tsconfig.paths` |
| Element Plus | 2.14.x | Auto-imported via `unplugin-vue-components` |
| Pinia | 3.x | Composition-style stores |
| Vue Router | 5.x | History mode |
| pnpm | 11.x | Match `packageManager` and `engines.pnpm` |
| Node | 24 LTS | `engines.node >=24 <27` |

## §4 · Element Plus theming

Two layers:
1. **CSS variable overrides** in `src/styles/element-overrides.scss` (runtime). These are the StackRivet brand tokens projected onto `--el-color-primary`, `--el-border-radius-base`, etc.
2. **Component-level overrides** in the same file: targeted rules for `.el-button`, `.el-input__wrapper`, `.el-table`, `.el-menu`, `.el-dialog`, `.el-tag`, `.el-form-item`, `.el-pagination`.

We do **not** rebuild Element Plus's own SCSS sources. The `unplugin-vue-components` resolver imports prebuilt EP CSS; runtime CSS-variable overrides win the cascade.

## §5 · Verification commands

```bash
pnpm install                # installs from pnpm-lock.yaml
pnpm typecheck              # vue-tsc --noEmit
pnpm build                  # vue-tsc + vite build
pnpm dev                    # vite dev server with HMR
pnpm preview --port 4173    # serve dist for smoke test
```

## §6 · Known shape of warnings

- `@vueuse/core` ships `/* #__PURE__ */` annotations whose position Rolldown does not pick up. Build still succeeds. Upstream issue, not our concern.
- ESLint config uses flat config (`eslint.config.mjs`). Older `.eslintrc*` shapes are not supported.

## §7 · Cross-repo references

- Universal AI guide: `AGENTS.md`
- Machine-readable map: `llms.txt`
- Frontend development standards: `docs/development-standards.md`
- Public docs: https://stackrivet.zkthink.com/docs
- Backend implementation rules: `../stackrivet-server/AGENTS.md`
