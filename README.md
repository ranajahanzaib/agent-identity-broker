# Agent Identity Broker

**Every agent. Its own identity. Explicit authority.**

Agent Identity Broker is an open-source prototype for short-lived agent-run identity and bounded delegated access. It implements a local, runnable security vertical slice: a D1-backed broker Worker, a separate protected resource Worker, ES256 signed access tokens, a live `Grant. Use. Revoke.` demonstration, and an online authorization-state check on every protected tool call.

> **Status:** local security prototype; not production-ready. The prototype has no sign-in flow, uses seeded demo identities, and issues local bearer tokens. Production DPoP, federated workload attestation, and authenticated administration are not implemented. See [Threat model](docs/threat-model.md) and [Standards status](docs/standards-compliance.md).

![Agent Identity Broker — Identity Overview](docs/screenshots/overview.png)

## What it solves

AI agents often inherit broad, long-lived credentials from their host environment, making it difficult to distinguish one agent run from another, bound what a run is allowed to do, or revoke access immediately mid-task. Agent Identity Broker models each agent execution as its own short-lived identity with explicit, narrow, revocable delegation:

- **Explicit authority intersection:** Effective permissions are bounded by the intersection of agent ceiling, human delegation, and resource policy.
- **Short-lived ES256 credentials:** Tokens carry human subject (`sub`), agent-run actor (`act`), audience (`aud`), and delegated scopes, capped at the earliest authority expiry.
- **Online revocation:** Every protected tool call checks live D1 state via a private Worker service binding—revoking a run immediately invalidates subsequent calls.
- **Tamper-evident audit ledger:** Authorization decisions, grants, token issuances, and revocations are recorded with correlation IDs in a hash-chained audit log.

## Screenshots

| Live Playground (`Grant. Use. Revoke.`)                                                                                                           | Audit Explorer & Chain Verification                                                                            |
| ------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| ![Live demonstration playground showing allow, scope-denied delete, revocation, and post-revocation denial](docs/screenshots/playground-demo.png) | ![Audit Explorer showing D1 event records and verified hash-chain status](docs/screenshots/audit-explorer.png) |

| Agent Runs Registry                                                                                                             |
| ------------------------------------------------------------------------------------------------------------------------------- |
| ![Agent Runs table showing persisted run IDs, tasks, attestation state, and revocation status](docs/screenshots/agent-runs.png) |

## Quick start (local preview)

Requires **Node.js 22.13+** and **pnpm 10.6.3** (the version declared in `package.json`).

```sh
pnpm install
pnpm setup:local
pnpm dev
```

`pnpm setup:local` generates an isolated development-only ES256 signing key in `apps/broker-worker/.dev.vars` (gitignored) and applies the local D1 schema migrations—no Cloudflare credentials are required.

`pnpm dev` starts:

- **Operational Dashboard:** `http://localhost:3000` (Vite selects the next available port if occupied)
- **Broker & Resource Workers:** `http://localhost:8787` (with the protected resource Worker bound at `/resource`)

In the dashboard's **Grant. Use. Revoke.** playground, run:

1. **Create agent run** — creates an isolated `run_*` identity
2. **Grant read access** — delegates `documents:read` and `documents:search`
3. **Exchange token** — mints a short-lived ES256 JWT scoped to the document service
4. **Read document** — succeeds (`200 OK`, `AUTHORIZED`)
5. **Try delete** — denied (`403 Forbidden`, `SCOPE_NOT_GRANTED`)
6. **Revoke run** — marks the run and active delegations as revoked in D1
7. **Read document** — denied (`403 Forbidden`, `RUN_REVOKED`)

## CLI & TypeScript example

With the local broker running (`pnpm dev`), you can exercise the same lifecycle from the terminal:

```sh
# Seed deterministic demonstration identities
pnpm db:seed

# Run the end-to-end grant -> allow -> revoke -> deny -> audit verify journey
pnpm demo --json

# Inspect local state and verify the audit hash chain
pnpm cli doctor
pnpm cli agents list
pnpm cli runs list
pnpm cli audit search
pnpm cli audit verify
```

