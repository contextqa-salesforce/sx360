import type { Metadata } from "next";
import MarketingFooter from "@/app/_components/MarketingFooter";
import MarketingHeader from "@/app/_components/MarketingHeader";
import AttributionLink from "@/app/_components/AttributionLink";
import StructuredData from "@/app/_components/StructuredData";
import TrackedLink from "@/app/_components/TrackedLink";
import FunnelView from "@/app/_components/FunnelView";
import styles from "@/app/campaign.module.css";
import {
  leadToClosedWonAsset as asset,
  leadToClosedWonCompatibility as compatibility,
  leadToClosedWonFacts as facts,
} from "@/lib/asset-catalog";
import {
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

export const metadata: Metadata = {
  title: "Lead-to-Closed-Won Open Test Asset",
  description:
    "Inspect and download the SX360 Lead-to-Closed-Won candidate asset: bindings, browser steps, API/SOQL assertions, cleanup, and compatibility evidence.",
  alternates: { canonical: "/assets/lead-to-closed-won" },
  ...socialMetadata({
    title: "Lead-to-Closed-Won Open Test Asset · SX360",
    description:
      "A schema-valid, locally tested candidate asset for an approved Salesforce sandbox.",
    path: "/assets/lead-to-closed-won",
  }),
};

const assetPageUrl = absoluteUrl("/assets/lead-to-closed-won");
const assetPageId = `${assetPageUrl}#webpage`;
const assetArticleId = `${assetPageUrl}#article`;
const assetSourceId = `${assetPageUrl}#source`;
const assetBreadcrumbId = `${assetPageUrl}#breadcrumb`;

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": assetPageId,
      url: assetPageUrl,
      name: "Lead-to-Closed-Won Open Test Asset",
      isPartOf: { "@id": WEBSITE_ID },
      breadcrumb: { "@id": assetBreadcrumbId },
      mainEntity: [{ "@id": assetArticleId }, { "@id": assetSourceId }],
      inLanguage: "en-US",
    },
    {
      "@type": "TechArticle",
      "@id": assetArticleId,
      headline: "Lead-to-Closed-Won Open Test Asset",
      description: asset.description,
      datePublished: compatibility.updatedAt,
      dateModified: compatibility.updatedAt,
      mainEntityOfPage: { "@id": assetPageId },
      image: absoluteUrl("/sx360-release-evidence-og.jpg"),
      author: {
        "@type": "Organization",
        name: "SX360 contributors",
      },
      version: asset.version,
      proficiencyLevel: "Expert",
      about: asset.salesforce.objects.map((name) => ({
        "@type": "Thing",
        name,
      })),
    },
    {
      "@type": "SoftwareSourceCode",
      "@id": assetSourceId,
      name: `SX360 ${asset.name} asset`,
      description: asset.description,
      version: asset.version,
      license:
        "https://www.apache.org/licenses/LICENSE-2.0",
      programmingLanguage: ["JSON", "JavaScript"],
      runtimePlatform: "Node.js",
      downloadUrl: absoluteUrl("/downloads/lead-to-closed-won"),
      isPartOf: { "@id": assetPageId },
    },
    {
      "@type": "BreadcrumbList",
      "@id": assetBreadcrumbId,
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
          name: "Lead-to-Closed-Won asset",
          item: assetPageUrl,
        },
      ],
    },
  ],
};

const touchpoints = {
  pageView: {
    eventName: "resource_view",
    placement: "asset.page",
    assetId: asset.id,
    assetVersion: asset.version,
    ...BASELINE_EXPERIMENT,
    destination: "internal",
  },
  download: {
    eventName: "resource_download",
    placement: "asset.hero.primary",
    assetId: asset.id,
    assetVersion: asset.version,
    ...BASELINE_EXPERIMENT,
    destination: "download",
  },
  solution: {
    eventName: "solution_click",
    placement: "asset.commercial.primary",
    assetId: asset.id,
    assetVersion: asset.version,
    ...BASELINE_EXPERIMENT,
    destination: "contextqa_solution",
  },
  demo: {
    eventName: "demo_click",
    placement: "asset.commercial.secondary",
    assetId: asset.id,
    assetVersion: asset.version,
    ...BASELINE_EXPERIMENT,
    destination: "contextqa_demo",
  },
} as const satisfies Record<string, FunnelTouchpoint>;

