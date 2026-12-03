# Changelog

Notable changes to the public community project are recorded here. The format
follows Keep a Changelog and releases use semantic versioning where practical.

## [Unreleased]

### Dependency and onboarding maintenance

- Refreshed locked transitive packages and pinned patched ws/fflate plus a scoped esbuild version for the legacy schema loader; dependency audit now reports zero findings.
- Added a Claude Code setup prompt and clarified that Selenium/Playwright labs are optional, not register prerequisites.
- Added a non-overwriting placeholder setup command to the community package and bound local development to loopback.


### Changed

- Added a Salesforce evaluation path linking the readiness review, public browser starters and evidence handoff.
- Made fresh-clone setup explicit and reproducible with `npm ci`.
- Added the reviewed evidence guide to the clean-export manifest.
- Updated the application toolchain and pinned patched WebSocket dependencies; no high or critical findings remain in the dependency audit. Eight moderate transitive findings remain in build/development tooling.
- Adapted the build and rendering harness to current Vinext; preserved privacy, metadata and accessibility assertions.
- Added CI for tests, types, lint, public-tree boundaries and high/critical dependency findings.

### Planned

- Feedback-driven improvements to import mapping and report clarity.

## [0.1.0] — 2026-08-05

### Added

- Local-first Salesforce release evidence register.
- Deterministic proof states and release recommendation.
- Bounded manual/CSV input, filters, sorting, pagination, and local history.
- Buyer-safe and detailed CSV exports plus print/PDF view.
- Provider-neutral Lead-to-Closed-Won candidate asset.
- Public governance, security, contribution, roadmap, and trademark policies.
- Allowlisted, history-free public export and public-tree verification.
