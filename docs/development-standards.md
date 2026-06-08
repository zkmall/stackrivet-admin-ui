# Frontend Development Standards

These standards are the public baseline for `stackrivet-admin-ui`.

## Local Setup

```bash
pnpm install
pnpm dev
```

The dev server runs at `http://127.0.0.1:5173/` and proxies `/api/*` and
`/actuator/*` to the backend on `http://127.0.0.1:8080`.

Required toolchain:

- Node `>=24 <27`
- pnpm `>=11`

## Design System

- Use tokens from `src/styles/tokens.scss`.
- Element Plus is allowed, but its default visual chrome is not.
- `src/styles/element-overrides.scss` maps Element Plus CSS variables onto
  StackRivet tokens.
- Use one filled primary CTA per page; secondary table actions should be ghost
  or text buttons.
- Cards use a 1px hairline border and 8px radius; no default drop shadow.
- Buttons and inputs use 6px radius; do not use pill buttons.
- Letter spacing stays at `0` unless a token explicitly documents otherwise.

## TypeScript And Vue

- Use `<script setup lang="ts">`.
- Avoid `any`; model API types explicitly.
- Keep API calls in `src/api/`.
- Keep feature state in Pinia stores only when it is shared across views.
- User-facing copy must go through i18n keys in both locales.

## Routing And Permissions

- Routes declare `meta.permission` or `null` for public routes.
- UI permission hiding is a convenience only; backend authorization remains the
  source of truth.
- New menu/button/API permissions must align with backend `module.manifest.json`.

## Verification Gates

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

Design-system grep gates:

```bash
rg -n '#([0-9A-Fa-f]{8}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{3})\\b' src --glob '*.{vue,scss,ts}'
rg -n 'border-radius:\\s*[0-9]+px' src --glob '*.{vue,scss}'
rg -n 'font-family:' src --glob '*.{vue,scss}'
```

Ignore expected hits in `src/styles/tokens.scss`, `src/styles/fonts.scss` and
`src/views/DesignSystemView.vue`; any other hit needs review.

For visual changes, run the app and inspect the changed screen in browser at
desktop and mobile widths. Also check `/design-system` so Element Plus overrides
do not drift.
