# Governance

SX360 is maintained in public with a deliberately small community boundary.
The project optimizes for trustworthy release evidence, local control, and
interoperability rather than feature count.

## Roles

- **Users** run the utility and provide feedback.
- **Contributors** submit issues, documentation, tests, designs, or code.
- **Reviewers** have demonstrated context in a project area and may review
  changes, but cannot merge by role alone.
- **Maintainers** own releases, security response, merge decisions, and the
  public/private boundary.

Maintainers are listed through the repository's GitHub team or `CODEOWNERS`.
The project may add maintainers based on sustained, constructive contribution,
sound security judgment, and respect for provider neutrality.

## Decision process

Routine fixes use normal pull-request review. A change requires a public design
proposal when it adds data collection, a network dependency, a connector,
persistence beyond local browser history, a new release-decision rule, or a
material change to the open-source boundary.

Maintainers seek rough consensus, document significant tradeoffs, and make the
final decision when consensus is not possible. Security fixes may be developed
privately and disclosed after a safe release.

## Community and managed boundaries

The community edition owns:

- a local evidence register;
- transparent, deterministic proof states and decision rules;
- safe CSV import/export and print reporting;
- local history; and
- provider-neutral release examples.

Future generic interfaces may accept evidence from any compatible runner. A
managed offering may provide hosted collaboration, automated evidence capture,
support, or integrations, but the local register must remain useful without it.
No contribution may quietly turn the community edition into a required lead-in
for a proprietary runtime.

## Telemetry and demand capture

A deployment may collect consented aggregate events such as register started,
assessment completed, report exported, or managed-evidence link clicked. It
must not collect register content, imported files, titles, owners, notes,
answers, evidence URLs, or report rows. Self-hosters can disable analytics.

Aggregate usage can inform roadmap unlock gates. It cannot override security,
privacy, accessibility, or maintainer capacity.

## Releases

The project uses semantic versioning where practical. A release requires green
CI, an updated changelog, a boundary/security review, and reproducible public
export from a clean, allowlisted tree. Published source starts with clean public
history; private repository history is never imported.
