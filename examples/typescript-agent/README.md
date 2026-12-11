# TypeScript local client

This example exercises the local demonstration API from a standalone TypeScript client. It grants `documents:read`, reads a synthetic document, revokes the run, verifies a subsequent read is denied, and checks the audit chain. It does not accept or forward a human access token.

Start the local services first:

```sh
pnpm install
pnpm setup:local
pnpm dev
```

In another terminal, run:

```sh
pnpm exec tsx examples/typescript-agent/demo.ts
```

Set `BROKER_URL` to another loopback URL when the broker does not use port 8787. The local API is unauthenticated and this bearer-token example is for development only. Do not use it with production credentials or real resources. Workload identity is unverified in the local demonstration.
