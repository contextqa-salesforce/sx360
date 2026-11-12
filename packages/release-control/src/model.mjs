export const MAX_RELEASE_ITEMS = 1_000;
export const MAX_CSV_BYTES = 5_000_000;

export const PROOF_STATUSES = Object.freeze([
  "FAILED",
  "NOT_MAPPED",
  "NOT_EXECUTED",
  "AWAITING_EVIDENCE",
  "STALE",
  "PROVEN",
]);

export const RELEASE_DECISIONS = Object.freeze([
  "DRAFT",
  "GO",
  "GO_WITH_EXCEPTIONS",
  "NO_GO",
]);

const RISKS = Object.freeze(["CRITICAL", "HIGH", "MEDIUM", "LOW", "UNKNOWN"]);
const EVIDENCE_STATUSES = Object.freeze(["MISSING", "SUPPLIED", "VERIFIED", "FAILED"]);
const VALIDATION_STATUSES = Object.freeze(["UNREVIEWED", "VALIDATED", "BLOCKED", "EXCEPTION"]);
const VALIDATION_TYPES = Object.freeze([
  "OTHER",
  "E2E",
  "API",
  "UI",
  "SECURITY",
  "INTEGRATION",
  "DATA",
  "MANUAL_REVIEW",
]);
const MAPPING_STATUSES = Object.freeze(["NOT_MAPPED", "PROPOSED", "APPROVED", "NOT_REQUIRED"]);
const SELECTION_STATUSES = Object.freeze(["NOT_SELECTED", "RECOMMENDED", "APPROVED", "EXECUTED"]);
const ACTIONS = Object.freeze(["FIX", "ACCEPT", "DEFER", "MONITOR"]);

export class ReleaseControlInputError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = "ReleaseControlInputError";
    this.code = code;
    Object.assign(this, details);
  }
}

function record(value, field) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new ReleaseControlInputError("INVALID_OBJECT", `${field} must be an object.`);
  }
  return value;
}