export default async function AssetPage({
  searchParams,
}: {
  searchParams?: Promise<PageSearchParams>;
}) {
  const initialLocation = attributionLocationForPage(
    assetPageUrl,
    await searchParams,
  );
  return (
    <div className={styles.marketingShell}>
      <FunnelView measurement={touchpoints.pageView} />
      <StructuredData data={structuredData} />
      <MarketingHeader initialLocation={initialLocation} />
      <main id="main-content" tabIndex={-1}>
        <section className={styles.assetHero}>
          <div>
            <nav className={styles.breadcrumb} aria-label="Breadcrumb">
            <AttributionLink href="/" initialLocation={initialLocation}>
              SX360
            </AttributionLink>
              <span aria-hidden>/</span>
              <span aria-current="page">Lead-to-Closed-Won asset</span>
            </nav>
            <p className={styles.eyebrow}>
              Sales Cloud · candidate · version {facts.version}
            </p>
            <h1>Lead-to-Closed-Won open test asset</h1>
            <p className={styles.heroLead}>
              A portable description of synthetic lead creation, Lightning
              conversion, opportunity progression, persisted-state assertions,
              and best-effort cleanup.
            </p>
            <div className={styles.heroActions}>
              <TrackedLink
                className={styles.primaryButton}
                href="/downloads/lead-to-closed-won"
                initialLocation={initialLocation}
                measurement={touchpoints.download}
              >
                Download asset.json <span aria-hidden>↓</span>
              </TrackedLink>
              <a
                className={styles.secondaryButton}
                href="#inspect"
              >
                Inspect the source <span aria-hidden>↓</span>
              </a>
            </div>
          </div>
          <aside className={styles.evidenceCard}>
            <span className={styles.candidateBadge}>Candidate—not certified</span>
            <dl>
              <div>
                <dt>Version</dt>
                <dd>{facts.version}</dd>
              </div>
              <div>
                <dt>Schema</dt>
                <dd>Valid locally</dd>
              </div>
              <div>
                <dt>Release declaration</dt>
                <dd>{facts.releaseDeclaration}</dd>
              </div>
              <div>
                <dt>Read-only config check</dt>
                <dd>{facts.configurationCompatibility}</dd>
              </div>
              <div>
                <dt>DML/browser execution</dt>
                <dd>{facts.executionStatus}</dd>
              </div>
              <div>
                <dt>License</dt>
                <dd>{asset.license}</dd>
              </div>
              <div>
                <dt>Evidence updated</dt>
                <dd>{facts.verifiedAt}</dd>
              </div>
            </dl>
          </aside>
        </section>

        <section className={styles.warningBand}>
          <strong>Sandbox-only safety boundary.</strong>
          <span>
            Review generated calls, use synthetic data, and never run mutations
            against production. Cleanup removes the Opportunity and Lead
            references but converted Account or Contact records may remain.
          </span>
        </section>

        <section className={styles.assetDetailSection}>
          <div className={styles.assetSidebar}>
            <p className={styles.eyebrow}>Asset contents</p>
            <h2>Evidence, not a black box.</h2>
            <p>
              The canonical JSON below drives both this page and the download.
              It describes a plan; an approved adapter is still required to
              execute it and collect evidence.
            </p>
          </div>
          <div className={styles.detailGrid}>
            <article>
              <span>Objects</span>
              <h3>{facts.objects.length} records in scope</h3>
              <ul>
                {facts.objects.map((object) => (
                  <li key={object}>{object}</li>
                ))}
              </ul>
            </article>
            <article>
              <span>Permissions</span>
              <h3>{facts.permissions.length} declared capabilities</h3>
              <ul>
                {facts.permissions.map((permission) => (
                  <li key={permission}>{permission}</li>
                ))}
              </ul>
            </article>
            <article>
              <span>Bindings</span>
              <h3>{facts.bindingCount} portable inputs</h3>
              <ul>
                {Object.entries(asset.bindings).slice(0, 5).map(([key]) => (
                  <li key={key}>{key}</li>
                ))}
                <li>+ {facts.bindingCount - 5} more in source</li>
              </ul>
            </article>
            <article>
              <span>Environment coverage</span>
              <h3>Certification work remains</h3>
              <ul>
                {compatibility.orgArchetypes.map((org) => (
                  <li key={org.id}>{org.label}</li>
                ))}
              </ul>
            </article>
          </div>
        </section>

        <section className={styles.stageSection}>
          <div className={styles.sectionHeading}>
            <p className={styles.eyebrow}>Exact workflow</p>
            <h2>Setup → browser → persisted state → cleanup</h2>
          </div>
          <div className={styles.stageTimeline}>
            <article>
              <span>01 / setup</span>
              <h3>{asset.stages.setup.name}</h3>
              <p>
                POST a synthetic Lead and validate that Salesforce returns an
                identifier and a successful response.
              </p>
            </article>
            <article>
              <span>02 / browser</span>
              <h3>{asset.stages.browser.name}</h3>
              <ol>
                {asset.stages.browser.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </article>
            <article>
              <span>03 / assertions</span>
              <h3>{facts.assertionCount} persisted-state checks</h3>
              <ul>
                {asset.stages.assertions.map((assertion) => (
                  <li key={assertion.name}>
                    <strong>{assertion.name}</strong>
                    <code>{assertion.query}</code>
                  </li>
                ))}
              </ul>
            </article>
            <article>
              <span>04 / cleanup</span>
              <h3>{asset.stages.cleanup.name}</h3>
              <p>
                {facts.cleanupRequestCount} explicit DELETE requests are
                declared. Converted Account and Contact records require a
                separate reviewed policy.
              </p>
            </article>
          </div>
        </section>

        <section className={styles.compileSection} id="inspect">
          <div>
            <p className={styles.eyebrow}>Open source boundary</p>
            <h2>Inspect first. Bind second. Choose execution separately.</h2>
            <p>
              The community repository includes the source asset, example
              bindings, schema, and compatibility declaration. It does not
              include credentials, an org connector, or an execution claim.
            </p>
          </div>
          <pre>
            <code>{`packages/release-assets/
├── assets/sales-cloud/lead-to-closed-won/
│   ├── asset.json
│   └── bindings.example.json
├── schemas/asset.schema.json
└── certification/compatibility-matrix.json`}</code>
          </pre>
        </section>

        <section className={styles.commercialCta}>
          <div>
            <p className={styles.eyebrow}>Need managed execution?</p>
            <h2>Take the workflow from portable source to your real org.</h2>
            <p>
              Explore ContextQA&apos;s Salesforce testing approach or bring the
              flow, org constraints, and persona matrix to a tailored demo.
            </p>
          </div>
          <div className={styles.commercialActions}>
            <TrackedLink
              className={styles.primaryButton}
              href={contextQaUrl("solution", "asset_solution")}
              initialLocation={initialLocation}
              measurement={touchpoints.solution}
            >
              See the solution <span aria-hidden>↗</span>
            </TrackedLink>
            <TrackedLink
              className={styles.secondaryButtonLight}
              href={contextQaUrl("demo", "asset_demo")}
              initialLocation={initialLocation}
              measurement={touchpoints.demo}
            >
              Book a 30-minute demo
            </TrackedLink>
          </div>
        </section>
      </main>
      <MarketingFooter initialLocation={initialLocation} />
    </div>
  );
}
