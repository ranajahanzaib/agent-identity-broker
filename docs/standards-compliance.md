# Standards support and limitations

The local demo issues an ES256 JWT with a human subject, agent-run actor, resource audience, scopes, token identifier, delegation identifiers, and a confirmation thumbprint claim. The resource Worker verifies the issuer, audience, signature, expiry, persisted token metadata, and current run/delegation state online.

Standards conformance has not been established. The demo token endpoint is a local API, not an RFC 8693 token-exchange implementation. RFC 9449 DPoP, RFC 7009 revocation, RFC 7662 introspection, RFC 9068 profile requirements, and OpenID Connect are not implemented. The local token is a bearer credential; `cnf.jkt` is not enforced. The current implementation is not suitable for protecting production resources.
