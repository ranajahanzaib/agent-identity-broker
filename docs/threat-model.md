# Threat model

## Implemented in the local vertical slice

| Threat | Current mitigation |
|---|---|
| Forged or altered broker JWT | ES256 signatures verified with an explicit algorithm and issuer/audience checks |
| Access after run revocation | Online D1 status check at each protected request |
| Scope escalation in the demo grant | Requested scopes checked against the agent/resource allowlist |
| SQL injection | D1 parameterized statements |
| Cross-organization data lookup | Demo routes bind queries to the demo organization |
| Private signing key disclosure | Key material is local ignored config or a deployment secret; JWKS omits private key parameters |
| Unauthorized resource URL access | Resource Worker validates authorization through the broker service binding |

## Material gaps

The dashboard currently uses a development demo identity and has no OIDC login, session management, CSRF protection or production operator authorization. Local bearer mode is educational only and does not prove possession of the run key. Production DPoP validation, replay protection, OAuth client authentication, actor and subject token exchange, federated workload attestation, key rotation, organization membership policy, token revocation/introspection endpoints, R2 signed archives and concurrency-safe audit-chain sequencing remain unimplemented. Do not expose this demo configuration as a production authorization service.

The audit hash chain is tamper-evident for sequential events, but current concurrent inserts are not serialized by a per-organization chain head. There are no signed archive manifests, so this is not immutable evidence. D1 or signing-key administrators can rewrite the chain.

Residual risks include trusted-launcher compromise, a compromised local signing secret, malicious behavior by an authorized agent, operation completion after an allow decision, and local bearer token theft.