The CLI refuses non-loopback URLs because management authentication is not implemented.

A standalone [TypeScript client example](examples/typescript-agent/README.md) (`examples/typescript-agent/demo.ts`) demonstrates programmatic run creation, token exchange, tool invocation, revocation, and audit verification without printing the issued bearer token.

## Architecture

```mermaid
sequenceDiagram
  participant H as Human / host
  participant B as Broker Worker
  participant D as D1
  participant A as Agent run
  participant R as Protected resource Worker
  H->>B: Create run and grant explicit scopes
  B->>D: Persist run and delegation
  B-->>A: Short-lived audience-scoped ES256 token
  A->>R: Call tool with token
  R->>B: Private service binding authorization check
  B->>D: Verify current token, run, delegation and resource
  B-->>R: Allow or deny with reason
  R-->>A: Execute permitted synthetic read or reject
  H->>B: Revoke run
  B->>D: Revoke run and active delegations
```

### Implemented components

- **Workers monorepo:** Strict TypeScript across `apps/broker-worker`, `apps/resource-worker`, `apps/dashboard`, and `packages/*`.
- **Token & policy engine:** ES256 JWT issuance (`jose`) and intersection-based authorization policy (`packages/authorization/policy.ts`).
- **Online verification:** Resource-side signature and audience checks plus fresh online D1 checks for run, delegation, organization, agent, and resource state.
- **Auditability:** Correlation IDs, authorization decision logging, SHA-256 audit hash chain, and chain verifier (`/api/v1/audit/verify`).
- **Operational dashboard:** Dark-themed React + Vite UI with overview metrics, 24-hour authorization activity chart, identity path topology, live playground, and D1 record explorers.
- **Loopback CLI:** `agent-broker` (`packages/cli`) for local seeding, inspection, audit verification, and automated demo execution.

Further documentation: [Architecture](docs/architecture.md) · [Deployment](docs/deployment.md) · [Threat model](docs/threat-model.md) · [Standards compliance](docs/standards-compliance.md)

## Testing & verification

```sh
pnpm typecheck   # TypeScript strict check across workspace
pnpm lint        # ESLint across apps, packages, tests, examples, and scripts
pnpm test        # Vitest security policy unit tests
pnpm build       # Vite dashboard build + Wrangler dry-run worker bundles
```

## Current limitations

This repository is a runnable local prototype, not a production identity service. It has no OIDC sign-in or session management, production operator authentication, federated workload attestation, OAuth client authentication, or RFC 8693 token exchange endpoint. DPoP and atomic proof replay protection are not enforced. RFC 7009 revocation and RFC 7662 introspection endpoints, signing-key rotation, R2 audit archives, a general TypeScript SDK, Python and MCP integrations, and a production setup flow are also absent.

The dashboard pages and CLI cover the local demo API. They are not a complete administration or investigation product. Automated end-to-end, accessibility, and standards-conformance suites are not available, and no performance benchmark has been measured. The local demo requires no external credentials; remote deployment has not been performed.

## License & Custom Work

[![Hire me](https://img.shields.io/badge/Open%20to%20work-work%40withrana.com-brightgreen)](mailto:work@withrana.com) [![LinkedIn](https://img.shields.io/badge/LinkedIn-workwithrana-0A66C2?style=flat&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/workwithrana)
[![Upwork](https://img.shields.io/badge/Upwork-Hire%20Me-14A800?style=flat&logo=upwork&logoColor=white)](https://www.upwork.com/freelancers/~01bbcf6edb91a8df5f)
[![Contra](https://img.shields.io/badge/Contra-Hire%20Me-000000?style=flat)](https://contra.com/ranajahanzaib/)

**License:** MIT, see [LICENSE](LICENSE). Free for personal, academic, and commercial use.

**Author:** Rana Jahanzaib

**Need this built for your stack?** Email me what you're working on: work@withrana.com
