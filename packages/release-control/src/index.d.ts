export type ProofStatus =
  | "FAILED"
  | "NOT_MAPPED"
  | "NOT_EXECUTED"
  | "AWAITING_EVIDENCE"
  | "STALE"
  | "PROVEN";

export type ReleaseDecision = "DRAFT" | "GO" | "GO_WITH_EXCEPTIONS" | "NO_GO";
export type Risk = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" | "UNKNOWN";
export type EvidenceStatus = "MISSING" | "SUPPLIED" | "VERIFIED" | "FAILED";
export type ValidationStatus = "UNREVIEWED" | "VALIDATED" | "BLOCKED" | "EXCEPTION";
export type ValidationType = "OTHER" | "E2E" | "API" | "UI" | "SECURITY" | "INTEGRATION" | "DATA" | "MANUAL_REVIEW";
export type MappingStatus = "NOT_MAPPED" | "PROPOSED" | "APPROVED" | "NOT_REQUIRED";
export type SelectionStatus = "NOT_SELECTED" | "RECOMMENDED" | "APPROVED" | "EXECUTED";
export type OwnerAction = "FIX" | "ACCEPT" | "DEFER" | "MONITOR";

export interface ReleaseControlItem {
  id: string;
  changeId: string;
  title: string;
  risk: Risk;
  owner: string;
  ticket: string;
  evidenceUrl: string;
  evidenceSource: string;
  evidenceStatus: EvidenceStatus;
  validationStatus: ValidationStatus;
  validationTarget: string;
  validationType: ValidationType;
  mappingStatus: MappingStatus;
  selectionStatus: SelectionStatus;
  changeRecordedAt: string;
  evidenceCapturedAt: string;
  environment: string;
  action: OwnerAction;
  nextAction: string;
  exceptionExpiry: string;
  notes: string;
}

export interface ReleaseDraft {
  id: string;
  name: string;
  owner: string;
  targetDate: string;
  decision: ReleaseDecision;
  notes: string;
  createdAt: string;
  updatedAt: string;
  items: ReleaseControlItem[];
}

export interface ReleaseSummary {
  total: number;
  missingEvidence: number;
  missingOwner: number;
  blocked: number;
  exceptions: number;
  verified: number;
  highRiskOpen: number;
  proven: number;
  failed: number;
  stale: number;
  needsMapping: number;
  notExecuted: number;
  awaitingEvidence: number;
  statusCounts: Record<ProofStatus, number>;
  recommendedDecision: ReleaseDecision;
}

export interface EvaluatedRelease extends Omit<ReleaseDraft, "items"> {
  items: Array<ReleaseControlItem & { proofStatus: ProofStatus }>;
  summary: ReleaseSummary;
}

export declare const MAX_RELEASE_ITEMS: 1000;
export declare const MAX_CSV_BYTES: 5000000;
export declare const PROOF_STATUSES: readonly ProofStatus[];
export declare const RELEASE_DECISIONS: readonly ReleaseDecision[];
export declare const DETAILED_CSV_HEADERS: readonly string[];
export declare const BUYER_CSV_HEADERS: readonly string[];

export declare class ReleaseControlInputError extends Error {
  constructor(code: string, message: string, details?: Record<string, unknown>);
  code: string;
  field?: string;
  row?: number;
  column?: string;
  maximum?: number;
  allowed?: string[];
}

export declare function normalizeReleaseItem(input: unknown): ReleaseControlItem;
export declare function normalizeRelease(input: unknown): ReleaseDraft;
export declare function getProofStatus(input: unknown): ProofStatus;
export declare function summarizeRelease(input: unknown[] | { items?: unknown[] }): ReleaseSummary;
export declare function evaluateRelease(input: unknown): EvaluatedRelease;
export declare function parseReleaseCsv(source: string): ReleaseDraft;
export declare function exportDetailedCsv(input: unknown): string;
export declare function exportDetailedCsvTemplate(): string;
export declare function exportBuyerCsv(input: unknown): string;
export declare function sanitizeEvidenceUrl(value: unknown): string;
export declare function sampleRelease(): ReleaseDraft;
