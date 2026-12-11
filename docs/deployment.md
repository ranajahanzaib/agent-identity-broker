# Local development and deployment

## Local

Requirements: Node.js and pnpm. Install from the repository root, then run:

```sh
pnpm install
pnpm setup:local
pnpm dev
```

Vite prints the dashboard URL when it starts; it defaults to `http://localhost:3000` and selects the next available port if needed. The broker listens at `http://localhost:8787`. Wrangler starts the protected resource as a secondary local Worker, reachable from the broker over its service binding and through the local `/resource` development route. Local setup generates a development-only ES256 key in the ignored `apps/broker-worker/.dev.vars` file and applies the D1 migration to Wrangler's local database. It does not log in to Cloudflare or deploy anything.

The local CLI is available as `pnpm exec agent-broker` (or `pnpm cli`). For example, `pnpm db:seed` initializes deterministic demo identities and `pnpm demo --json` executes the grant, read, revoke, denied-read and audit-verification flow. The CLI intentionally refuses non-loopback broker URLs because the management API has no production authentication yet.

## Cloudflare

Before a remote deployment, create a D1 database and replace the local placeholder database ID in the broker Wrangler configuration with the deployment database ID. Configure `SIGNING_KEY_JWK` with `wrangler secret put`, using key material held in an approved secret manager. Set `DEMO_MODE=false` in the selected remote environment, configure a trusted issuer and an authenticated operator layer, and review the broker and resource service bindings. Resource provisioning is manual, and production OIDC/session settings are not provided. The demo endpoints are not an administrative API.

The guarded command is `pnpm run deploy` (pnpm reserves bare `pnpm deploy` for workspace deployment). It requires `DEPLOY_ENV=staging` or `DEPLOY_ENV=production` and refuses to run while placeholder D1 or issuer values remain. Passing those checks does not by itself make the configuration production-ready; complete the setup above and review the Wrangler bindings before using deployment credentials.
