# SX360 Release Evidence Register

**Know what changed. Know what could break. Prove what was tested.**

SX360 is an open-source, local-first release evidence register for Salesforce
teams. Add release changes, assign risk and ownership, record verification
status, identify evidence gaps, and export a buyer-readable decision report.

It is useful before a release review because it turns scattered release notes,
test links, and assumptions into one explicit register. It does not replace
engineering judgment or promise that a release is safe.

## Start with one Salesforce release

1. Run the register locally using the quick start below and load the synthetic sample.
2. Review one change, its accountable owner, validation target and missing evidence.
3. Export a buyer-safe report and inspect it before sharing. Sample outcomes are illustrative, not customer release proof.

**[Book a Salesforce Release Readiness Review](https://contextqa.com/salesforce-release-testing/)** to walk one business process through impact review and sandbox UI/API verification with ContextQA. The review is a separate service; the community register remains free to use without booking.

| Your next step | Resource | Scope |
|---|---|---|
| Prepare the release decision | [Seasonal readiness guide](https://learning.contextqa.com/packaged-application-testing/salesforce-testing/seasonal-release-readiness) | Review checklist and evidence expectations |
| Practice business assertions | [Playwright starter](https://github.com/contextqaai/salesforce-playwright-starter) or [Selenium starter](https://github.com/contextqaai/salesforce-selenium-starter) | The same 12 synthetic browser scenarios in two frameworks; optional native API checks are separate |
| Bring reviewed results into this register | [Evidence handoff](docs/EVIDENCE-HANDOFF.md) | Manual/CSV review; no automatic org scan or runner connection |
| Understand separate org intelligence | [SX360 capability guide](https://learning.contextqa.com/packaged-application-testing/salesforce-testing/sx360-release-intelligence) | Local internal tooling and its delivery limits; not bundled in this repo |

## Who it helps and why

- **Release owners:** bring changes, owners and missing proof into one review before a release deadline.
- **Implementation and migration teams:** record the agreed validation targets and evidence needed for acceptance.
- **Delivery partners:** hand over a readable release decision with explicit exceptions and next actions.

The outcome is a clearer evidence review, not automated discovery or a guarantee that a release is safe. A large number of evidence links does not establish requirement coverage: reviewers must check that each required behavior has current, relevant proof.

## How it fits with ContextQA and org intelligence

This repository is the **community review surface**. ContextQA's separate internal SX360 tooling can capture authorized Salesforce metadata, compare snapshots and propose affected components and tests. The ContextQA platform can execute supported tests and supply run evidence. Those capabilities, their credentials and their hosting are not included here.

The intended handoff is:

**Org/configuration assessment → reviewed test selection → authorized execution → reviewed evidence → this register's release decision.**

Today that handoff uses the existing manual or CSV workflow described in the [evidence handoff guide](docs/EVIDENCE-HANDOFF.md). There is no bundled automatic connection to the internal engine or runner. The register remains provider-neutral and usable with other tools.

For an org-specific assessment or test execution, explore [ContextQA Salesforce testing](https://contextqa.com/solutions/salesforce-testing/?utm_source=github&utm_medium=developer_referral&utm_campaign=sx360&utm_content=readme_contextqa_fit). Keep the provider's verified results separate from this register's supplied evidence claims.

## What the community edition does

- creates a release register from sample data, manual rows, or bounded CSV;
- calculates deterministic proof states such as not mapped, awaiting evidence,
  stale, failed, and proven;
- filters, sorts, and paginates the current assessment;
- recommends `DRAFT`, `GO`, `GO WITH EXCEPTIONS`, or `NO-GO` from visible rules;
- keeps a limited assessment history in the browser;
- exports buyer-safe and detailed CSV reports; and
- provides a print view that can be saved as PDF.

The browser utility keeps release content on the user's device. If optional,
consent-based usage analytics are enabled by a deployment, only aggregate
funnel events may be sent; change titles, owners, notes, evidence URLs, report
rows, and imported files must never be included.

## What it does not do today

The community edition does **not** scan a Salesforce org, execute automated
tests, orchestrate deployments, monitor production, or certify compliance. An
evidence link records a claim that a reviewer can inspect; it is not proof that
SX360 independently executed the underlying test.

Evidence can come from any test runner, CI system, ticket, document, screenshot,
or review process. Teams that want automated evidence collection can connect a
runner later or use an optional managed validation service. The register remains
usable without that service.

See [the evidence handoff guide](docs/EVIDENCE-HANDOFF.md) for bringing a reviewed org-change assessment into the existing CSV register without confusing captured configuration with executed proof.

## Salesforce impact-analysis scope

| Area | Current community release | Automation outside this edition |
| --- | --- | --- |
| Upcoming Salesforce seasonal release | Manually register published release changes, owners, deadlines, risk, and test evidence. | Requires a separate release-intelligence service and verified test-step access. |
| Apex code impact | Record reviewer-supplied affected components and evidence. | Requires a separate org/code intelligence engine; not bundled here. |
| Configuration impact | Record configuration changes and their validation evidence. | Requires a separate org connector and snapshot/dependency engine; not bundled here. |

A `GO` recommendation reflects the supplied register and its deterministic rules;
it is not an independent prediction that a seasonal Salesforce release is safe.
This edition does not fetch Salesforce release notes or inspect a connected org.
The separate ContextQA MCP release-impact skill is not bundled here. Release
rollout dates and enforcement deadlines must be verified against official
Salesforce sources for the relevant org before a release decision.

Built with [ContextQA](https://contextqa.com/?utm_source=github&utm_medium=developer_referral&utm_campaign=sx360&utm_content=readme).

## Quick start

Requirements: Node.js 22.13 or newer and npm.

```bash
git clone https://github.com/contextqa-salesforce/sx360.git
cd sx360
npm ci
cp apps/sx360-public/.openai/hosting.example.json \
  apps/sx360-public/.openai/hosting.json
npm run dev
```

Open the local URL shown in the terminal, then choose **Release Evidence
Register**. Start with sample data before importing a real release.

The hosting file contains placeholder bindings only. Do not commit real cloud
project, account, database, deployment, or secret identifiers.

## Verify a change

```bash
npm test
npm run typecheck
npm run lint
npm run build
npm run verify:public-tree
```

## Repository map

- `apps/sx360-public/` — public web utility and consent-based aggregate funnel;
- `packages/release-control/` — browser-safe deterministic decision logic;
- `packages/release-assets/` — one provider-neutral, declarative example; and
- `scripts/verify-public-tree.mjs` — public-boundary and secret checks.

The canonical social preview image was created with AI assistance and reviewed
by the maintainers; its provenance is recorded in [NOTICE](NOTICE).

Private org connectors, customer data, test-runner credentials, execution
receipts, internal applications, and managed-service adapters are intentionally
outside this repository.

## Public roadmap

SX360 opens capabilities in measured phases. Usage and user interviews—not a
promise of a monolithic platform—determine what comes next. See [ROADMAP.md](ROADMAP.md)
for the exact unlock gates and [GOVERNANCE.md](GOVERNANCE.md) for how boundary
decisions are made.

## Contributing and security

Start with [CONTRIBUTING.md](CONTRIBUTING.md). Report suspected vulnerabilities
privately as described in [SECURITY.md](SECURITY.md); never include credentials,
org exports, customer metadata, or evidence URLs in an issue or pull request.

## License and trademarks

The application and release-control code are licensed under MIT. Declarative
release assets in `packages/release-assets/` are licensed under Apache-2.0.
Third-party trademarks remain the property of their respective owners. See
[TRADEMARKS.md](TRADEMARKS.md).
