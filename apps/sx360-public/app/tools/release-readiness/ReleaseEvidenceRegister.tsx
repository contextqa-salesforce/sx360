"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from "react";
import {
  evaluateRelease,
  exportBuyerCsv,
  exportDetailedCsv,
  getProofStatus,
  normalizeRelease,
  normalizeReleaseItem,
  parseReleaseCsv,
  sampleRelease,
  type ReleaseControlItem,
  type ReleaseDecision,
  type ReleaseDraft,
} from "@sx360/release-control";
import TrackedLink from "../../_components/TrackedLink";
import { trackFunnelEvent } from "@/lib/funnel-client";
import {
  BASELINE_EXPERIMENT,
  type FunnelTouchpoint,
} from "@/lib/funnel";
import { contextQaUrl } from "@/lib/site";
import styles from "./page.module.css";

const STORAGE_KEY = "sx360.release-evidence-register.v1";
const PAGE_SIZE = 10;

type StoredVersion = {
  id: string;
  savedAt: string;
  release: ReleaseDraft;
};

const touchpoints = {
  started: {
    eventName: "release_register_started",
    placement: "release_register.workspace",
    assetId: "release-evidence-register",
    assetVersion: "0.1.0",
    ...BASELINE_EXPERIMENT,
    destination: "internal",
  },
  imported: {
    eventName: "changes_imported",
    placement: "release_register.csv_import",
    assetId: "release-evidence-register",
    assetVersion: "0.1.0",
    ...BASELINE_EXPERIMENT,
    destination: "internal",
  },
  completed: {
    eventName: "assessment_completed",
    placement: "release_register.save_version",
    assetId: "release-evidence-register",
    assetVersion: "0.1.0",
    ...BASELINE_EXPERIMENT,
    destination: "internal",
  },
  exported: {
    eventName: "report_exported",
    placement: "release_register.export",
    assetId: "release-evidence-register",
    assetVersion: "0.1.0",
    ...BASELINE_EXPERIMENT,
    destination: "download",
  },
  managedEvidence: {
    eventName: "managed_evidence_click",
    placement: "release_register.managed_evidence",
    assetId: "release-evidence-register",
    assetVersion: "0.1.0",
    ...BASELINE_EXPERIMENT,
    destination: "contextqa_demo",
  },
} as const satisfies Record<string, FunnelTouchpoint>;

function emptyRelease(): ReleaseDraft {
  return normalizeRelease({
    name: "",
    owner: "",
    targetDate: "",
    decision: "DRAFT",
    notes: "",
    items: [],
  });
}

function newItem(): ReleaseControlItem {
  return normalizeReleaseItem({
    id: globalThis.crypto?.randomUUID?.() ?? `item-${Date.now()}`,
    title: "New Salesforce change",
    risk: "MEDIUM",
    changeRecordedAt: new Date().toISOString(),
    mappingStatus: "NOT_MAPPED",
    selectionStatus: "NOT_SELECTED",
    evidenceStatus: "MISSING",
    validationStatus: "UNREVIEWED",
    validationType: "OTHER",
    action: "FIX",
  });
}

function label(value: string): string {
  return value
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function safeFileName(value: string): string {
  return (
    value
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "release"
  ).slice(0, 80);
}

function downloadCsv(csv: string, fileName: string) {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const href = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = href;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(href);
}

function readStoredVersions(value: string | null): StoredVersion[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .slice(0, 20)
      .flatMap((entry) => {
        if (!entry || typeof entry !== "object" || Array.isArray(entry)) return [];
        const candidate = entry as Record<string, unknown>;
        if (typeof candidate.id !== "string" || typeof candidate.savedAt !== "string") return [];
        try {
          return [{
            id: candidate.id,
            savedAt: candidate.savedAt,
            release: normalizeRelease(candidate.release),
          }];
        } catch {
          return [];
        }
      });
  } catch {
    return [];
  }
}

function nowId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `version-${Date.now()}`;
}

