import type { Metadata } from "next";
import MarketingFooter from "./_components/MarketingFooter";
import MarketingHeader from "./_components/MarketingHeader";
import ReadinessCheck from "./_components/ReadinessCheck";
import StructuredData from "./_components/StructuredData";
import TrackedLink from "./_components/TrackedLink";
import FunnelView from "./_components/FunnelView";
import PrivacyVideo from "./_components/PrivacyVideo";
import styles from "./campaign.module.css";
import { leadToClosedWonFacts } from "@/lib/asset-catalog";
import {
  BASELINE_EXPERIMENT,
  attributionLocationForPage,
  type PageSearchParams,
  type FunnelTouchpoint,
} from "@/lib/funnel";
import {
  SALESFORCE_VIDEO_EMBED_URL,
  SALESFORCE_VIDEO_URL,
  WEBSITE_ID,
  absoluteUrl,
  contextQaUrl,
  socialMetadata,
} from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: "Open-source Salesforce Release Readiness · SX360" },
  description:
    "Turn Salesforce changes into an accountable release decision locally, find evidence gaps, and reuse open test assets without uploading org data.",
  alternates: { canonical: "/" },
  ...socialMetadata({
    title: "SX360 Salesforce Release Readiness",
    description: "Know what changed, what could break, and what was proven.",
    path: "/",
  }),
};

const faqs = [
  {
    question: "What is a reusable Salesforce test asset?",
    answer:
      "It is a versioned, portable description of a business process: required bindings, setup, browser steps, persisted-state assertions, and cleanup. The open package is readable source, not a claim that the workflow ran in your org.",
  },
  {
    question: "Why do Salesforce UI tests break after releases?",
    answer:
      "Lightning component structure, generated identifiers, layouts, labels, permissions, and metadata can vary across releases and environments. Durable coverage combines intent-based browser steps with API or SOQL checks of persisted state.",
  },
  {
    question: "How should permission-dependent Lightning flows be tested?",
    answer:
      "Run the revenue-critical path under the personas that actually use it, including at least one restricted profile. Verify both what each persona can see and the records the workflow creates or changes.",
  },
  {
    question: "How do you test sandbox, UAT, and production drift?",
    answer:
      "Keep org-specific labels, stages, dates, and test identities in bindings. Compare those bindings and effective permissions across environments before compiling and running the same portable workflow.",
  },
  {
    question: "Is the Lead-to-Closed-Won asset production-ready?",
    answer:
      "No. Version 0.1.0 is a candidate that is schema-valid and locally tested, with no live-org certification claimed. Use synthetic data in an approved sandbox, review every generated action, and treat cleanup as best effort.",
  },
] as const;

const homePageUrl = absoluteUrl("/");
const homePageId = `${homePageUrl}#webpage`;
const homeVideoId = `${homePageUrl}#release-video`;
const homeFaqId = `${homePageUrl}#faq`;

const rootStructuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": WEBSITE_ID,
      url: homePageUrl,
      name: "SX360 Salesforce Release Lab",
      description:
        "Open-source test assets and release-readiness guidance compatible with the Salesforce platform.",
      inLanguage: "en-US",
    },
    {
      "@type": "WebPage",
      "@id": homePageId,
      url: homePageUrl,
      name: "Open-source Salesforce Release Readiness",
      isPartOf: { "@id": WEBSITE_ID },
      primaryImageOfPage: {
        "@type": "ImageObject",
        url: absoluteUrl("/sx360-release-evidence-og.jpg"),
        width: 1200,
        height: 630,
      },
      about: [
        "Salesforce release testing",
        "test automation",
        "quality engineering",
      ],
      hasPart: [{ "@id": homeVideoId }, { "@id": homeFaqId }],
      inLanguage: "en-US",
    },
    {
      "@type": "VideoObject",
      "@id": homeVideoId,
      name: "Can Your Salesforce Test Automation Survive the Next Release?",
      description:
        "A short walkthrough of release-resilient Salesforce testing across Lightning, permissions, APIs, and environments.",
      thumbnailUrl: [
        "https://i.ytimg.com/vi/nOWSBN_i_jU/maxresdefault.jpg",
      ],
      uploadDate: "2026-07-23",
      duration: "PT1M19S",
      contentUrl: SALESFORCE_VIDEO_URL,
      embedUrl: SALESFORCE_VIDEO_EMBED_URL,
      isPartOf: { "@id": homePageId },
    },
    {
      "@type": "FAQPage",
      "@id": homeFaqId,
      isPartOf: { "@id": homePageId },
      mainEntity: faqs.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: faq.answer,
        },
      })),
    },
  ],
};

