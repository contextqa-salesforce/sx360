import type { Metadata } from "next";
import MarketingFooter from "../../_components/MarketingFooter";
import MarketingHeader from "../../_components/MarketingHeader";
import FunnelView from "../../_components/FunnelView";
import StructuredData from "../../_components/StructuredData";
import ReleaseEvidenceRegister from "./ReleaseEvidenceRegister";
import styles from "./page.module.css";
import {
  BASELINE_EXPERIMENT,
  attributionLocationForPage,
  type FunnelTouchpoint,
  type PageSearchParams,
} from "@/lib/funnel";
import { absoluteUrl, socialMetadata, WEBSITE_ID } from "@/lib/site";

const pagePath = "/tools/release-readiness";
const pageUrl = absoluteUrl(pagePath);
const pageId = `${pageUrl}#webpage`;
const toolId = `${pageUrl}#tool`;

export const metadata: Metadata = {
  title: "Salesforce Release Evidence Register",
  description:
    "Turn a Salesforce change list into a defensible, buyer-readable go/no-go packet locally. Track evidence gaps without uploading org data.",
  alternates: { canonical: pagePath },
  ...socialMetadata({
    title: "SX360 Release Evidence Register",
    description:
      "Know what changed, what could break, and what has actually been proven.",
    path: pagePath,
  }),
};

const pageView = {
  eventName: "resource_view",
  placement: "release_register.page",
  assetId: "release-evidence-register",
  assetVersion: "0.1.0",
  ...BASELINE_EXPERIMENT,
  destination: "internal",
} as const satisfies FunnelTouchpoint;

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": pageId,
      url: pageUrl,
      name: "SX360 Release Evidence Register",
      description:
        "A client-only utility for mapping Salesforce release changes to accountable validation evidence and a deterministic decision recommendation.",
      isPartOf: { "@id": WEBSITE_ID },
      mainEntity: { "@id": toolId },
      inLanguage: "en-US",
    },
    {
      "@type": "SoftwareApplication",
      "@id": toolId,
      name: "SX360 Release Evidence Register",
      applicationCategory: "DeveloperApplication",
      operatingSystem: "Any modern browser",
      url: pageUrl,
      isAccessibleForFree: true,
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
      featureList: [
        "Local-only release register",
        "Evidence freshness checks",
        "Deterministic go/no-go recommendation",
        "Buyer-safe and detailed CSV export",
        "Printable decision packet",
      ],
    },
  ],
};

export default async function ReleaseReadinessPage({
  searchParams,
}: {
  searchParams?: Promise<PageSearchParams>;
}) {
  const initialLocation = attributionLocationForPage(
    pageUrl,
    await searchParams,
  );

  return (
    <div className={styles.shell}>
      <FunnelView measurement={pageView} />
      <StructuredData data={structuredData} />
      <MarketingHeader initialLocation={initialLocation} />
      <main id="main-content" tabIndex={-1}>
        <section className={styles.hero}>
          <div>
            <p className={styles.eyebrow}>Free · open source · local only</p>
            <h1>Make the release decision defensible.</h1>
            <p className={styles.lead}>
              Turn a Salesforce change list into an accountable evidence
              register. See what is proven, stale, blocked, or still unmapped,
              then export a decision packet an executive can read.
            </p>
          </div>
          <aside className={styles.privacyCard} aria-label="Privacy boundary">
            <span>Local-data boundary</span>
            <strong>Your register stays in this browser.</strong>
            <p>
              No Salesforce login or AI key is required. Release names,
              changes, owners, notes, and evidence links are never sent to
              SX360. Optional analytics records milestones only after consent.
            </p>
          </aside>
        </section>

        <ReleaseEvidenceRegister initialLocation={initialLocation} />

        <section className={styles.explainer} aria-labelledby="what-this-is">
          <div>
            <p className={styles.eyebrow}>Clear boundary</p>
            <h2 id="what-this-is">A proof register, not a testing claim.</h2>
          </div>
          <div className={styles.explainerGrid}>
            <article>
              <span>01</span>
              <h3>Bring the change list</h3>
              <p>Use the sample, add rows manually, or import the documented CSV template.</p>
            </article>
            <article>
              <span>02</span>
              <h3>Map accountable proof</h3>
              <p>Name the validation, owner, environment, execution state, and dated evidence.</p>
            </article>
            <article>
              <span>03</span>
              <h3>Make the decision</h3>
              <p>Use the deterministic recommendation as a control; the human release owner records the final call.</p>
            </article>
          </div>
        </section>
      </main>
      <MarketingFooter initialLocation={initialLocation} />
    </div>
  );
}
