import { SALESFORCE_VIDEO_URL, contextQaUrl } from "@/lib/site";
import {
  BASELINE_EXPERIMENT,
  type FunnelTouchpoint,
} from "@/lib/funnel";
import TrackedLink from "./TrackedLink";
import AnalyticsChoices from "./AnalyticsChoices";
import AttributionLink from "./AttributionLink";
import styles from "../campaign.module.css";

const touchpoints = {
  register: {
    eventName: "resource_view",
    placement: "global.footer.release_register",
    assetId: "release-evidence-register",
    assetVersion: "0.1.0",
    ...BASELINE_EXPERIMENT,
    destination: "internal",
  },
  asset: {
    eventName: "resource_view",
    placement: "global.footer.asset",
    assetId: "lead-to-closed-won",
    assetVersion: "0.1.0",
    ...BASELINE_EXPERIMENT,
    destination: "internal",
  },
  download: {
    eventName: "resource_download",
    placement: "global.footer.download",
    assetId: "lead-to-closed-won",
    assetVersion: "0.1.0",
    ...BASELINE_EXPERIMENT,
    destination: "download",
  },
  product: {
    eventName: "product_handoff",
    placement: "global.footer.local_product",
    assetId: "sx360-local-product",
    assetVersion: "0.1.0",
    ...BASELINE_EXPERIMENT,
    destination: "local_product",
  },
  solution: {
    eventName: "solution_click",
    placement: "global.footer.solution",
    assetId: "salesforce-testing",
    assetVersion: "contextqa-salesforce-page",
    ...BASELINE_EXPERIMENT,
    destination: "contextqa_solution",
  },
  video: {
    eventName: "video_start",
    placement: "global.footer.video",
    assetId: "salesforce-release-overview",
    assetVersion: "youtube-nOWSBN_i_jU",
    ...BASELINE_EXPERIMENT,
    destination: "youtube",
  },
} as const satisfies Record<string, FunnelTouchpoint>;

export default function MarketingFooter({
  initialLocation,
}: {
  initialLocation: string;
}) {
  return (
    <footer className={styles.footer}>
      <div>
        <AttributionLink
          aria-label="SX360 home"
          className={styles.brand}
          href="/"
          initialLocation={initialLocation}
        >
          <span className={styles.brandMark}>SX</span>
          <span>
            <strong>SX360</strong>
            <small>Open source · local first</small>
          </span>
        </AttributionLink>
        <p>
          A local-first release evidence register and portable test assets for
          teams that need every release decision to stay reviewable.
        </p>
      </div>
      <div className={styles.footerLinks}>
        <TrackedLink
          href="/tools/release-readiness"
          initialLocation={initialLocation}
          measurement={touchpoints.register}
        >
          Release evidence register
        </TrackedLink>
        <TrackedLink
          href="/assets/lead-to-closed-won"
          initialLocation={initialLocation}
          measurement={touchpoints.asset}
        >
          Lead-to-Closed-Won asset
        </TrackedLink>
        <TrackedLink
          href="/downloads/lead-to-closed-won"
          initialLocation={initialLocation}
          measurement={touchpoints.download}
        >
          Download JSON
        </TrackedLink>
        <TrackedLink
          href={contextQaUrl("solution", "global_footer_solution")}
          initialLocation={initialLocation}
          measurement={touchpoints.solution}
        >
          ContextQA solution
        </TrackedLink>
        <TrackedLink
          href={SALESFORCE_VIDEO_URL}
          initialLocation={initialLocation}
          measurement={touchpoints.video}
        >
          Watch the walkthrough
        </TrackedLink>
        <AnalyticsChoices />
      </div>
      <p className={styles.legal}>
        Salesforce is a trademark of Salesforce, Inc. SX360 is an independent
        open-source project and is not affiliated with, sponsored by, or
        endorsed by Salesforce. Other marks belong to their respective owners.
      </p>
    </footer>
  );
}
