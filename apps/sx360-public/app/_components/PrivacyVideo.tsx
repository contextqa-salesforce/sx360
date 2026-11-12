"use client";

import { useState } from "react";
import type { FunnelTouchpoint } from "@/lib/funnel";
import { trackFunnelEvent } from "@/lib/funnel-client";
import styles from "../campaign.module.css";

export default function PrivacyVideo({
  embedUrl,
  measurement,
  title,
}: {
  embedUrl: string;
  measurement: FunnelTouchpoint;
  title: string;
}) {
  const [started, setStarted] = useState(false);

  if (started) {
    return (
      <iframe
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowFullScreen
        loading="lazy"
        src={`${embedUrl}?rel=0&autoplay=1`}
        title={title}
      />
    );
  }

  return (
    <button
      aria-label={`Play ${title}`}
      className={styles.videoGate}
      onClick={() => {
        void trackFunnelEvent(measurement);
        setStarted(true);
      }}
      type="button"
    >
      <span aria-hidden>▶</span>
      <strong>Play the 80-second overview</strong>
      <small>
        YouTube loads only after you choose play. Anonymous SX360 analytics
        requires your separate consent.
      </small>
    </button>
  );
}
