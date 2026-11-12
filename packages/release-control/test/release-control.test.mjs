import test from "node:test";
import assert from "node:assert/strict";
import {
  BUYER_CSV_HEADERS,
  DETAILED_CSV_HEADERS,
  MAX_RELEASE_ITEMS,
  ReleaseControlInputError,
  evaluateRelease,
  exportBuyerCsv,
  exportDetailedCsv,
  exportDetailedCsvTemplate,
  getProofStatus,
  normalizeRelease,
  parseReleaseCsv,
  sampleRelease,
  sanitizeEvidenceUrl,
  summarizeRelease,
} from "../src/index.mjs";

function item(overrides = {}) {
  return {
    title: "Opportunity validation",
    risk: "HIGH",
    owner: "Release owner",
    ticket: "REL-1",
    evidenceUrl: "https://evidence.example.test/run/1",
    evidenceSource: "CI",
    evidenceStatus: "VERIFIED",
    validationStatus: "VALIDATED",
    validationTarget: "Lead to opportunity",
    validationType: "E2E",
    mappingStatus: "APPROVED",
    selectionStatus: "EXECUTED",
    changeRecordedAt: "2026-08-04T10:00:00Z",
    evidenceCapturedAt: "2026-08-04T11:00:00Z",
    environment: "UAT",
    action: "MONITOR",
    nextAction: "Observe the first deployment.",
    exceptionExpiry: "",
    notes: "Passed.",
    ...overrides,
  };
}

function release(items = [item()], overrides = {}) {
  return {
    name: "Revenue release",
    owner: "Release manager",
    targetDate: "2026-09-18",
    decision: "DRAFT",
    notes: "Decision record",
    items,
    ...overrides,
  };
}

test("normalizes release fields and safe defaults without mutating input", () => {
  const input = release([{ title: "  Layout   update  ", risk: "high", validationType: "manual review" }]);
  const normalized = normalizeRelease(input);
  assert.equal(normalized.items[0].title, "Layout update");
  assert.equal(normalized.items[0].risk, "HIGH");
  assert.equal(normalized.items[0].validationType, "MANUAL_REVIEW");
  assert.equal(normalized.items[0].evidenceStatus, "MISSING");
  assert.equal(normalized.items[0].mappingStatus, "NOT_MAPPED");
  assert.equal(input.items[0].title, "  Layout   update  ");
  assert.equal(normalizeRelease({ name: "", items: [] }).name, "");
});

test("rejects object-shaped strings, excessive items, and excessive fields", () => {
  assert.throws(
    () => normalizeRelease({ name: { unsafe: true }, items: [] }),
    (error) => error instanceof ReleaseControlInputError && error.code === "INVALID_TEXT",
  );
  assert.throws(
    () => normalizeRelease(release(Array.from({ length: MAX_RELEASE_ITEMS + 1 }, () => item()))),
    (error) => error instanceof ReleaseControlInputError && error.code === "TOO_MANY_ITEMS",
  );
  assert.throws(
    () => normalizeRelease(release([item({ notes: "x".repeat(8_001) })])),
    (error) => error instanceof ReleaseControlInputError && error.code === "TEXT_TOO_LONG",
  );
});

test("calculates every canonical proof state conservatively", () => {
  assert.equal(getProofStatus(item()), "PROVEN");
  assert.equal(getProofStatus(item({ validationStatus: "BLOCKED" })), "FAILED");
  assert.equal(getProofStatus(item({ evidenceStatus: "FAILED" })), "FAILED");
  assert.equal(getProofStatus(item({ mappingStatus: "PROPOSED" })), "NOT_MAPPED");
  assert.equal(getProofStatus(item({ selectionStatus: "APPROVED" })), "NOT_EXECUTED");
  assert.equal(getProofStatus(item({ evidenceStatus: "SUPPLIED" })), "AWAITING_EVIDENCE");
  assert.equal(getProofStatus(item({ evidenceCapturedAt: "" })), "AWAITING_EVIDENCE");
  assert.equal(
    getProofStatus(item({ evidenceCapturedAt: "2026-08-04T09:59:59Z" })),
    "STALE",
  );
  assert.equal(getProofStatus(item({ mappingStatus: "NOT_REQUIRED" })), "PROVEN");
});

test("derives deterministic DRAFT, GO, GO_WITH_EXCEPTIONS, and NO_GO decisions", () => {
  assert.equal(summarizeRelease([]).recommendedDecision, "DRAFT");

  const go = summarizeRelease([item()]);
  assert.equal(go.recommendedDecision, "GO");
  assert.equal(go.proven, 1);
  assert.deepEqual(go.statusCounts, {
    FAILED: 0,
    NOT_MAPPED: 0,
    NOT_EXECUTED: 0,
    AWAITING_EVIDENCE: 0,
    STALE: 0,
    PROVEN: 1,
  });

  const conditional = summarizeRelease([item(), item({ evidenceCapturedAt: "2026-08-03T11:00:00Z" })]);
  assert.equal(conditional.recommendedDecision, "GO_WITH_EXCEPTIONS");
  assert.equal(conditional.stale, 1);

  const noGo = summarizeRelease([item({ evidenceStatus: "FAILED" })]);
  assert.equal(noGo.recommendedDecision, "NO_GO");
  assert.equal(noGo.failed, 1);
});

