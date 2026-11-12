import type { Metadata } from "next";
import MarketingFooter from "@/app/_components/MarketingFooter";
import MarketingHeader from "@/app/_components/MarketingHeader";
import AttributionLink from "@/app/_components/AttributionLink";
import StructuredData from "@/app/_components/StructuredData";
import TrackedLink from "@/app/_components/TrackedLink";
import FunnelView from "@/app/_components/FunnelView";
import styles from "@/app/campaign.module.css";
import {
  SALESFORCE_VIDEO_URL,
  WEBSITE_ID,
  absoluteUrl,
  contextQaUrl,
  socialMetadata,
} from "@/lib/site";
import {
  BASELINE_EXPERIMENT,
  attributionLocationForPage,
  type FunnelTouchpoint,
  type PageSearchParams,
} from "@/lib/funnel";

const OFFICIAL_RELEASE_GUIDANCE =
  "https://help.salesforce.com/s/articleView?id=000391927&language=en_US&type=1";

export const metadata: Metadata = {
  title: "Winter ’27 Salesforce Testing Checklist",
  description:
    "Use the SX360 Winter ’27 release-readiness checklist to plan preview testing, permission coverage, persisted-state checks, environment drift review, and evidence.",
  alternates: { canonical: "/releases/winter-27-testing-checklist" },
  ...socialMetadata({
    title: "Winter ’27 Salesforce Testing Checklist · SX360",
    description:
      "A practical, evidence-based release gate for Salesforce teams.",
    path: "/releases/winter-27-testing-checklist",
  }),
};

const releaseFaqs = [
  {
    question: "When should Winter ’27 Salesforce testing start?",
    answer:
      "Start before the sandbox cutoff by naming critical workflows, personas, and expected records. Current Salesforce preparation guidance lists an August 27, 2026 sandbox cutoff, August 28–29 preview upgrade window, and October 9–10 production upgrade window; confirm dates for your instance.",
  },
  {
    question: "Do we need both preview and non-preview sandboxes?",
    answer:
      "Use a preview environment to expose release changes and a non-preview environment as the current-release control. The comparison helps separate product-release regressions from unrelated metadata, data, or deployment drift.",
  },
  {
    question: "What should a Salesforce seasonal-release regression cover?",
    answer:
      "Prioritize revenue-critical Lightning and Flow journeys, restricted profiles, record types, permission sets, integrations, API contracts, and persisted records. Keep Apex unit-test coverage separate from end-to-end UI and API evidence.",
  },
  {
    question: "Is the SX360 Lead-to-Closed-Won asset certified for Winter ’27?",
    answer:
      "No. The current version 0.1.0 candidate declares Summer ’26 compatibility and has no live-org certification. It is a reusable starting point for a reviewed sandbox workflow, not Winter ’27 proof.",
  },
] as const;

const releasePageUrl = absoluteUrl("/releases/winter-27-testing-checklist");
const releasePageId = `${releasePageUrl}#webpage`;
const releaseArticleId = `${releasePageUrl}#article`;
const releaseBreadcrumbId = `${releasePageUrl}#breadcrumb`;
const releaseFaqId = `${releasePageUrl}#faq`;

const releaseStructuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": releasePageId,
      url: releasePageUrl,
      name: "Winter ’27 Salesforce Testing Checklist",
      isPartOf: { "@id": WEBSITE_ID },
      breadcrumb: { "@id": releaseBreadcrumbId },
      mainEntity: { "@id": releaseArticleId },
      hasPart: { "@id": releaseFaqId },
      inLanguage: "en-US",
    },
    {
      "@type": "TechArticle",
      "@id": releaseArticleId,
      headline: "Winter ’27 Salesforce Testing Checklist",
      description:
        "A practical release-readiness checklist for preview testing, permission coverage, persisted state, environment drift, and evidence.",
      datePublished: "2026-07-26",
      dateModified: "2026-07-26",
      mainEntityOfPage: { "@id": releasePageId },
      image: absoluteUrl("/sx360-release-evidence-og.jpg"),
      author: {
        "@type": "Organization",
        name: "SX360 contributors",
      },
      citation: OFFICIAL_RELEASE_GUIDANCE,
      inLanguage: "en-US",
    },
    {
      "@type": "BreadcrumbList",
      "@id": releaseBreadcrumbId,
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "SX360",
          item: absoluteUrl("/"),
        },
        {
          "@type": "ListItem",
          position: 2,
          name: "Winter ’27 testing checklist",
          item: absoluteUrl("/releases/winter-27-testing-checklist"),
        },
      ],
    },
    {
      "@type": "FAQPage",
      "@id": releaseFaqId,
      isPartOf: { "@id": releasePageId },
      mainEntity: releaseFaqs.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: { "@type": "Answer", text: faq.answer },
      })),
    },
  ],
};

