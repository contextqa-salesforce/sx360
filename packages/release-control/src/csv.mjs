import {
  MAX_CSV_BYTES,
  MAX_RELEASE_ITEMS,
  PROOF_STATUSES,
  RELEASE_DECISIONS,
  ReleaseControlInputError,
  evaluateRelease,
  normalizeRelease,
  normalizeReleaseItem,
} from "./model.mjs";
import { sanitizeEvidenceUrl, spreadsheetSafeCell } from "./security.mjs";

export const DETAILED_CSV_HEADERS = Object.freeze([
  "Release",
  "Target date",
  "Recorded decision",
  "Recommended decision",
  "Release owner",
  "Release notes",
  "Change ID",
  "Change",
  "Risk",
  "Validation target",
  "Validation type",
  "Mapping",
  "Selection",
  "Proof status",
  "Environment",
  "Change recorded",
  "Evidence captured",
  "Accountable owner",
  "Ticket / PR",
  "Evidence URL",
  "Evidence source",
  "Evidence status",
  "Validation",
  "Action",
  "Exception expiry",
  "Next action",
  "Notes",
]);

export const BUYER_CSV_HEADERS = Object.freeze([
  "Release",
  "Target date",
  "Recommended decision",
  "Recorded decision",
  "Decision owner",
  "Total changes",
  "Proven",
  "Failed",
  "Stale",
  "Needs mapping",
  "Not executed",
  "Awaiting evidence",
  "Missing owner",
  "High-risk open",
  "Exceptions",
  "Change",
  "Risk",
  "Proof status",
  "Accountable owner",
  "Action",
  "Next action",
  "Exception expiry",
]);

function csv(rows) {
  return `\uFEFF${rows.map((row) => row.map(spreadsheetSafeCell).join(",")).join("\r\n")}\r\n`;
}

export function exportDetailedCsv(input) {
  const release = evaluateRelease(input);
  const rows = release.items.map((item) => [
    release.name,
    release.targetDate,
    release.decision,
    release.summary.recommendedDecision,
    release.owner,
    release.notes,
    item.changeId,
    item.title,
    item.risk,
    item.validationTarget,
    item.validationType,
    item.mappingStatus,
    item.selectionStatus,
    item.proofStatus,
    item.environment,
    item.changeRecordedAt,
    item.evidenceCapturedAt,
    item.owner,
    item.ticket,
    sanitizeEvidenceUrl(item.evidenceUrl),
    item.evidenceSource,
    item.evidenceStatus,
    item.validationStatus,
    item.action,
    item.exceptionExpiry,
    item.nextAction,
    item.notes,
  ]);
  return csv([DETAILED_CSV_HEADERS, ...rows]);
}

/** Return an importable starter row without using or uploading customer data. */
export function exportDetailedCsvTemplate() {
  return exportDetailedCsv({
    name: "Replace with release name",
    owner: "",
    targetDate: "",
    decision: "DRAFT",
    notes: "Replace the starter values, keep the header row unchanged, and use no more than 1000 changes.",
    items: [{
      title: "Replace with a Salesforce change",
      risk: "MEDIUM",
      mappingStatus: "NOT_MAPPED",
      selectionStatus: "NOT_SELECTED",
      evidenceStatus: "MISSING",
      validationStatus: "UNREVIEWED",
      validationType: "OTHER",
      action: "FIX",
    }],
  });
}

export function exportBuyerCsv(input) {
  const release = evaluateRelease(input);
  const reportItems = release.items.length ? release.items : [{
    title: "",
    risk: "",
    proofStatus: "",
    owner: "",
    action: "",
    nextAction: "",
    exceptionExpiry: "",
  }];
  const rows = reportItems.map((item) => [
    release.name,
    release.targetDate,
    release.summary.recommendedDecision,
    release.decision,
    release.owner,
    release.summary.total,
    release.summary.proven,
    release.summary.failed,
    release.summary.stale,
    release.summary.needsMapping,
    release.summary.notExecuted,
    release.summary.awaitingEvidence,
    release.summary.missingOwner,
    release.summary.highRiskOpen,
    release.summary.exceptions,
    item.title,
    item.risk,
    item.proofStatus,
    item.owner,
    item.action,
    item.nextAction,
    item.exceptionExpiry,
  ]);
  return csv([BUYER_CSV_HEADERS, ...rows]);
}