export default function ReleaseEvidenceRegister({
  initialLocation,
}: {
  initialLocation: string;
}) {
  const [draft, setDraft] = useState<ReleaseDraft>(emptyRelease);
  const [history, setHistory] = useState<StoredVersion[]>([]);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [riskFilter, setRiskFilter] = useState("ALL");
  const [proofFilter, setProofFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("RISK");
  const [page, setPage] = useState(1);
  const [feedback, setFeedback] = useState("");
  const [hydrated, setHydrated] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const editor = useRef<HTMLDivElement>(null);
  const startedTracked = useRef(false);
  const completedTracked = useRef(false);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      let stored: StoredVersion[] = [];
      try {
        stored = readStoredVersions(window.localStorage.getItem(STORAGE_KEY));
      } catch {
        // Browser storage can be unavailable; the current session still works.
      }
      setHistory(stored);
      if (stored[0]) setDraft(stored[0].release);
      setHydrated(true);
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const evaluated = useMemo(() => evaluateRelease(draft), [draft]);
  const summary = evaluated.summary;
  const indexedItems = useMemo(
    () => evaluated.items.map((item, index) => ({ item, index })),
    [evaluated.items],
  );

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    const riskRank: Record<string, number> = {
      CRITICAL: 0,
      HIGH: 1,
      MEDIUM: 2,
      LOW: 3,
      UNKNOWN: 4,
    };
    const proofRank: Record<string, number> = {
      FAILED: 0,
      STALE: 1,
      NOT_MAPPED: 2,
      NOT_EXECUTED: 3,
      AWAITING_EVIDENCE: 4,
      PROVEN: 5,
    };
    return indexedItems
      .filter(({ item }) => {
        const matchesQuery = !query || [item.title, item.owner, item.validationTarget, item.nextAction]
          .some((value) => value.toLowerCase().includes(query));
        const matchesRisk = riskFilter === "ALL" || item.risk === riskFilter;
        const matchesProof = proofFilter === "ALL" || item.proofStatus === proofFilter;
        return matchesQuery && matchesRisk && matchesProof;
      })
      .sort((left, right) => {
        if (sortBy === "TITLE") return left.item.title.localeCompare(right.item.title);
        if (sortBy === "PROOF") {
          return (proofRank[left.item.proofStatus] ?? 99) - (proofRank[right.item.proofStatus] ?? 99);
        }
        return (riskRank[left.item.risk] ?? 99) - (riskRank[right.item.risk] ?? 99);
      });
  }, [indexedItems, proofFilter, riskFilter, search, sortBy]);

  const pageCount = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const visibleItems = filteredItems.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  function trackStarted() {
    if (startedTracked.current) return;
    startedTracked.current = true;
    void trackFunnelEvent(touchpoints.started);
  }

  function setReleaseField<Key extends keyof ReleaseDraft>(
    key: Key,
    value: ReleaseDraft[Key],
  ) {
    trackStarted();
    setDraft((current) => normalizeRelease({ ...current, [key]: value }));
  }

  function updateItem(
    index: number,
    key: keyof ReleaseControlItem,
    value: string,
  ) {
    trackStarted();
    setDraft((current) => normalizeRelease({
      ...current,
      items: current.items.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [key]: value } : item,
      ),
    }));
  }

  function loadSample() {
    trackStarted();
    const release = sampleRelease();
    setDraft(release);
    setSelectedIndex(0);
    setFeedback("Sample loaded. Review the proof states, then replace it with your own change list.");
  }

  function addManualItem() {
    trackStarted();
    setDraft((current) => normalizeRelease({ ...current, items: [...current.items, newItem()] }));
    setSelectedIndex(draft.items.length);
    setFeedback("Manual change added. Complete its owner, validation, and evidence fields.");
    requestAnimationFrame(() => editor.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  async function importCsv(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > 2_000_000) {
      setFeedback("Import rejected: the CSV must be 2 MB or smaller.");
      return;
    }
    try {
      const imported = parseReleaseCsv(await file.text());
      trackStarted();
      setDraft(imported);
      setSelectedIndex(imported.items.length ? 0 : null);
      setFeedback(`Imported ${imported.items.length} change${imported.items.length === 1 ? "" : "s"}. Review before saving a version.`);
      void trackFunnelEvent(touchpoints.imported);
    } catch (error) {
      setFeedback(error instanceof Error ? `Import rejected: ${error.message}` : "Import rejected.");
    }
  }

  function saveVersion() {
    if (!draft.name.trim()) {
      setFeedback("Name the release before saving a version.");
      return;
    }
    if (!draft.items.length) {
      setFeedback("Add at least one change before saving a version.");
      return;
    }
    const version: StoredVersion = {
      id: nowId(),
      savedAt: new Date().toISOString(),
      release: normalizeRelease(draft),
    };
    const next = [version, ...history].slice(0, 20);
    setHistory(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setFeedback("Version saved in this browser. No register data was uploaded.");
    } catch {
      setFeedback("Version kept for this session, but browser storage is unavailable.");
    }
    if (!completedTracked.current) {
      completedTracked.current = true;
      void trackFunnelEvent(touchpoints.completed);
    }
  }

  function loadVersion(version: StoredVersion) {
    setDraft(normalizeRelease(version.release));
    setSelectedIndex(null);
    setFeedback(`Loaded the version saved ${new Date(version.savedAt).toLocaleString()}.`);
  }

  function clearLocalData() {
    if (!window.confirm("Clear all locally saved release versions from this browser?")) return;
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // State is cleared below even if storage is unavailable.
    }
    setHistory([]);
    setDraft(emptyRelease());
    setSelectedIndex(null);
    setFeedback("Local release history cleared.");
  }

  function exportReport(kind: "buyer" | "detailed") {
    if (!draft.items.length) return;
    const slug = safeFileName(draft.name);
    const csv = kind === "buyer" ? exportBuyerCsv(draft) : exportDetailedCsv(draft);
    downloadCsv(csv, `sx360-${slug}-${kind === "buyer" ? "decision-packet" : "evidence-register"}.csv`);
    setFeedback(`${kind === "buyer" ? "Buyer-safe decision packet" : "Detailed evidence register"} downloaded.`);
    void trackFunnelEvent(touchpoints.exported);
  }

  function downloadTemplate() {
    downloadCsv(exportDetailedCsv(sampleRelease()), "sx360-release-evidence-sample.csv");
    setFeedback("Importable sample CSV downloaded. Keep its headers unchanged and replace the fictional rows.");
  }

  function removeItem(index: number) {
    setDraft((current) => normalizeRelease({
      ...current,
      items: current.items.filter((_, itemIndex) => itemIndex !== index),
    }));
    setSelectedIndex(null);
    setFeedback("Change removed from the working register.");
  }

  const selected = selectedIndex === null ? null : evaluated.items[selectedIndex] ?? null;

  return (
    <section className={styles.workspace} aria-labelledby="workspace-title">
      <div className={styles.workspaceTop}>
        <div>
          <p className={styles.eyebrow}>Release workspace</p>
          <h2 id="workspace-title">Know what changed. Prove what was tested.</h2>
          <p>
            Start with synthetic sample data, a manual row, or the exact CSV
            template. The recommendation is conservative and deterministic.
          </p>
        </div>
        <div className={styles.startActions}>
          <button className={styles.primaryButton} onClick={loadSample} type="button">Load realistic sample</button>
          <button className={styles.secondaryButton} onClick={addManualItem} type="button">Add manual change</button>
          <button className={styles.secondaryButton} onClick={() => fileInput.current?.click()} type="button">Import CSV</button>
          <button className={styles.textButton} onClick={downloadTemplate} type="button">Download sample CSV</button>
          <input ref={fileInput} accept=".csv,text/csv" className={styles.fileInput} onChange={importCsv} type="file" />
        </div>
      </div>

      <div className={styles.decisionStrip}>
        <div className={styles.decisionRecommendation}>
          <span>Recommended posture</span>
          <strong data-decision={summary.recommendedDecision}>{label(summary.recommendedDecision)}</strong>
          <small>A human release owner records the final decision.</small>
        </div>
        <div><strong>{summary.total}</strong><span>changes</span></div>
        <div><strong>{summary.proven}</strong><span>proven</span></div>
        <div><strong>{summary.stale}</strong><span>stale</span></div>
        <div><strong>{summary.needsMapping}</strong><span>unmapped</span></div>
        <div><strong>{summary.blocked}</strong><span>blocked</span></div>
        <div><strong>{summary.missingOwner}</strong><span>no owner</span></div>
      </div>

      <div className={styles.releaseFields}>
        <label>
          <span>Release name</span>
          <input maxLength={240} onChange={(event) => setReleaseField("name", event.target.value)} placeholder="Q3 Salesforce release" value={draft.name} />
        </label>
        <label>
          <span>Decision owner</span>
          <input maxLength={180} onChange={(event) => setReleaseField("owner", event.target.value)} placeholder="Release manager" value={draft.owner} />
        </label>
        <label>
          <span>Target date</span>
          <input onChange={(event) => setReleaseField("targetDate", event.target.value)} type="date" value={draft.targetDate} />
        </label>
        <label>
          <span>Recorded decision</span>
          <select onChange={(event) => setReleaseField("decision", event.target.value as ReleaseDecision)} value={draft.decision}>
            <option value="DRAFT">Draft</option>
            <option value="GO">Go</option>
            <option value="GO_WITH_EXCEPTIONS">Go with exceptions</option>
            <option value="NO_GO">No-go</option>
          </select>
        </label>
      </div>

      <div className={styles.tableCard}>
        <div className={styles.tableHeader}>
          <div>
            <h3>Current change and evidence register</h3>
            <p>{filteredItems.length} of {evaluated.items.length} changes visible</p>
          </div>
          <div className={styles.filters}>
            <label><span>Search changes</span><input onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Title, owner, validation…" value={search} /></label>
            <label><span>Risk</span><select onChange={(event) => { setRiskFilter(event.target.value); setPage(1); }} value={riskFilter}><option value="ALL">All risks</option><option>CRITICAL</option><option>HIGH</option><option>MEDIUM</option><option>LOW</option><option>UNKNOWN</option></select></label>
            <label><span>Proof</span><select onChange={(event) => { setProofFilter(event.target.value); setPage(1); }} value={proofFilter}><option value="ALL">All proof states</option><option>FAILED</option><option>NOT_MAPPED</option><option>NOT_EXECUTED</option><option>AWAITING_EVIDENCE</option><option>STALE</option><option>PROVEN</option></select></label>
            <label><span>Sort</span><select onChange={(event) => { setSortBy(event.target.value); setPage(1); }} value={sortBy}><option value="RISK">Highest risk</option><option value="PROOF">Proof gap</option><option value="TITLE">Change title</option></select></label>
          </div>
        </div>

        <div className={styles.tableWrap}>
          <table>
            <thead><tr><th>Risk</th><th>Change</th><th>Proof</th><th>Owner</th><th>Next action</th><th><span className={styles.srOnly}>Actions</span></th></tr></thead>
            <tbody>
              {visibleItems.map(({ item, index }) => (
                <tr key={item.id || item.changeId || `${item.title}-${index}`}>
                  <td><span className={styles.risk} data-risk={item.risk}>{label(item.risk)}</span></td>
                  <td><strong>{item.title}</strong><small>{item.validationTarget || "No validation target mapped"}</small></td>
                  <td><span className={styles.proof} data-proof={item.proofStatus}>{label(item.proofStatus)}</span></td>
                  <td>{item.owner || <em>Unassigned</em>}</td>
                  <td>{item.nextAction || <em>Not recorded</em>}</td>
                  <td><button className={styles.reviewButton} onClick={() => { setSelectedIndex(index); requestAnimationFrame(() => editor.current?.scrollIntoView({ behavior: "smooth", block: "start" })); }} type="button">Review</button></td>
                </tr>
              ))}
            </tbody>
          </table>
          {!visibleItems.length ? <div className={styles.emptyState}><strong>No changes match these filters.</strong><p>Clear filters, load the sample, import a CSV, or add a manual change.</p></div> : null}
        </div>

        <div className={styles.pagination}>
          <span>Page {currentPage} of {pageCount}</span>
          <div>
            <button disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)} type="button">Previous</button>
            <button disabled={currentPage >= pageCount} onClick={() => setPage(currentPage + 1)} type="button">Next</button>
          </div>
        </div>
      </div>

      {selected && selectedIndex !== null ? (
        <div className={styles.editor} ref={editor}>
          <div className={styles.editorHeader}>
            <div><p className={styles.eyebrow}>Evidence review</p><h3>{selected.title}</h3><span className={styles.proof} data-proof={getProofStatus(selected)}>{label(getProofStatus(selected))}</span></div>
            <button aria-label="Close evidence editor" onClick={() => setSelectedIndex(null)} type="button">×</button>
          </div>
          <div className={styles.editorGrid}>
            <label className={styles.wide}><span>Change title</span><input maxLength={300} onChange={(event) => updateItem(selectedIndex, "title", event.target.value)} value={selected.title} /></label>
            <label><span>Risk</span><select onChange={(event) => updateItem(selectedIndex, "risk", event.target.value)} value={selected.risk}><option>CRITICAL</option><option>HIGH</option><option>MEDIUM</option><option>LOW</option><option>UNKNOWN</option></select></label>
            <label><span>Accountable owner</span><input maxLength={180} onChange={(event) => updateItem(selectedIndex, "owner", event.target.value)} placeholder="Name or role" value={selected.owner} /></label>
            <label className={styles.wide}><span>Validation target</span><input maxLength={600} onChange={(event) => updateItem(selectedIndex, "validationTarget", event.target.value)} placeholder="Named test, checklist, review, or control" value={selected.validationTarget} /></label>
            <label><span>Validation type</span><select onChange={(event) => updateItem(selectedIndex, "validationType", event.target.value)} value={selected.validationType}><option>OTHER</option><option>E2E</option><option>API</option><option>UI</option><option>SECURITY</option><option>INTEGRATION</option><option>DATA</option><option>MANUAL_REVIEW</option></select></label>
            <label><span>Environment</span><input maxLength={180} onChange={(event) => updateItem(selectedIndex, "environment", event.target.value)} placeholder="UAT, preview sandbox…" value={selected.environment} /></label>
            <label><span>Mapping status</span><select onChange={(event) => updateItem(selectedIndex, "mappingStatus", event.target.value)} value={selected.mappingStatus}><option>NOT_MAPPED</option><option>PROPOSED</option><option>APPROVED</option><option>NOT_REQUIRED</option></select></label>
            <label><span>Selection status</span><select onChange={(event) => updateItem(selectedIndex, "selectionStatus", event.target.value)} value={selected.selectionStatus}><option>NOT_SELECTED</option><option>RECOMMENDED</option><option>APPROVED</option><option>EXECUTED</option></select></label>
            <label><span>Change recorded</span><input onChange={(event) => updateItem(selectedIndex, "changeRecordedAt", event.target.value)} type="datetime-local" value={selected.changeRecordedAt.slice(0, 16)} /></label>
            <label><span>Evidence captured</span><input onChange={(event) => updateItem(selectedIndex, "evidenceCapturedAt", event.target.value)} type="datetime-local" value={selected.evidenceCapturedAt.slice(0, 16)} /></label>
            <label><span>Evidence status</span><select onChange={(event) => updateItem(selectedIndex, "evidenceStatus", event.target.value)} value={selected.evidenceStatus}><option>MISSING</option><option>SUPPLIED</option><option>VERIFIED</option><option>FAILED</option></select></label>
            <label><span>Validation result</span><select onChange={(event) => updateItem(selectedIndex, "validationStatus", event.target.value)} value={selected.validationStatus}><option>UNREVIEWED</option><option>VALIDATED</option><option>BLOCKED</option><option>EXCEPTION</option></select></label>
            <label><span>Evidence source</span><input maxLength={180} onChange={(event) => updateItem(selectedIndex, "evidenceSource", event.target.value)} placeholder="CI, manual review, test runner…" value={selected.evidenceSource} /></label>
            <label><span>Safe evidence URL</span><input maxLength={2000} onChange={(event) => updateItem(selectedIndex, "evidenceUrl", event.target.value)} placeholder="https://… (signed URLs are excluded from export)" type="url" value={selected.evidenceUrl} /></label>
            <label><span>Ticket / PR</span><input maxLength={600} onChange={(event) => updateItem(selectedIndex, "ticket", event.target.value)} value={selected.ticket} /></label>
            <label><span>Owner action</span><select onChange={(event) => updateItem(selectedIndex, "action", event.target.value)} value={selected.action}><option>FIX</option><option>ACCEPT</option><option>DEFER</option><option>MONITOR</option></select></label>
            <label><span>Exception expiry</span><input onChange={(event) => updateItem(selectedIndex, "exceptionExpiry", event.target.value)} type="date" value={selected.exceptionExpiry} /></label>
            <label className={styles.wide}><span>Next action</span><input maxLength={2000} onChange={(event) => updateItem(selectedIndex, "nextAction", event.target.value)} placeholder="Concrete next step and accountable person" value={selected.nextAction} /></label>
            <label className={styles.wide}><span>Notes</span><textarea maxLength={8000} onChange={(event) => updateItem(selectedIndex, "notes", event.target.value)} value={selected.notes} /></label>
          </div>
          <button className={styles.dangerButton} onClick={() => removeItem(selectedIndex)} type="button">Remove this change</button>
        </div>
      ) : null}

      <div className={styles.notesAndActions}>
        <label><span>Decision rationale and named exceptions</span><textarea maxLength={8000} onChange={(event) => setReleaseField("notes", event.target.value)} placeholder="Record why this decision was made, assumptions, exceptions, and who accepted them." value={draft.notes} /></label>
        <div className={styles.reportActions}>
          <button className={styles.primaryButton} onClick={saveVersion} type="button">Save local version</button>
          <button className={styles.secondaryButton} disabled={!draft.items.length} onClick={() => exportReport("buyer")} type="button">Download buyer report</button>
          <button className={styles.secondaryButton} disabled={!draft.items.length} onClick={() => exportReport("detailed")} type="button">Download evidence CSV</button>
          <button className={styles.secondaryButton} disabled={!draft.items.length} onClick={() => window.print()} type="button">Print / Save PDF</button>
        </div>
      </div>

      <p className={styles.feedback} aria-live="polite">{feedback}</p>

      <div className={styles.historyAndCta}>
        <section className={styles.history} aria-labelledby="history-title">
          <div className={styles.historyHeader}>
            <div><p className={styles.eyebrow}>Browser history</p><h3 id="history-title">Saved release versions</h3></div>
            <button disabled={!history.length || !hydrated} onClick={clearLocalData} type="button">Clear local data</button>
          </div>
          {history.length ? <ol>{history.map((version) => {
            const versionSummary = evaluateRelease(version.release).summary;
            return <li key={version.id}><button onClick={() => loadVersion(version)} type="button"><span><strong>{version.release.name}</strong><small>{new Date(version.savedAt).toLocaleString()} · {version.release.items.length} changes</small></span><em>{label(versionSummary.recommendedDecision)}</em></button></li>;
          })}</ol> : <p>No saved versions yet. Save a version to create a local audit trail.</p>}
        </section>

        <aside className={styles.managedCta}>
          <p className={styles.eyebrow}>Optional next step</p>
          <h3>Finding evidence gaps is useful. Keeping proof current is the hard part.</h3>
          <p>
            SX360 remains provider-neutral. If your team wants browser, API,
            permission, and integration checks to generate dated evidence
            continuously, see how ContextQA can complement the register.
          </p>
          <TrackedLink href={contextQaUrl("demo", "release_register_managed_evidence")} initialLocation={initialLocation} measurement={touchpoints.managedEvidence}>
            Discuss an automated evidence baseline <span aria-hidden>↗</span>
          </TrackedLink>
        </aside>
      </div>
    </section>
  );
}
