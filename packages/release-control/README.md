# @sx360/release-control

Dependency-free release evidence primitives for browsers, workers, and Node.js.
The package treats evidence conservatively: a URL alone is never proof. A
change is `PROVEN` only when its validation mapping was approved, the selected
validation ran, the result was verified and validated, and the evidence is not
older than the recorded change.

```js
import {
  evaluateRelease,
  exportBuyerCsv,
  exportDetailedCsv,
  exportDetailedCsvTemplate,
  parseReleaseCsv,
  sampleRelease,
} from "@sx360/release-control";

const evaluated = evaluateRelease(sampleRelease());
console.log(evaluated.summary.recommendedDecision);

const detailed = exportDetailedCsv(evaluated);
const restored = parseReleaseCsv(detailed);
const buyerSafe = exportBuyerCsv(restored);
const importableTemplate = exportDetailedCsvTemplate();
```

The detailed CSV is the only accepted import schema. Import is strict, limited
to 1,000 rows and 5 MB, and rejects malformed quoting, inconsistent release
metadata, unknown headers, enum values, and invalid dates. Derived proof status
is recalculated after import. Both exports neutralize spreadsheet formulas and
redact credential-like text. Buyer exports omit evidence links, tickets,
sources, environments, and free-form notes.
