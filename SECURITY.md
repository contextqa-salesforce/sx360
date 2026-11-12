# Security policy

SX360 handles release-planning information that may be sensitive even when it
is not a credential. The public utility is designed to process register data in
the browser and does not require Salesforce access.

## Report a vulnerability privately

Use GitHub's **Report a vulnerability** feature on the repository Security tab.
Do not open a public issue. If private vulnerability reporting is temporarily
unavailable, contact a listed repository maintainer without attaching exploit
data, customer information, or credentials.

Include the affected version, impact, minimal reproduction, and suggested
mitigation. Use synthetic data. Maintainers target an acknowledgment within five
business days, but this is a community target rather than a contractual SLA.

## Supported versions

Security fixes target the latest release and the current default branch. Older
releases may not receive backports.

## Public security boundary

The open-source repository must not contain:

- `.env` files, credentials, tokens, cookies, private keys, or signed URLs;
- `.sx360` state, org exports, customer metadata, or evidence payloads;
- cloud project, account, database, site, or deployment identifiers;
- internal applications, private packages, or Git history from a private repo;
- real test-execution receipts; or
- secret-bearing screenshots, logs, recordings, traces, or network captures.

The public exporter scans an explicit allowlist, rejects symlinks and known
secret patterns, and creates a clean file tree without Git history. It is a
defense-in-depth check, not a substitute for human review or repository secret
scanning.

## Deployment responsibilities

Self-hosters are responsible for access controls, dependency updates, secure
headers, rate limits, analytics consent, data retention, and any server-side
bindings they enable. Do not expose a funnel-ingest credential to browser code.
Do not send release titles, owners, notes, evidence URLs, answers, or imported
rows to analytics.
