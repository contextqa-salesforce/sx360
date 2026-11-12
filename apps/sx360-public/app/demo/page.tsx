import MarketingFooter from "../_components/MarketingFooter";
import MarketingHeader from "../_components/MarketingHeader";
import AttributionLink from "../_components/AttributionLink";
import styles from "./page.module.css";
import {
  attributionLocationForPage,
  type PageSearchParams,
} from "@/lib/funnel";
import { absoluteUrl } from "@/lib/site";

export default async function DemoPage({
  searchParams,
}: {
  searchParams?: Promise<PageSearchParams>;
}) {
  const initialLocation = attributionLocationForPage(
    absoluteUrl("/demo"),
    await searchParams,
  );
  return (
    <div className={styles.shell}>
      <MarketingHeader initialLocation={initialLocation} />
      <main className={styles.main} id="main-content" tabIndex={-1}>
        <p className={styles.eyebrow}>Private by default</p>
        <h1>The functional product now runs separately.</h1>
        <p className={styles.lead}>
          The public release lab contains only crawlable guidance and open test
          assets. Salesforce credentials, AI keys, org snapshots, queries, and
          knowledge history stay in the local product workspace.
        </p>
        <div className={styles.steps}>
          <article>
            <span>1</span>
            <h2>Configure</h2>
            <p>
              Copy the example environment file and add a least-privilege
              Salesforce token. AI and publishing credentials remain optional.
            </p>
          </article>
          <article>
            <span>2</span>
            <h2>Start</h2>
            <p>
              Run <code>npm run dev:app</code> from the repository root and
              open the local address printed by the product server.
            </p>
          </article>
          <article>
            <span>3</span>
            <h2>Synchronize</h2>
            <p>
              Run a read-only org sync, then search metadata, inspect changes,
              trace impact, audit configuration, and save grounded answers.
            </p>
          </article>
        </div>
        <div className={styles.actions}>
          <AttributionLink href="/" initialLocation={initialLocation}>
            Return to the release lab
          </AttributionLink>
          <AttributionLink
            href="/releases/winter-27-testing-checklist"
            initialLocation={initialLocation}
          >
            Open the release checklist
          </AttributionLink>
        </div>
      </main>
      <MarketingFooter initialLocation={initialLocation} />
    </div>
  );
}
