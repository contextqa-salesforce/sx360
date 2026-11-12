"use client";

import { resetAnalyticsConsent } from "@/lib/funnel-client";
import styles from "../campaign.module.css";

export default function AnalyticsChoices() {
  return (
    <button
      className={styles.footerPreference}
      onClick={resetAnalyticsConsent}
      type="button"
    >
      Analytics choices
    </button>
  );
}
