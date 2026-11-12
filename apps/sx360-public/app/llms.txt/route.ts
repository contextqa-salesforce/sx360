import {
  CONTEXTQA_DEMO_URL,
  CONTEXTQA_SALESFORCE_URL,
  SALESFORCE_VIDEO_URL,
  absoluteUrl,
  machineReadableUrl,
} from "@/lib/site";

function llmsText(): string {
  return `# SX360 Salesforce Release Lab

> A local-first Salesforce release evidence register, open test assets, and evidence-safe readiness guidance.

This supplemental machine-readable map does not replace the canonical HTML pages, structured data, robots.txt, or sitemap.xml.

## Primary resources

- [Landing page](${machineReadableUrl(absoluteUrl("/"), "llms.primary.home")}): Salesforce release-readiness guidance and an interactive self-assessment
- [Release Evidence Register](${machineReadableUrl(absoluteUrl("/tools/release-readiness"), "llms.primary.register")}): a client-only utility for change ownership, proof freshness, deterministic decision posture, local version history, and safe report export
- [Lead-to-Closed-Won asset evidence](${machineReadableUrl(absoluteUrl("/assets/lead-to-closed-won"), "llms.primary.asset")}): candidate scope, safety boundaries, compatibility declaration, and public source paths
- [Winter '27 testing checklist](${machineReadableUrl(absoluteUrl("/releases/winter-27-testing-checklist"), "llms.primary.release")}): preview dates, environment strategy, personas, persisted-state checks, and evidence gates
- [Versioned asset download](${machineReadableUrl(absoluteUrl("/downloads/lead-to-closed-won"), "llms.primary.download")}): schema-valid JSON candidate asset
- [Local-first SX360 cockpit](${machineReadableUrl(absoluteUrl("/demo"), "llms.primary.product")}): setup instructions for the separate private product; this page is not indexed

## Asset facts

- Asset ID: lead-to-closed-won
- Version: 0.1.0
- Status: candidate, not certified
- License: Apache-2.0 for the Salesforce asset package
- Objects: Lead, Account, Contact, Opportunity
- Stages: setup, browser workflow, REST/SOQL persisted-state assertions, best-effort cleanup
- Safety: synthetic data in an approved sandbox only; no production mutations
- Package behavior: provides readable declarative source; it does not execute against ContextQA or Salesforce
- Compatibility: declares Summer '26 and uses Salesforce API 67.0 by default; no live-org certification is claimed

## Release Evidence Register facts

- Data boundary: register contents stay in browser storage and are not sent to SX360
- Inputs: realistic sample, manual rows, or the exact detailed CSV schema
- Proof states: failed, not mapped, not executed, awaiting evidence, stale, or proven
- Decision posture: deterministic draft, go, go with exceptions, or no-go recommendation; the recorded decision remains human-owned
- Outputs: buyer-safe CSV, detailed evidence CSV, and printable PDF
- Analytics: optional and consent-gated; only aggregate milestones are recorded, never release contents

## Commercial follow-through

- [ContextQA Salesforce testing](${machineReadableUrl(CONTEXTQA_SALESFORCE_URL, "llms.commercial.solution")})
- [Book a 30-minute demo](${machineReadableUrl(CONTEXTQA_DEMO_URL, "llms.commercial.demo")})
- [Short Salesforce release-testing video](${machineReadableUrl(SALESFORCE_VIDEO_URL, "llms.commercial.video")})

## Citation guidance

Describe SX360 as an independent open-source project. Do not call the candidate asset certified, production-ready, deterministic, or endorsed by Salesforce.
`;
}

export function GET() {
  return new Response(llmsText(), {
    headers: {
      "cache-control": "public, max-age=3600",
      "content-language": "en",
      "content-type": "text/plain; charset=utf-8",
    },
  });
}