const checklist = [
  {
    title: "Name the release-critical journeys",
    body: "Choose the small set of Lightning, Flow, API, and integration paths whose failure would interrupt revenue, service, or compliance.",
  },
  {
    title: "Freeze a reviewable baseline",
    body: "Record current labels, stages, record types, layouts, permission sets, synthetic data, and expected persisted state before preview upgrades.",
  },
  {
    title: "Pair preview with a control",
    body: "Run the same workflow in a preview org and a non-preview org so release effects are not confused with ordinary environment drift.",
  },
  {
    title: "Exercise real personas",
    body: "Include admins, standard users, and at least one restricted profile. Validate both visible controls and allowed record changes.",
  },
  {
    title: "Assert beyond the UI",
    body: "Verify record IDs, relationships, statuses, dates, API responses, and downstream state—not only success banners.",
  },
  {
    title: "Review failure evidence",
    body: "Capture steps, console and network clues, traces, and changed metadata. Route failures by release regression, test defect, or org drift.",
  },
  {
    title: "Prove cleanup and rollback",
    body: "Use isolated synthetic data, attempt cleanup after failures, inspect records that remain, and define the go/no-go owner.",
  },
] as const;

const touchpoints = {
  pageView: {
    eventName: "resource_view",
    placement: "winter27.page",
    assetId: "winter-27-testing-checklist",
    assetVersion: "2026-07-26",
    ...BASELINE_EXPERIMENT,
    destination: "internal",
  },
  heroDemo: {
    eventName: "demo_click",
    placement: "winter27.hero.secondary",
    assetId: "winter-27-testing-checklist",
    assetVersion: "2026-07-26",
    ...BASELINE_EXPERIMENT,
    destination: "contextqa_demo",
  },
  asset: {
    eventName: "resource_view",
    placement: "winter27.asset.primary",
    assetId: "lead-to-closed-won",
    assetVersion: "0.1.0",
    ...BASELINE_EXPERIMENT,
    destination: "internal",
  },
  video: {
    eventName: "video_start",
    placement: "winter27.asset.secondary",
    assetId: "salesforce-release-overview",
    assetVersion: "youtube-nOWSBN_i_jU",
    ...BASELINE_EXPERIMENT,
    destination: "youtube",
  },
  footerDemo: {
    eventName: "demo_click",
    placement: "winter27.commercial.primary",
    assetId: "winter-27-testing-checklist",
    assetVersion: "2026-07-26",
    ...BASELINE_EXPERIMENT,
    destination: "contextqa_demo",
  },
  footerSolution: {
    eventName: "solution_click",
    placement: "winter27.commercial.secondary",
    assetId: "winter-27-testing-checklist",
    assetVersion: "2026-07-26",
    ...BASELINE_EXPERIMENT,
    destination: "contextqa_solution",
  },
} as const satisfies Record<string, FunnelTouchpoint>;

