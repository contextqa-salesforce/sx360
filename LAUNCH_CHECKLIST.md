# Open-source launch checklist

Every box requires evidence or an explicit owner. “Looks fine” is not a launch
control.

## Product

- [ ] Sample assessment reaches a coherent recommendation.
- [ ] Manual edit, CSV import, filter, sort, pagination, history, and clear-data
      flows work with keyboard and screen reader.
- [ ] Buyer-safe CSV, detailed CSV, and print/PDF outputs are readable.
- [ ] Empty, loading, invalid, stale, failed, and large-input states are tested.
- [ ] Product copy states that links are evidence claims, not independently
      verified execution.
- [ ] No feature requires a managed provider.

## Security and privacy

- [ ] Run `npm run verify:public-tree` on the export.
- [ ] Run a second repository secret scanner and review every finding.
- [ ] Confirm there is no `.git`, `.env`, `.sx360`, customer data, org export,
      execution receipt, signed URL, deployment ID, or private application.
- [ ] Review images, fonts, examples, and other binary assets for provenance.
- [ ] Confirm analytics are off until consent and contain only aggregate events.
- [ ] Enable GitHub private vulnerability reporting.
- [ ] Enable branch protection, required CI, dependency alerts, and secret
      scanning where the hosting plan supports them.

## Repository

- [ ] Confirm the final organization/repository name and public visibility.
- [ ] Generate the export into a new empty directory; do not push private Git
      history or recursively copy the working tree.
- [ ] Create a clean initial commit with a public maintainer identity.
- [ ] Confirm README, licenses, NOTICE, security, governance, roadmap,
      contribution, code-of-conduct, and trademark files render correctly.
- [ ] Verify issue forms, pull-request template, CODEOWNERS, CI, and Dependabot.
- [ ] Tag `v0.1.0` only after the release commit and checks pass.

## Demand capture

- [ ] Use one promise everywhere: “Know what changed. Know what could break.
      Prove what was tested.”
- [ ] Link campaign traffic to the utility or GitHub—not directly to a demo.
- [ ] Provide sample register and sample buyer report before asking for contact.
- [ ] Attribute utility → assessment → export → managed-evidence click → demo.
- [ ] Test CTA and UTM links without transmitting register content.
- [ ] Prepare launch, proof, how-to, lesson, and invitation posts.
- [ ] Identify ten implementation partners for interviews and five real-org
      pilots for the first 90 days.

## Launch-day and follow-up

- [ ] Publish repository, release notes, utility page, and campaign assets.
- [ ] Monitor build, errors, privacy events, issues, and conversion daily for the
      first week.
- [ ] Respond to every substantive issue with a clear owner and next step.
- [ ] Publish a week-one learning update, including what users did not understand.
- [ ] Review roadmap gates weekly; do not unlock a phase from traffic alone.

## Initial 90-day targets

- 10 partner/user interviews;
- five real-org pilots;
- three teams using the register for a second release; and
- three qualified conversations about automated evidence.