export function parseReleaseCsv(source) {
  if (typeof source !== "string") {
    throw new ReleaseControlInputError("INVALID_CSV", "CSV input must be text.");
  }
  const content = source.startsWith("\uFEFF") ? source.slice(1) : source;
  if (new TextEncoder().encode(content).byteLength > MAX_CSV_BYTES) {
    throw new ReleaseControlInputError(
      "CSV_TOO_LARGE",
      `CSV input must contain at most ${MAX_CSV_BYTES} bytes.`,
      { maximum: MAX_CSV_BYTES },
    );
  }
  const rows = parseRows(content);
  while (rows.length > 0 && rows.at(-1).every((cell) => cell === "")) rows.pop();
  if (rows.length < 2) {
    throw new ReleaseControlInputError("EMPTY_CSV", "CSV input must include a header and at least one release item.");
  }
  assertHeaders(rows[0]);
  const dataRows = rows.slice(1);
  if (dataRows.length > MAX_RELEASE_ITEMS) {
    throw new ReleaseControlInputError(
      "TOO_MANY_ITEMS",
      `CSV input can contain at most ${MAX_RELEASE_ITEMS} release items.`,
      { maximum: MAX_RELEASE_ITEMS },
    );
  }
  const expectedRelease = dataRows[0].slice(0, 6);
  const items = dataRows.map((row, index) => {
    const rowNumber = index + 2;
    if (row.length !== DETAILED_CSV_HEADERS.length) {
      throw csvError("CSV_COLUMN_COUNT", `Row ${rowNumber} must contain exactly ${DETAILED_CSV_HEADERS.length} columns.`, rowNumber);
    }
    if (row.every((cell) => cell === "")) {
      throw csvError("EMPTY_CSV_ROW", `Row ${rowNumber} is empty. Remove blank rows inside the data.`, rowNumber);
    }
    for (let column = 0; column < expectedRelease.length; column += 1) {
      if (row[column] !== expectedRelease[column]) {
        throw csvError(
          "INCONSISTENT_RELEASE",
          `Row ${rowNumber} has a different ${DETAILED_CSV_HEADERS[column]} value. Import one release per CSV.`,
          rowNumber,
          DETAILED_CSV_HEADERS[column],
        );
      }
    }
    if (row[13] && !PROOF_STATUSES.includes(row[13].trim().toUpperCase())) {
      throw csvError("INVALID_PROOF_STATUS", `Row ${rowNumber} contains an unknown Proof status.`, rowNumber, "Proof status");
    }
    if (row[3] && !RELEASE_DECISIONS.includes(row[3].trim().toUpperCase())) {
      throw csvError("INVALID_DECISION", `Row ${rowNumber} contains an unknown Recommended decision.`, rowNumber, "Recommended decision");
    }
    const rawItem = {
      changeId: row[6],
      title: row[7],
      risk: row[8],
      validationTarget: row[9],
      validationType: row[10],
      mappingStatus: row[11],
      selectionStatus: row[12],
      environment: row[14],
      changeRecordedAt: row[15],
      evidenceCapturedAt: row[16],
      owner: row[17],
      ticket: row[18],
      evidenceUrl: sanitizeEvidenceUrl(row[19]),
      evidenceSource: row[20],
      evidenceStatus: row[21],
      validationStatus: row[22],
      action: row[23],
      exceptionExpiry: row[24],
      nextAction: row[25],
      notes: row[26],
    };
    try {
      return normalizeReleaseItem(rawItem, { strict: true });
    } catch (error) {
      if (error instanceof ReleaseControlInputError) {
        if (error.row === undefined) error.row = rowNumber;
        throw error;
      }
      throw csvError("INVALID_CSV_ROW", `Row ${rowNumber} could not be normalized.`, rowNumber);
    }
  });
  try {
    return normalizeRelease({
      name: expectedRelease[0],
      targetDate: expectedRelease[1],
      decision: expectedRelease[2],
      owner: expectedRelease[4],
      notes: expectedRelease[5],
      items,
    }, { strict: true });
  } catch (error) {
    if (error instanceof ReleaseControlInputError) throw error;
    throw new ReleaseControlInputError("INVALID_CSV", "CSV input could not be normalized.");
  }
}

function assertHeaders(headers) {
  if (headers.length !== DETAILED_CSV_HEADERS.length) {
    throw new ReleaseControlInputError(
      "CSV_HEADER_MISMATCH",
      `CSV must use the ${DETAILED_CSV_HEADERS.length}-column SX360 detailed register template.`,
    );
  }
  for (let index = 0; index < DETAILED_CSV_HEADERS.length; index += 1) {
    if (headers[index] !== DETAILED_CSV_HEADERS[index]) {
      throw new ReleaseControlInputError(
        "CSV_HEADER_MISMATCH",
        `Column ${index + 1} must be named "${DETAILED_CSV_HEADERS[index]}".`,
        { column: DETAILED_CSV_HEADERS[index] },
      );
    }
  }
}

function parseRows(content) {
  if (content.includes("\0")) {
    throw new ReleaseControlInputError("INVALID_CSV", "CSV input cannot contain null bytes.");
  }
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  let closedQuote = false;
  for (let index = 0; index < content.length; index += 1) {
    const character = content[index];
    if (quoted) {
      if (character === '"') {
        if (content[index + 1] === '"') {
          field += '"';
          index += 1;
        } else {
          quoted = false;
          closedQuote = true;
        }
      } else {
        field += character;
      }
      continue;
    }
    if (closedQuote) {
      if (character === ",") {
        row.push(field);
        field = "";
        closedQuote = false;
        continue;
      }
      if (character === "\r" || character === "\n") {
        row.push(field);
        rows.push(row);
        row = [];
        field = "";
        closedQuote = false;
        if (character === "\r" && content[index + 1] === "\n") index += 1;
        if (rows.length > MAX_RELEASE_ITEMS + 2) throw tooManyRows();
        continue;
      }
      throw new ReleaseControlInputError("MALFORMED_CSV", "Unexpected text after a closing quote.");
    }
    if (character === '"') {
      if (field) throw new ReleaseControlInputError("MALFORMED_CSV", "A quote may only begin an empty CSV field.");
      quoted = true;
    } else if (character === ",") {
      row.push(field);
      field = "";
    } else if (character === "\r" || character === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
      if (character === "\r" && content[index + 1] === "\n") index += 1;
      if (rows.length > MAX_RELEASE_ITEMS + 2) throw tooManyRows();
    } else {
      field += character;
    }
  }
  if (quoted) throw new ReleaseControlInputError("MALFORMED_CSV", "CSV input contains an unclosed quote.");
  if (closedQuote || field || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

function csvError(code, message, row, column) {
  return new ReleaseControlInputError(code, message, { row, ...(column ? { column } : {}) });
}

function tooManyRows() {
  return new ReleaseControlInputError(
    "TOO_MANY_ITEMS",
    `CSV input can contain at most ${MAX_RELEASE_ITEMS} release items.`,
    { maximum: MAX_RELEASE_ITEMS },
  );
}
