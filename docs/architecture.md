# Architecture

The local vertical slice uses a Vite dashboard, a broker Worker backed by D1, and a separate protected resource Worker. The resource Worker forwards each access decision to the broker over a Worker service binding. The broker verifies an ES256 access token and checks D1 for the current token, delegation, run, organization, agent and resource state before the resource executes a harmless synthetic read.

```mermaid
flowchart LR
  H[Human / operator] --> D[Dashboard]
  D --> B[Broker Worker]
  B --> DB[(D1 authoritative state)]
  B -->|signed, scoped access token| A[Agent runtime]
  A --> R[Protected resource Worker]
  R -->|private service binding| B
  R -->|only after online authorization| X[Synthetic document tools]
```

Local development uses a development-only issuer and demo routes. The demo routes are disabled when `DEMO_MODE` is not `true`. The current dashboard and API are not an authenticated multi-tenant production service.

## Data model

The D1 schema stores organizations, humans, agent definitions, runs, resources, delegations, issued-token metadata, authorization decisions, audit events, and a replay-record table reserved for future DPoP enforcement. Access-token strings are not persisted. Local signing material belongs in the ignored Worker vars file; deployed signing material must be configured as a Worker secret.

## Revocation behavior

The broker performs a fresh D1 read on every protected call. A successful run revocation changes run and active delegation state before returning. Later authorization checks reject the run. An operation already authorized or executing may finish.
