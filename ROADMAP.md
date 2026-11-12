# Public roadmap

This roadmap uses evidence gates. Dates are directional; capabilities unlock
only when users demonstrate the problem and the project can support them safely.

## Phase 0 — Trust foundation

Status: required before launch.

- clean public history and secret scan;
- explicit license, governance, security, and trademark policy;
- deterministic sample assessment and sample exports;
- honest product boundary and privacy disclosure; and
- passing test, type, lint, build, accessibility, and export checks.

## Phase 1 — Local release evidence register

Status: initial community release.

- sample, manual, and bounded CSV input;
- risk, owner, verification, evidence, freshness, and notes;
- deterministic status and release recommendation;
- filters, sorting, pagination, local history, CSV, and print/PDF; and
- consented aggregate funnel events without release content.

### Unlock gate for Phase 2

All of the following should be met:

- at least 25 completed release registers;
- at least 10 report exports;
- at least five user or implementation-partner interviews;
- at least 40% activation from register start to completed assessment; and
- no unresolved critical security or privacy incident.

## Phase 2 — Reusable decision and reporting modules

Candidate scope: stabilize the provider-neutral scoring, assurance, and
executive-report APIs; publish additional synthetic templates; improve import
mapping; and document adapters for evidence from common CI and test tools.

### Unlock gate for Phase 3

- five design partners complete a real-org discovery exercise;
- the proposed scanner passes a dedicated threat model and security review;
- the least-privilege metadata scope is documented and independently tested;
- users confirm that scan output changes a release decision or test plan; and
- no org data is required to leave the user's environment.

## Phase 3 — Optional local, read-only org discovery

Candidate scope: an explicitly enabled local scanner for metadata inventory,
dependencies, permissions, flows, integration references, and recent changes.
It must be read-only, least privilege, redacted by default, and independent of a
managed service.

### Unlock gate for Phase 4

- at least three teams request automated evidence against the register;
- two or more evidence providers validate the generic contract;
- revocation, redaction, retention, and failure behavior are documented; and
- the connector boundary passes security review.

## Phase 4 — Generic evidence bridge

Candidate scope: an open adapter contract that links browser/API/CI execution
evidence to register items without making any one provider mandatory.

## Phase 5 — Optional managed collaboration

Candidate scope: hosted history, scheduled validation, team workflows,
notifications, and support. Commercial services may accelerate evidence
collection, but the open local register and its exports remain functional.

## Salesforce impact-analysis candidates

- **Seasonal release readiness:** ingest official release updates with source
  links, verification dates, and enforcement deadlines; match them against actual
  test steps and distinguish confirmed breakage, risk, and insufficient evidence.
- **Apex code impact:** analyze code changes and supported dependencies, explain
  affected tests, and expose unresolved or dynamic dependencies.
- **Configuration impact:** compare supported metadata snapshots, trace affected
  flows, fields, permissions, and tests, and show discovery coverage gaps.

These are roadmap candidates, not implemented community features or delivery
commitments. They remain subject to the discovery and evidence-bridge gates
above. Any suggested test repair should provide a dry-run diff and require
explicit approval before applying a change.

## North-star measures

The project values completed assessments, exported/shareable reports, repeat
use across releases, evidence gaps closed, and qualified design-partner
conversations. Stars and traffic are useful reach signals, not proof of value.
