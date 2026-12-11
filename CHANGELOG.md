# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Local Cloudflare Workers and D1 authorization demonstration.
- Loopback-only CLI for local demo operations and audit verification.
- Lint, typecheck, unit-test, build, and local integration checks in CI.

### Changed
- Resource authorization now binds signed token claims to persisted authority state.
- Dashboard demonstration uses bearer authentication for local tokens.
