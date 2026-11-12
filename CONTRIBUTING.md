# Contributing to SX360

Thank you for helping make release evidence easier to inspect and share.

## Before opening code

1. Search existing issues and discussions.
2. For a significant feature or public-boundary change, open a proposal first.
3. Never submit customer data, org metadata, credentials, tokens, signed URLs,
   screenshots containing private data, or real execution receipts.
4. Keep the community edition provider-neutral. A vendor adapter belongs behind
   an optional interface and cannot be required for the core register.

## Development

Use Node.js 22.13 or newer.

```bash
npm install
cp apps/sx360-public/.openai/hosting.example.json \
  apps/sx360-public/.openai/hosting.json
npm test
npm run typecheck
npm run lint
npm run build
```

The copied hosting file is ignored and must contain placeholder or local-only
values. Never commit a real deployment identifier.

## Pull requests

A focused pull request should:

- state the user problem and the product boundary it preserves;
- include tests for deterministic logic and important UI states;
- document data collection, retention, and export behavior;
- maintain keyboard and screen-reader usability;
- keep CSV import bounded and formula-safe on export;
- avoid adding outbound requests for release content;
- pass `npm run verify:public-tree`; and
- update the changelog for user-visible behavior.

Generated code is welcome only when the contributor has reviewed, tested, and
can maintain it. Disclose material AI assistance in the pull request.

## Release-asset contributions

Asset examples must use synthetic data and declare prerequisites, mutations,
assertions, cleanup, compatibility status, and license. Candidate examples must
not claim certification. Do not include customer receipts or vendor-specific
execution configuration.

## Licensing

By submitting a contribution, you agree that application contributions are
licensed under MIT and contributions under `packages/release-assets/` are
licensed under Apache-2.0, unless a maintainer agrees otherwise in advance.

All contributors must follow [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).
