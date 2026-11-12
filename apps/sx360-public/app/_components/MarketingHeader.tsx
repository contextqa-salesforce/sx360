import TrackedLink from "./TrackedLink";
import AttributionLink from "./AttributionLink";
import styles from "../campaign.module.css";
import {
  BASELINE_EXPERIMENT,
  type FunnelTouchpoint,
} from "@/lib/funnel";

const releaseRegisterTouchpoint = {
  eventName: "resource_view",
  placement: "global.header.release_register",
  assetId: "release-evidence-register",
  assetVersion: "0.1.0",
  ...BASELINE_EXPERIMENT,
  destination: "internal",
} as const satisfies FunnelTouchpoint;

export default function MarketingHeader({
  initialLocation,
}: {
  initialLocation: string;
}) {
  return (
    <header className={styles.header}>
      <AttributionLink
        aria-label="SX360 home"
        className={styles.brand}
        href="/"
        initialLocation={initialLocation}
      >
        <span className={styles.brandMark}>SX</span>
        <span>
          <strong>SX360</strong>
          <small>Release Lab</small>
        </span>
      </AttributionLink>
      <nav aria-label="Primary navigation">
        <AttributionLink
          href="/tools/release-readiness"
          initialLocation={initialLocation}
        >
          Evidence register
        </AttributionLink>
        <AttributionLink
          href="/releases/winter-27-testing-checklist"
          initialLocation={initialLocation}
        >
          Winter &apos;27
        </AttributionLink>
        <AttributionLink href="/#readiness" initialLocation={initialLocation}>
          Readiness check
        </AttributionLink>
        <AttributionLink href="/#watch" initialLocation={initialLocation}>
          Watch
        </AttributionLink>
        <TrackedLink
          className={styles.navDemo}
          href="/tools/release-readiness"
          initialLocation={initialLocation}
          measurement={releaseRegisterTouchpoint}
        >
          Use free tool
        </TrackedLink>
      </nav>
    </header>
  );
}
