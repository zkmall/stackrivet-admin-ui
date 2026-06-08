# Admin-UI end-to-end tests (Playwright)

Drives the real admin-ui in a browser against a running StackRivet backend.

## Prerequisites

1. **Backend** on `http://127.0.0.1:8080` with the bootstrap admin seed:
   ```bash
   cd ../stackrivet-server
   docker compose up -d mysql                 # MySQL 8.4 (+ buckets/PG as needed)
   STACKRIVET_DB_HOST=127.0.0.1 STACKRIVET_DB_USER=stackrivet \
   STACKRIVET_SECURITY_ALLOW_SEED_ADMIN=true \
     java -jar stackrivet-app/target/stackrivet-app.jar --spring.profiles.active=ci-mysql
   ```
2. **Browsers** (one-time): `pnpm exec playwright install`

Playwright auto-starts the Vite dev server (`pnpm dev`) and proxies `/api` to the
backend, so you do **not** start the frontend yourself.

## Run

```bash
pnpm e2e                      # all projects (chromium, firefox, webkit)
pnpm e2e --project=chromium   # one browser (fast local loop)
pnpm e2e:ui                   # interactive UI mode
pnpm e2e:report               # open the last HTML report
```

## Config knobs (env)

| Var | Default | Purpose |
|---|---|---|
| `E2E_DEV_PORT` | `5173` | Vite dev-server port Playwright starts/uses |
| `E2E_BASE_URL` | `http://127.0.0.1:5173` | Where the browser points |
| `E2E_API_PROXY` | `http://127.0.0.1:8080` | Backend the dev server proxies `/api` to |
| `E2E_ADMIN_USER` / `E2E_ADMIN_PASS` | `admin` / `stackrivet2026` | Login used by `auth.setup.ts` |

## Specs

| File | Proves |
|---|---|
| `auth.setup.ts` | Logs in once, saves the session to `e2e/.auth/admin.json` |
| `smoke.spec.ts` | Route guard redirects unauth → `/login`; dashboard mounts; `/system/users` lists real rows |
| `asset-download.spec.ts` | Upload → **literal click-download** opens the signed no-bearer local-stream URL and it serves bytes (closes `fix-asset-access-control` 6.5) |

## CI

A blocking `e2e` job runs the full matrix (chromium + firefox + webkit) on every
MR / push to `main`:

- **GitHub Actions** (`.github/workflows/ci.yml`): a MySQL 8.4 service + clones
  and builds `stackrivet-server`, boots it on `:8080`, waits for
  `GET /api/v1/me=200`, then runs `pnpm e2e`. Provide the backend source via the
  `STACKRIVET_SERVER_GIT_URL` secret.

The recipe (boot backend → `pnpm e2e`) is locally verified green — 13 tests
across 3 browsers, 2026-06-01.