test("does not recommend GO when a proven item lacks an accountable owner", () => {
  const summary = summarizeRelease([item({ owner: "" })]);
  assert.equal(summary.proven, 1);
  assert.equal(summary.missingOwner, 1);
  assert.equal(summary.recommendedDecision, "GO_WITH_EXCEPTIONS");
});

test("evaluates normalized items without trusting a supplied proof status", () => {
  const evaluated = evaluateRelease(release([{ ...item(), proofStatus: "FAILED" }]));
  assert.equal(evaluated.items[0].proofStatus, "PROVEN");
  assert.equal(evaluated.summary.recommendedDecision, "GO");
});

test("detailed export round-trips through the strict import schema", () => {
  const initial = release([
    item({ changeId: "flow-1", notes: "Line one\nLine two, with comma and \"quote\"." }),
    item({
      changeId: "perm-2",
      title: "Permission update",
      risk: "MEDIUM",
      validationType: "SECURITY",
      mappingStatus: "PROPOSED",
      selectionStatus: "RECOMMENDED",
      evidenceStatus: "MISSING",
      validationStatus: "UNREVIEWED",
      evidenceCapturedAt: "",
    }),
  ]);
  const exported = exportDetailedCsv(initial);
  assert.ok(exported.startsWith("\uFEFF"));
  const restored = parseReleaseCsv(exported);
  assert.equal(restored.name, initial.name);
  assert.equal(restored.items.length, 2);
  assert.equal(restored.items[0].notes, initial.items[0].notes);
  assert.equal(restored.items[1].mappingStatus, "PROPOSED");
  assert.equal(evaluateRelease(restored).items[1].proofStatus, "NOT_MAPPED");
});

test("provides a strict-import-compatible starter template", () => {
  const template = exportDetailedCsvTemplate();
  const restored = parseReleaseCsv(template);
  assert.equal(restored.name, "Replace with release name");
  assert.equal(restored.items.length, 1);
  assert.equal(restored.items[0].title, "Replace with a Salesforce change");
  assert.equal(evaluateRelease(restored).summary.recommendedDecision, "GO_WITH_EXCEPTIONS");
});

test("strict CSV import rejects unknown headers, malformed quoting, enum values, dates, and mixed releases", () => {
  const valid = exportDetailedCsv(release());
  assert.throws(
    () => parseReleaseCsv(valid.replace('"Release"', '"Release title"')),
    (error) => error instanceof ReleaseControlInputError && error.code === "CSV_HEADER_MISMATCH",
  );
  assert.throws(
    () => parseReleaseCsv(`${valid}"unclosed`),
    (error) => error instanceof ReleaseControlInputError && error.code === "MALFORMED_CSV",
  );
  assert.throws(
    () => parseReleaseCsv(valid.replace('"HIGH"', '"EXTREME"')),
    (error) => error instanceof ReleaseControlInputError && error.code === "INVALID_ENUM" && error.row === 2,
  );
  assert.throws(
    () => parseReleaseCsv(valid.replace('"2026-09-18"', '"09/18/2026"')),
    (error) => error instanceof ReleaseControlInputError && error.code === "INVALID_DATE",
  );
  assert.throws(
    () => parseReleaseCsv(valid.replace('"DRAFT","GO"', '"DRAFT","MAYBE"')),
    (error) => error instanceof ReleaseControlInputError && error.code === "INVALID_DECISION",
  );

  const twoRows = exportDetailedCsv(release([item({ changeId: "one" }), item({ changeId: "two" })]));
  const mixed = twoRows.replace('"Revenue release","2026-09-18","DRAFT","GO","Release manager","Decision record","two"', '"Other release","2026-09-18","DRAFT","GO","Release manager","Decision record","two"');
  assert.throws(
    () => parseReleaseCsv(mixed),
    (error) => error instanceof ReleaseControlInputError && error.code === "INCONSISTENT_RELEASE",
  );
});

test("strict CSV import accepts exactly 1000 items and rejects 1001", () => {
  const header = exportDetailedCsv(release()).split("\r\n")[0];
  const row = exportDetailedCsv(release()).split("\r\n")[1];
  const atLimit = `${header}\r\n${Array.from({ length: 1_000 }, () => row).join("\r\n")}\r\n`;
  assert.equal(parseReleaseCsv(atLimit).items.length, 1_000);
  const overLimit = `${header}\r\n${Array.from({ length: 1_001 }, () => row).join("\r\n")}\r\n`;
  assert.throws(
    () => parseReleaseCsv(overLimit),
    (error) => error instanceof ReleaseControlInputError && error.code === "TOO_MANY_ITEMS",
  );
});

