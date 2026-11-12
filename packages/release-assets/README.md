# SX360 release assets

This package contains provider-neutral, declarative examples that help a team
turn a Salesforce business journey into a reviewable verification plan. It does
not connect to an org, execute tests, or claim that a release is safe.

The first candidate asset covers a synthetic Lead → Account/Contact →
Opportunity → Closed Won journey. Before execution, a user must review its
objects, fields, picklist values, permissions, cleanup behavior, and test-data
policy for their own sandbox.

## Package exports

- `@sx360/release-assets/lead-to-closed-won`
- `@sx360/release-assets/lead-to-closed-won/bindings`
- `@sx360/release-assets/schema`
- `@sx360/release-assets/compatibility`

JSON imports require the import-attributes syntax supported by your runtime.
The data can also be read directly from `assets/`.

## Evidence status

The example is a **candidate**, not a certified automation. The compatibility
matrix records what still needs to be verified. No customer execution receipt,
credential, org identifier, or vendor-specific connector is included.

The package is licensed under Apache-2.0. Salesforce is a trademark of
Salesforce, Inc.; use here describes compatibility only and does not imply
endorsement.