function text(value, field, maximum, fallback = "", multiline = false) {
  if (value === undefined || value === null) return fallback;
  if (!["string", "number", "boolean"].includes(typeof value)) {
    throw new ReleaseControlInputError("INVALID_TEXT", `${field} must be text.`);
  }
  let output = String(value).replaceAll("\0", "");
  output = multiline
    ? output.replace(/\r\n?/g, "\n").replace(/[\u0001-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, " ").trim()
    : output.replace(/[\u0001-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim();
  if (output.length > maximum) {
    throw new ReleaseControlInputError(
      "TEXT_TOO_LONG",
      `${field} must contain at most ${maximum} characters.`,
      { field, maximum },
    );
  }
  return output;
}

function canonicalEnum(value, field, allowed, fallback, strict) {
  const candidate = text(value, field, 80, fallback)
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  if (allowed.includes(candidate)) return candidate;
  if (!strict) return fallback;
  throw new ReleaseControlInputError(
    "INVALID_ENUM",
    `${field} must be one of: ${allowed.join(", ")}.`,
    { field, allowed: [...allowed] },
  );
}

function timestamp(value, field, strict) {
  const output = text(value, field, 48);
  if (strict && output && !Number.isFinite(Date.parse(output))) {
    throw new ReleaseControlInputError("INVALID_DATE", `${field} must be a valid date or date-time.`, { field });
  }
  return output;
}

function calendarDate(value, field, strict) {
  const output = text(value, field, 32);
  if (strict && output) {
    const formatted = /^\d{4}-\d{2}-\d{2}$/.test(output);
    const parsed = formatted ? new Date(`${output}T00:00:00Z`) : null;
    const exact = parsed && Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === output;
    if (!exact) {
      throw new ReleaseControlInputError("INVALID_DATE", `${field} must use a real date in YYYY-MM-DD format.`, { field });
    }
  }
  return output;
}

export function normalizeReleaseItem(input, options = {}) {
  const value = record(input, "release item");
  const strict = options.strict === true;
  const title = text(value.title, "title", 300);
  if (strict && !title) {
    throw new ReleaseControlInputError("REQUIRED_FIELD", "title is required.", { field: "title" });
  }
  return {
    id: text(value.id, "id", 200),
    changeId: text(value.changeId, "changeId", 300),
    title,
    risk: canonicalEnum(value.risk, "risk", RISKS, "UNKNOWN", strict),
    owner: text(value.owner, "owner", 180),
    ticket: text(value.ticket, "ticket", 600),
    evidenceUrl: text(value.evidenceUrl, "evidenceUrl", 2_000),
    evidenceSource: text(value.evidenceSource, "evidenceSource", 180),
    evidenceStatus: canonicalEnum(value.evidenceStatus, "evidenceStatus", EVIDENCE_STATUSES, "MISSING", strict),
    validationStatus: canonicalEnum(value.validationStatus, "validationStatus", VALIDATION_STATUSES, "UNREVIEWED", strict),
    validationTarget: text(value.validationTarget, "validationTarget", 600),
    validationType: canonicalEnum(value.validationType, "validationType", VALIDATION_TYPES, "OTHER", strict),
    mappingStatus: canonicalEnum(value.mappingStatus, "mappingStatus", MAPPING_STATUSES, "NOT_MAPPED", strict),
    selectionStatus: canonicalEnum(value.selectionStatus, "selectionStatus", SELECTION_STATUSES, "NOT_SELECTED", strict),
    changeRecordedAt: timestamp(value.changeRecordedAt, "changeRecordedAt", strict),
    evidenceCapturedAt: timestamp(value.evidenceCapturedAt, "evidenceCapturedAt", strict),
    environment: text(value.environment, "environment", 180),
    action: canonicalEnum(value.action, "action", ACTIONS, "FIX", strict),
    nextAction: text(value.nextAction, "nextAction", 2_000, "", true),
    exceptionExpiry: calendarDate(value.exceptionExpiry, "exceptionExpiry", strict),
    notes: text(value.notes, "notes", 8_000, "", true),
  };
}

export function normalizeRelease(input, options = {}) {
  const value = record(input, "release");
  const strict = options.strict === true;
  const rawItems = value.items ?? [];
  if (!Array.isArray(rawItems)) {
    throw new ReleaseControlInputError("INVALID_ITEMS", "items must be an array.");
  }
  if (rawItems.length > MAX_RELEASE_ITEMS) {
    throw new ReleaseControlInputError(
      "TOO_MANY_ITEMS",
      `A release can contain at most ${MAX_RELEASE_ITEMS} items.`,
      { maximum: MAX_RELEASE_ITEMS },
    );
  }
  const name = text(value.name, "name", 240);
  if (strict && !name) {
    throw new ReleaseControlInputError("REQUIRED_FIELD", "name is required.", { field: "name" });
  }
  return {
    id: text(value.id, "id", 200),
    name,
    owner: text(value.owner, "owner", 180),
    targetDate: calendarDate(value.targetDate, "targetDate", strict),
    decision: canonicalEnum(value.decision, "decision", RELEASE_DECISIONS, "DRAFT", strict),
    notes: text(value.notes, "releaseNotes", 8_000, "", true),
    createdAt: timestamp(value.createdAt, "createdAt", strict),
    updatedAt: timestamp(value.updatedAt, "updatedAt", strict),
    items: rawItems.map((item) => normalizeReleaseItem(item, { strict })),
  };
}

/**
 * A provider-neutral, fail-closed view of manually recorded evidence. A URL
 * alone never counts as proof: the validation must be mapped, executed,
 * verified, validated, and no older than the recorded change.
 */
export function getProofStatus(input) {
  const item = normalizeReleaseItem(input);
  if (item.validationStatus === "BLOCKED" || item.evidenceStatus === "FAILED") return "FAILED";
  if (!["APPROVED", "NOT_REQUIRED"].includes(item.mappingStatus)) return "NOT_MAPPED";
  if (item.selectionStatus !== "EXECUTED") return "NOT_EXECUTED";
  if (item.evidenceStatus !== "VERIFIED" || item.validationStatus !== "VALIDATED") return "AWAITING_EVIDENCE";
  const changedAt = Date.parse(item.changeRecordedAt);
  const capturedAt = Date.parse(item.evidenceCapturedAt);
  if (!Number.isFinite(capturedAt)) return "AWAITING_EVIDENCE";
  return Number.isFinite(changedAt) && capturedAt < changedAt ? "STALE" : "PROVEN";
}

export function summarizeRelease(input) {
  const rawItems = Array.isArray(input) ? input : record(input, "release").items ?? [];
  if (!Array.isArray(rawItems)) {
    throw new ReleaseControlInputError("INVALID_ITEMS", "items must be an array.");
  }
  if (rawItems.length > MAX_RELEASE_ITEMS) {
    throw new ReleaseControlInputError("TOO_MANY_ITEMS", `A release can contain at most ${MAX_RELEASE_ITEMS} items.`);
  }
  const items = rawItems.map((item) => normalizeReleaseItem(item));
  const proofStatuses = items.map(getProofStatus);
  const statusCounts = Object.fromEntries(PROOF_STATUSES.map((status) => [status, 0]));
  for (const status of proofStatuses) statusCounts[status] += 1;
  const total = items.length;
  const summary = {
    total,
    missingEvidence: items.filter((item) => item.evidenceStatus === "MISSING").length,
    missingOwner: items.filter((item) => !item.owner).length,
    blocked: items.filter((item) => item.validationStatus === "BLOCKED").length,
    exceptions: items.filter((item) => item.validationStatus === "EXCEPTION").length,
    verified: items.filter((item) => item.evidenceStatus === "VERIFIED" && item.validationStatus === "VALIDATED").length,
    highRiskOpen: items.filter((item, index) => ["CRITICAL", "HIGH"].includes(item.risk) && proofStatuses[index] !== "PROVEN").length,
    proven: statusCounts.PROVEN,
    failed: statusCounts.FAILED,
    stale: statusCounts.STALE,
    needsMapping: statusCounts.NOT_MAPPED,
    notExecuted: statusCounts.NOT_EXECUTED,
    awaitingEvidence: statusCounts.AWAITING_EVIDENCE,
    statusCounts,
  };
  const hasProofGap = summary.proven !== summary.total;
  const recommendedDecision = total === 0
    ? "DRAFT"
    : summary.failed > 0 || summary.blocked > 0
      ? "NO_GO"
      : hasProofGap || summary.missingOwner > 0 || summary.exceptions > 0 || summary.highRiskOpen > 0
        ? "GO_WITH_EXCEPTIONS"
        : "GO";
  return { ...summary, recommendedDecision };
}

export function evaluateRelease(input) {
  const release = normalizeRelease(input);
  const items = release.items.map((item) => ({ ...item, proofStatus: getProofStatus(item) }));
  return { ...release, items, summary: summarizeRelease(items) };
}
