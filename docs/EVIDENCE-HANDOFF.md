# From an org assessment to the public evidence register

The community register is a browser-only review tool. A separate org connector and test runner can supply evidence, but neither is bundled here. Import a reviewed summary through the existing detailed CSV template; never import raw metadata, credentials, record exports or execution traces.

## Review the chain before recording proof

1. Identify the org/environment, captured revision and one specific change.
2. Record the affected component and why the selected tests cover it. A field label or a matching test title alone is insufficient.
3. Run tests against the intended environment and revision. Inspect the actual assertions and persisted record identity, especially after automatic healing.
4. Keep failed, missing and stale evidence visible. A passed baseline before a change cannot prove the changed version.
5. Verify cleanup of disposable records and reversal of any controlled configuration fixture.
6. Have an accountable owner review the release decision and any exceptions.

A useful controlled example is: baseline passes, one isolated rule is enabled, the old expectation fails, a new rejection check confirms the exact error and non-persistence, and an allowed-value control saves and cleans up successfully. This proves that scoped behavior; it does not certify every workflow or the entire release.

## Use the existing detailed CSV template

Download the template from the register and keep its headers unchanged. Fill these fields with reviewed information:

| Template column | What to record |
|---|---|
| Change / Change ID | A concise, non-sensitive change and stable review reference |
| Validation target / Validation type | The specific behavior and whether the evidence is UI, API or another supported type |
| Mapping / Selection | Actual review state; matching text is not verified coverage |
| Environment | An approved, non-sensitive environment alias |
| Change recorded / Evidence captured | Actual timestamps so stale proof can be detected |
| Evidence URL / Evidence source | A stable, access-controlled result reference; never a signed download URL or token |
| Evidence status / Validation | The actual run and review state, using the template's supported values |
| Accountable owner / Next action | Who reviews the decision and what remains unresolved |
| Notes | Material coverage limits, unresolved dependencies and the scope of the proof |

The register evaluates supplied claims. It does not authenticate to the runner, verify a result URL, resolve user permissions or independently certify the evidence. Importing data does not change that boundary.

For external sharing, inspect the buyer-safe export and remove identifying details that are not approved for the audience. Keep raw org captures and detailed run evidence in the authorized system. A source-backed dependency map is useful context, but it is not execution evidence.

Learn about [ContextQA](https://contextqa.com/?utm_source=github&utm_medium=developer_referral&utm_campaign=sx360&utm_content=evidence_handoff) separately from this open, provider-neutral register.

## Choose a next step

Use the [Salesforce readiness guide](https://learning.contextqa.com/packaged-application-testing/salesforce-testing/seasonal-release-readiness) to plan the review. For a working session on one business process in your sandbox, [book a Salesforce Release Readiness Review](https://contextqa.com/salesforce-release-testing/). Keep unexecuted, failed and stale checks visible when sharing the report.