export default async function WinterReleaseChecklistPage({
  searchParams,
}: {
  searchParams?: Promise<PageSearchParams>;
}) {
  const initialLocation = attributionLocationForPage(
    absoluteUrl("/releases/winter-27-testing-checklist"),
    await searchParams,
  );
  return (
    <div className={styles.marketingShell}>
      <FunnelView measurement={touchpoints.pageView} />
      <StructuredData data={releaseStructuredData} />
      <MarketingHeader initialLocation={initialLocation} />
      <main id="main-content" tabIndex={-1}>
        <section className={styles.releaseHero}>
          <nav className={styles.breadcrumb} aria-label="Breadcrumb">
            <AttributionLink href="/" initialLocation={initialLocation}>
              SX360
            </AttributionLink>
            <span aria-hidden>/</span>
            <span aria-current="page">Winter ’27 testing checklist</span>
          </nav>
          <p className={styles.eyebrow}>Last verified July 26, 2026</p>
          <h1>Winter ’27 Salesforce testing checklist</h1>
          <p className={styles.heroLead}>
            Build a release gate that compares preview behavior, user
            permissions, persisted records, and org drift—before the upgrade
            reaches a revenue-critical workflow.
          </p>
          <div className={styles.heroActions}>
            <a className={styles.primaryButton} href="#checklist">
              Use the checklist <span aria-hidden>↓</span>
            </a>
            <TrackedLink
              className={styles.secondaryButton}
              href={contextQaUrl("demo", "winter27_hero")}
              initialLocation={initialLocation}
              measurement={touchpoints.heroDemo}
            >
              Plan a release-readiness pilot <span aria-hidden>↗</span>
            </TrackedLink>
          </div>
        </section>

        <section className={styles.releaseTimeline} aria-label="Winter '27 dates">
          <article>
            <span>Aug 27, 2026</span>
            <strong>Sandbox cutoff</strong>
            <p>Decide which sandboxes should join the preview window.</p>
          </article>
          <article>
            <span>Aug 28–29</span>
            <strong>Preview upgrades</strong>
            <p>Start the paired preview-versus-control regression.</p>
          </article>
          <article>
            <span>Oct 9–10</span>
            <strong>Production upgrade window</strong>
            <p>Confirm the exact schedule for your Salesforce instance.</p>
          </article>
          <a href={OFFICIAL_RELEASE_GUIDANCE}>
            Verify current dates in Salesforce guidance <span aria-hidden>↗</span>
          </a>
        </section>

        <section className={styles.section} id="checklist">
          <div className={styles.sectionHeading}>
            <p className={styles.eyebrow}>Seven-control release gate</p>
            <h2>Turn seasonal-release anxiety into reviewable evidence.</h2>
            <p>
              Treat every box as a deliverable with an owner, a due date, and a
              stored result. A passing click path without persisted-state
              evidence is not a complete release signal.
            </p>
          </div>
          <ol className={styles.checklistGrid}>
            {checklist.map((item, index) => (
              <li key={item.title}>
                <span>{String(index + 1).padStart(2, "0")}</span>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className={styles.compareSection}>
          <div className={styles.sectionHeading}>
            <p className={styles.eyebrow}>Environment strategy</p>
            <h2>Preview reveals change. A control explains it.</h2>
          </div>
          <div className={styles.compareTable}>
            <table>
              <caption>Preview and non-preview sandbox roles</caption>
              <thead>
                <tr>
                  <th scope="col">Question</th>
                  <th scope="col">Preview sandbox</th>
                  <th scope="col">Non-preview control</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">What changed?</th>
                  <td>Exercises the upcoming Salesforce release.</td>
                  <td>Keeps the current-release behavior visible.</td>
                </tr>
                <tr>
                  <th scope="row">What should match?</th>
                  <td>Workflow intent, personas, data, and assertions.</td>
                  <td>The same workflow, bindings, and evidence format.</td>
                </tr>
                <tr>
                  <th scope="row">What does a difference mean?</th>
                  <td>
                    A release effect or preview-only behavior to investigate.
                  </td>
                  <td>
                    Metadata, data, deployment, or test drift unrelated to
                    preview.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className={styles.releaseAssetCta}>
          <div>
            <p className={styles.eyebrow}>Open starting point</p>
            <h2>Put one workflow under source control today.</h2>
            <p>
              The Lead-to-Closed-Won candidate shows the portable shape:
              bindings, UI intent, REST/SOQL checks, and explicit cleanup. It is
              not Winter ’27 certification.
            </p>
          </div>
          <div className={styles.commercialActions}>
            <TrackedLink
              className={styles.darkButton}
              href="/assets/lead-to-closed-won"
              initialLocation={initialLocation}
              measurement={touchpoints.asset}
            >
              Inspect the open asset <span aria-hidden>→</span>
            </TrackedLink>
            <TrackedLink
              className={styles.secondaryButton}
              href={SALESFORCE_VIDEO_URL}
              initialLocation={initialLocation}
              measurement={touchpoints.video}
            >
              Watch the 80-second overview <span aria-hidden>↗</span>
            </TrackedLink>
          </div>
        </section>

        <section className={styles.section}>
          <div className={styles.sectionHeading}>
            <p className={styles.eyebrow}>Winter ’27 answers</p>
            <h2>Questions release owners ask first.</h2>
          </div>
          <div className={styles.faqGrid}>
            {releaseFaqs.map((faq) => (
              <details key={faq.question}>
                <summary>{faq.question}</summary>
                <p>{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section className={styles.commercialCta}>
          <div>
            <p className={styles.eyebrow}>Release-readiness pilot</p>
            <h2>Bring one critical flow. Leave with a practical test plan.</h2>
            <p>
              See ContextQA&apos;s Salesforce testing approach, then use a
              30-minute stack-specific demo to map the next release gate.
            </p>
          </div>
          <div className={styles.commercialActions}>
            <TrackedLink
              className={styles.primaryButton}
              href={contextQaUrl("demo", "winter27_footer")}
              initialLocation={initialLocation}
              measurement={touchpoints.footerDemo}
            >
              Book the demo <span aria-hidden>↗</span>
            </TrackedLink>
            <TrackedLink
              className={styles.secondaryButtonLight}
              href={contextQaUrl("solution", "winter27_solution")}
              initialLocation={initialLocation}
              measurement={touchpoints.footerSolution}
            >
              Review the Salesforce solution
            </TrackedLink>
          </div>
        </section>
      </main>
      <MarketingFooter initialLocation={initialLocation} />
    </div>
  );
}
