# Pull request

## Summary

<!-- One-paragraph description. Link the public issue/RFC or docs section this PR satisfies. -->

## Changes

- [ ] Views / components
- [ ] Design system / tokens / theming
- [ ] API client (`src/api/`)
- [ ] Routing / permissions (`meta.permission`)
- [ ] i18n (en-US + zh-CN)
- [ ] Configuration / build
- [ ] Docs
- [ ] CI / build

## Verification

<!-- Paste reproducible command output that proves the change works. -->

```bash
# e.g.
pnpm typecheck   # 0 errors
pnpm build       # dist built
pnpm test        # all pass
```

## Source citation

- Public issue/RFC:
- Public docs section:

## Checklist

- [ ] `pnpm typecheck` and `pnpm build` pass locally
- [ ] No hard-coded color / spacing / radius / font hex in `.vue` / `.scss` (use `tokens.scss`)
- [ ] Numeric columns use `tabular-nums`
- [ ] Routes declare `meta.permission` (string or `null` for public)
- [ ] API calls go through `src/api/client.ts`
- [ ] User-facing strings have i18n keys in both `en-US` and `zh-CN`
- [ ] No secrets, `.env`, or credentials committed
- [ ] AGENTS.md / CLAUDE.md updated if project rules changed
