"use client";

import { useSyncExternalStore } from "react";
import {
  ANALYTICS_CONSENT_KEY,
  CONSENT_CHANGED_EVENT,
  clearFunnelAttribution,
  readAnalyticsConsent,
  writeAnalyticsConsent,
  type AnalyticsConsent,
} from "@/lib/funnel-client";
import styles from "../campaign.module.css";

export default function FunnelConsent() {
  const consent = useSyncExternalStore<AnalyticsConsent>(
    (notify) => {
      function handleStorage(event: StorageEvent) {
        if (
          event.key === null ||
          event.key === ANALYTICS_CONSENT_KEY
        ) {
          if (readAnalyticsConsent() !== "granted") {
            clearFunnelAttribution();
          }
          notify();
        }
      }
      window.addEventListener(CONSENT_CHANGED_EVENT, notify);
      window.addEventListener("storage", handleStorage);
      return () => {
        window.removeEventListener(CONSENT_CHANGED_EVENT, notify);
        window.removeEventListener("storage", handleStorage);
      };
    },
    readAnalyticsConsent,
    () => "denied",
  );

  if (consent) return null;

  function decide(value: Exclude<AnalyticsConsent, null>) {
    writeAnalyticsConsent(value);
  }

  return (
    <aside
      aria-label="Anonymous analytics preference"
      className={styles.consentBanner}
    >
      <div>
        <strong>Help improve this release lab?</strong>
        <p>
          Allow anonymous, first-party funnel events. We store CTA placement,
          asset and experiment versions, campaign tags, and referring domain—not
          names, email addresses, form contents, full referrer URLs, or IP
          addresses.
        </p>
      </div>
      <div className={styles.consentActions}>
        <button onClick={() => decide("granted")} type="button">
          Allow anonymous analytics
        </button>
        <button onClick={() => decide("denied")} type="button">
          No thanks
        </button>
      </div>
    </aside>
  );
}