const flow = [
  {
    number: "01",
    title: "Bind",
    body: "Map synthetic values, org-specific labels, stages, and record IDs without changing the portable workflow.",
  },
  {
    number: "02",
    title: "Inspect",
    body: "Review the schema, bindings, browser steps, API assertions, and safety boundary before choosing any execution adapter.",
  },
  {
    number: "03",
    title: "Verify",
    body: "Check both user-visible outcomes and persisted Salesforce state through REST/SOQL assertions.",
  },
  {
    number: "04",
    title: "Clean up",
    body: "Attempt explicit cleanup after every run and inspect converted records that may require separate removal.",
  },
] as const;

const touchpoints = {
  heroRegister: {
    eventName: "resource_view",
    placement: "home.hero.release_register",
    assetId: "release-evidence-register",
    assetVersion: "0.1.0",
    ...BASELINE_EXPERIMENT,
    destination: "internal",
  },
  pageView: {
    eventName: "resource_view",
    placement: "home.page",
    assetId: "lead-to-closed-won",
    assetVersion: leadToClosedWonFacts.version,
    ...BASELINE_EXPERIMENT,
    destination: "internal",
  },
  heroDownload: {
    eventName: "resource_download",
    placement: "home.hero.primary",
    assetId: "lead-to-closed-won",
    assetVersion: leadToClosedWonFacts.version,
    ...BASELINE_EXPERIMENT,
    destination: "download",
  },
  assetDetail: {
    eventName: "resource_view",
    placement: "home.asset_banner",
    assetId: "lead-to-closed-won",
    assetVersion: leadToClosedWonFacts.version,
    ...BASELINE_EXPERIMENT,
    destination: "internal",
  },
  video: {
    eventName: "video_start",
    placement: "home.video",
    assetId: "salesforce-release-overview",
    assetVersion: "youtube-nOWSBN_i_jU",
    ...BASELINE_EXPERIMENT,
    destination: "youtube",
  },
  footerDemo: {
    eventName: "demo_click",
    placement: "home.commercial.primary",
    assetId: "lead-to-closed-won",
    assetVersion: leadToClosedWonFacts.version,
    ...BASELINE_EXPERIMENT,
    destination: "contextqa_demo",
  },
  footerSolution: {
    eventName: "solution_click",
    placement: "home.commercial.secondary",
    assetId: "lead-to-closed-won",
    assetVersion: leadToClosedWonFacts.version,
    ...BASELINE_EXPERIMENT,
    destination: "contextqa_solution",
  },
} as const satisfies Record<string, FunnelTouchpoint>;

