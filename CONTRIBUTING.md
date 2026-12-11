# Contributing

Contributions are welcome. For substantial changes, open an issue first so the proposed behavior and security implications can be discussed.

## Development setup

```sh
git clone https://github.com/ranajahanzaib/agent-identity-broker.git
cd agent-identity-broker
pnpm install
pnpm setup:local
pnpm dev
```

See the [README](README.md) for the local workflow and preview URLs. Local setup creates a development-only signing key that Git ignores.

## Before opening a pull request

- Keep changes focused and explain the behavior they add or change.
- Add or update tests for changed behavior, especially authorization decisions.
- Update documentation when behavior, configuration, or security guarantees change.
- Do not include credentials, customer data, or production tokens in commits, tests, examples, or screenshots.
- Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build`.
- For changes to the local authorization flow, start the services and run `pnpm test:integration`.

Open a pull request against `main`. Describe the change, its security impact, and the verification performed. Review and merge decisions follow project review; submission does not guarantee acceptance.