test("exports neutralize spreadsheet formulas and redact secrets and signed URLs", () => {
  const signedUrl = new URL("https://evidence.example.test/run/1");
  signedUrl.searchParams.set(["X", "Amz", "Signature"].join("-"), ["top", "secret"].join("-"));
  const token = ["sk", "proj", "abcdefghijklmnop"].join("-");
  const authorization = ["Authorization", ": Bearer abcdefghijklmnop password=hunter2"].join("");
  const exported = exportDetailedCsv(release([item({
    title: "=HYPERLINK(\"https://bad.example\",\"click\")",
    ticket: "+cmd|' /C calc'!A0",
    evidenceUrl: signedUrl.toString(),
    nextAction: authorization,
    notes: `token ${token} and https://safe.example.test/run/2#private`,
  })]));
  assert.match(exported, /"'=HYPERLINK/);
  assert.match(exported, /"'\+cmd/);
  assert.match(exported, /\[REDACTED_SIGNED_URL\]/);
  assert.match(exported, /Authorization=\[REDACTED\]/);
  assert.match(exported, /password=\[REDACTED\]/);
  assert.match(exported, /\[REDACTED_TOKEN\]/);
  assert.doesNotMatch(exported, /top-secret|hunter2|abcdefghijklmnop/);
  assert.doesNotMatch(exported, /#private/);
});

test("sanitizes evidence locators without hiding ordinary HTTPS references", () => {
  assert.equal(
    sanitizeEvidenceUrl("https://evidence.example.test/run/4?view=summary#trace"),
    "https://evidence.example.test/run/4?view=summary",
  );
  assert.equal(
    sanitizeEvidenceUrl("https://user:pass@evidence.example.test/run/4"),
    "[REDACTED_SIGNED_URL]",
  );
  assert.equal(sanitizeEvidenceUrl("javascript:alert(1)"), "[REDACTED_URL]");
  assert.equal(sanitizeEvidenceUrl("[REDACTED_SIGNED_URL]"), "[REDACTED_SIGNED_URL]");
});

test("strict import suppresses signed evidence URLs before returning local data", () => {
  const signedUrl = new URL("https://evidence.example.test/run/9");
  signedUrl.searchParams.set("signature", ["do", "not", "retain"].join("-"));
  const exported = exportDetailedCsv(release([item({
    evidenceUrl: signedUrl.toString(),
  })]));
  const rawImport = exported.replace(
    "[REDACTED_SIGNED_URL]",
    signedUrl.toString(),
  );
  const restored = parseReleaseCsv(rawImport);
  assert.equal(restored.items[0].evidenceUrl, "[REDACTED_SIGNED_URL]");
  assert.doesNotMatch(JSON.stringify(restored), /do-not-retain/);
});

test("buyer export carries decision metrics but omits evidence details and free-form notes", () => {
  const output = exportBuyerCsv(release([item({
    title: "Buyer-visible change",
    evidenceUrl: "https://private.example.test/run/1",
    evidenceSource: "Internal CI",
    ticket: "PRIVATE-1",
    environment: "Secret sandbox",
    notes: "Internal investigation",
  })]));
  assert.match(output, /Buyer-visible change/);
  assert.match(output, /"GO"/);
  assert.doesNotMatch(output, /private\.example|Internal CI|PRIVATE-1|Secret sandbox|Internal investigation/);
  assert.equal(output.split("\r\n")[0].split(",").length, BUYER_CSV_HEADERS.length);
});

test("sample data is fictional, stable, independently mutable, and demonstrates evidence gaps", () => {
  const first = sampleRelease();
  const second = sampleRelease();
  assert.deepEqual(first, second);
  first.items[0].title = "Changed locally";
  assert.notEqual(first.items[0].title, second.items[0].title);
  const evaluated = evaluateRelease(second);
  assert.equal(evaluated.summary.recommendedDecision, "GO_WITH_EXCEPTIONS");
  assert.equal(evaluated.summary.proven, 1);
  assert.equal(evaluated.summary.stale, 1);
  assert.equal(evaluated.summary.needsMapping, 1);
});

test("published CSV header constants match generated exports", () => {
  assert.deepEqual(
    exportDetailedCsv(release()).slice(1).split("\r\n")[0],
    DETAILED_CSV_HEADERS.map((value) => `"${value}"`).join(","),
  );
  assert.deepEqual(
    exportBuyerCsv(release()).slice(1).split("\r\n")[0],
    BUYER_CSV_HEADERS.map((value) => `"${value}"`).join(","),
  );
});