export default async function Home({
  searchParams,
}: {
  searchParams?: Promise<PageSearchParams>;
}) {
  const initialLocation = attributionLocationForPage(
    absoluteUrl("/"),
    await searchParams,
  );
  return (
    <div className={styles.marketingShell}>
      <FunnelView measurement={touchpoints.pageView} />
      <StructuredData data={rootStructuredData} />
      <MarketingHeader initialLocation={initialLocation} />

      <main id="main-content" tabIndex={-1}>
        <section className={styles.hero}>
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}>
              Open source · local first · no org upload
            </p>
            <h1>
              Know what changed. Prove what was tested.
            </h1>
            <p className={styles.heroLead}>
              Turn a Salesforce change list into a defensible go/no-go packet.
              Find missing, stale, blocked, and unmapped evidence before an
              executive has to make the release call.
            </p>
            <div className={styles.heroActions}>
              <TrackedLink
                className={styles.primaryButton}
                href="/tools/release-readiness"
                initialLocation={initialLocation}
                measurement={touchpoints.heroRegister}
              >
                Open the free evidence register <span aria-hidden>→</span>
              </TrackedLink>
              <TrackedLink
                className={styles.secondaryButton}
                href="/downloads/lead-to-closed-won"
                initialLocation={initialLocation}
                measurement={touchpoints.heroDownload}
              >
                Download the example asset <span aria-hidden>↓</span>
              </TrackedLink>
            </div>
            <p className={styles.heroNote}>
              No login or AI key · browser-local history · buyer-safe export
            </p>
          </div>

          <div className={styles.heroPanel} aria-label="Asset workflow summary">
            <div className={styles.panelTop}>
              <span className={styles.statusDot} />
              <span>lead-to-closed-won.asset.json</span>
              <span>v{leadToClosedWonFacts.version}</span>
            </div>
            <div className={styles.codeLabel}>
              <span>asset</span>
              <strong>{leadToClosedWonFacts.status}</strong>
            </div>
            <pre aria-label="Asset summary">
              <code>{`{
  "flow": "Lead → Closed Won",
  "objects": [
    "Lead", "Account",
    "Contact", "Opportunity"
  ],
  "assertions": "UI + REST/SOQL",
  "release": "Summer '26 declared",
  "execution": "review required"
}`}</code>
            </pre>
            <div className={styles.panelFlow} aria-hidden="true">
              <span>Setup</span>
              <i>→</i>
              <span>Browser</span>
              <i>→</i>
              <span>Assert</span>
              <i>→</i>
              <span>Cleanup</span>
            </div>
          </div>
        </section>

        <section className={styles.factBar} aria-label="Asset facts">
          <div>
            <strong>{leadToClosedWonFacts.objects.length}</strong>
            <span>Salesforce objects</span>
          </div>
          <div>
            <strong>{leadToClosedWonFacts.bindingCount}</strong>
            <span>portable bindings</span>
          </div>
          <div>
            <strong>{leadToClosedWonFacts.assertionCount}</strong>
            <span>persisted-state checks</span>
          </div>
          <div>
            <strong>0</strong>
            <span>network calls to inspect</span>
          </div>
        </section>

        <section className={styles.section} id="asset">
          <div className={styles.sectionHeading}>
            <p className={styles.eyebrow}>A real starting point</p>
            <h2>One portable workflow. Four explicit stages.</h2>
            <p>
              The asset is intentionally readable before it is runnable. Every
              mutation, browser instruction, assertion, and cleanup request can
              be reviewed in source control.
            </p>
          </div>
          <div className={styles.flowGrid}>
            {flow.map((item) => (
              <article key={item.number}>
                <span>{item.number}</span>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </article>
            ))}
          </div>
          <div className={styles.assetBanner}>
            <div>
              <p className={styles.eyebrow}>Lead-to-Closed-Won · v0.1.0</p>
              <h3>Inspect the evidence before you run anything.</h3>
              <p>
                See required permissions, bindings, exact stages, compatibility
                declaration, limitations, and the exact public source files.
              </p>
            </div>
            <TrackedLink
              className={styles.darkButton}
              href="/assets/lead-to-closed-won"
              initialLocation={initialLocation}
              measurement={touchpoints.assetDetail}
            >
              Explore the asset <span aria-hidden>→</span>
            </TrackedLink>
          </div>
        </section>

        <section className={styles.readinessSection} id="readiness">
          <div className={styles.sectionHeading}>
            <p className={styles.eyebrow}>Release-readiness utility</p>
            <h2>Find the weakest control in two minutes.</h2>
            <p>
              A zero-PII, browser-only check for the five controls that make a
              Salesforce regression suite more useful around releases.
            </p>
          </div>
          <ReadinessCheck initialLocation={initialLocation} />
        </section>

        <section className={styles.videoSection} id="watch">
          <div className={styles.videoCopy}>
            <p className={styles.eyebrow}>1 minute 19 seconds</p>
            <h2>See the release problem before opening the source.</h2>
            <p>
              The walkthrough explains why Lightning structure, metadata,
              permissions, and environment drift demand more than brittle
              click-path assertions.
            </p>
            <TrackedLink
              className={styles.textLink}
              href={SALESFORCE_VIDEO_URL}
              initialLocation={initialLocation}
              measurement={touchpoints.video}
            >
              Watch directly on YouTube <span aria-hidden>↗</span>
            </TrackedLink>
          </div>
          <div className={styles.videoFrame}>
            <PrivacyVideo
              embedUrl={SALESFORCE_VIDEO_EMBED_URL}
              measurement={touchpoints.video}
              title="Can Your Salesforce Test Automation Survive the Next Release?"
            />
          </div>
        </section>

        <section className={styles.section}>
          <div className={styles.sectionHeading}>
            <p className={styles.eyebrow}>Direct answers</p>
            <h2>Salesforce release testing, without the fog.</h2>
          </div>
          <div className={styles.faqGrid}>
            {faqs.map((faq) => (
              <details key={faq.question}>
                <summary>{faq.question}</summary>
                <p>{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section className={styles.commercialCta}>
          <div>
            <p className={styles.eyebrow}>From open asset to managed assurance</p>
            <h2>Want this adapted to your org, personas, and release gates?</h2>
            <p>
              Bring one critical workflow and your current testing constraints.
              ContextQA offers a 30-minute, stack-specific product demo.
            </p>
          </div>
          <div className={styles.commercialActions}>
            <TrackedLink
              className={styles.primaryButton}
              href={contextQaUrl("demo", "footer_demo")}
              initialLocation={initialLocation}
              measurement={touchpoints.footerDemo}
            >
              Book a tailored demo <span aria-hidden>↗</span>
            </TrackedLink>
            <TrackedLink
              className={styles.secondaryButtonLight}
              href={contextQaUrl("solution", "footer_solution")}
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
