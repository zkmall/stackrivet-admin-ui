# StackRivet Admin UI

[![License](https://img.shields.io/badge/license-Apache--2.0-5E63E0)](LICENSE)
[![Vue](https://img.shields.io/badge/Vue-3.5-5E63E0)](package.json)
[![Vite](https://img.shields.io/badge/Vite-8-5E63E0)](package.json)
[![Element Plus](https://img.shields.io/badge/Element%20Plus-2.14-5E63E0)](package.json)
[![Docs](https://img.shields.io/badge/docs-stackrivet.zkthink.com-5E63E0)](https://stackrivet.zkthink.com/docs)

English | [简体中文](README.zh-CN.md)

Admin frontend for the AI-native StackRivet Java enterprise app platform.

StackRivet Admin UI is the open-source Community frontend for StackRivet: a Vue 3.5 + TypeScript + Vite admin console that connects to `stackrivet-server` and ships system management, RBAC-aware routing, audit views, the Asset Service screen, governed code generation, async task operations, a generated ticket demo, bilingual copy and a redesigned Element Plus design system.

[Website](https://stackrivet.zkthink.com) · [Docs](https://stackrivet.zkthink.com/docs) · [Server](https://github.com/zkmall/stackrivet-server) · [Live Demo](https://stackrivet-admin.zkthink.com) · [中文文档](https://stackrivet.zkthink.com/zh/docs)

> Keep the development speed of Element Plus, but ship an admin product that looks governed, branded and ready for real enterprise work.

## Why StackRivet Admin UI

Default admin templates are fast at the start, then expensive to own. StackRivet Admin UI is built for teams that want a code-first Spring Boot + Vue base without the stock template look.

- **Redesigned Element Plus**: StackRivet tokens override the default blue, radius and shadow language.
- **Permission-aware navigation**: routes declare `meta.permission`, UI hides unauthorized entries and the backend still enforces access.
- **Real Community screens**: users, roles, menus, dictionaries, parameters, departments, posts, assets, audit logs, generator and tasks.
- **Governed generation flow**: the UI works with the server generator to produce backend, frontend, permissions, OpenAPI and test scaffolding together.
- **Bilingual by design**: English and Simplified Chinese locale catalogs are kept structurally aligned by tests.
- **AI-friendly frontend rules**: `AGENTS.md`, `llms.txt` and development standards tell AI tools how to edit Vue and SCSS safely.

## Quick Start

Start the backend first in the sibling repository:

```bash
cd ../stackrivet-server
docker compose up -d mysql redis
mvn install -DskipTests=true
mvn -pl stackrivet-app spring-boot:run
```

Then start the admin UI:

```bash
pnpm install
pnpm dev
```

Open `http://127.0.0.1:5173/`.

The dev server proxies `/api/*` to `http://127.0.0.1:8080`. Actuator is not proxied because the backend management server runs on the separate loopback-bound port `:9090`.

Try the design system showcase at `http://127.0.0.1:5173/design-system`.

## What Is Included

| Area | Included in Community |
| --- | --- |
| Shell | Admin layout, login layout, route guards, sidebar and command palette |
| System | Users, roles, menus, dictionaries, parameters, departments and posts |
| Security UX | Permission-aware routes, forbidden page, session handling and API error states |
| Audit | Operation logs, login logs and exception logs |
| Asset Service | Asset list and storage-facing workflows backed by `stackrivet-server` |
| Generator | Code generator UI for governed module generation |
| Async Tasks | Task list and task-state operations |
| Demo | Generated ticket module showing the end-to-end generator output |
| Design System | Tokens, Element Plus overrides, typography, dense tables and form patterns |
| i18n | `en-US` and `zh-CN` catalogs with Vitest key-alignment coverage |

## Tech Stack

| Layer | Choice |
| --- | --- |
| Framework | Vue 3.5 |
| Build | Vite 8 |
| Language | TypeScript 6 |
| UI | Element Plus 2.14 + StackRivet design-system overrides |
| State | Pinia 3 |
| Routing | Vue Router 5 |
| HTTP | Axios, wrapping the backend `R<T>` contract |
| i18n | Vue I18n 11 |
| Quality | vue-tsc, ESLint, Prettier, Vitest, Playwright |
| Runtime | Node `>=24 <27`, pnpm `>=11` |

## Project Layout

```text
src/
  api/              # axios client and API modules
  assets/           # brand assets and local static assets
  components/       # shared UI components
  composables/      # shared Vue composables
  features/         # task and generated ticket feature modules
  generated/        # code-generator output (gitignored)
  i18n/             # i18n wiring
  layouts/          # AdminLayout and LoginLayout
  locales/          # en-US and zh-CN catalogs
  router/           # routes and permission guards
  stores/           # Pinia stores
  styles/           # tokens, Element Plus overrides, reset, utilities and fonts
  types/            # shared TypeScript types
  views/            # page-level views
```

## Scripts

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Vite dev server with HMR |
| `pnpm build` | `vue-tsc --noEmit` and production build |
| `pnpm preview` | Preview the production build on `:5173` |
| `pnpm typecheck` | Type-check only |
| `pnpm lint` | ESLint flat config, `--max-warnings=0` |
| `pnpm format` | Prettier on source files |
| `pnpm test` | Vitest |
| `pnpm e2e` | Playwright |

## Design System Rules

Read these before changing any `.vue` or `.scss` file:

- [`AGENTS.md`](AGENTS.md)
- [`llms.txt`](llms.txt)
- [`docs/development-standards.md`](docs/development-standards.md)
- [`CONTRIBUTING.md`](CONTRIBUTING.md)

Hard rules in short:

- All Element Plus components inherit StackRivet tokens through `src/styles/element-overrides.scss`.
- Use `src/styles/tokens.scss`; do not hard-code colors, spacing, fonts or radii in `.vue` files.
- Do not leave raw `<el-button type="primary">` styled as default Element Plus blue.
- Numeric, count, currency and date columns use tabular numbers.
- Routes declare `meta.permission` or `null`.
- User-facing strings use locale keys in both `en-US.ts` and `zh-CN.ts`.
- Keep dense operational UI scannable; avoid marketing-style card stacks inside the admin shell.

## Development Checks

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

For UI changes, also run the app and check the changed route plus `/design-system` in a browser. Use Playwright for flows that depend on the backend.

## Community and Commercial Editions

This repository contains the Apache-2.0 Community admin frontend. Public Community documentation is hosted on the StackRivet website:

- [English docs](https://stackrivet.zkthink.com/docs)
- [中文文档](https://stackrivet.zkthink.com/zh/docs)
- [Pricing and edition boundaries](https://stackrivet.zkthink.com/pricing)

Pro and Enterprise materials are delivered separately to licensed customers. They are not part of this public repository.

## Repository Metadata

Suggested GitHub/Gitee description:

```text
Vue admin frontend for the AI-native StackRivet Java enterprise app platform. Vue 3.5, Vite 8, TypeScript 6 and Element Plus 2.14 with RBAC-aware routing, Asset Service, generator UI, audit views, async tasks and a custom design system.
```

Suggested topics:

```text
vue typescript vite element-plus admin-ui admin-dashboard enterprise-app spring-boot ai-coding ai-guardrails rbac code-generator design-system i18n playwright
```

## License

Apache License 2.0. See [`LICENSE`](LICENSE) and [`NOTICE`](NOTICE).
