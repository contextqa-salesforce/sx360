"use client";

import { useEffect, useRef } from "react";
import {
  CONSENT_CHANGED_EVENT,
  readAnalyticsConsent,
  trackFunnelEvent,
} from "@/lib/funnel-client";
import type { FunnelTouchpoint } from "@/lib/funnel";

export default function FunnelView({
  measurement,
}: {
  measurement: FunnelTouchpoint;
}) {
  const sent = useRef(false);

  useEffect(() => {
    function sendWhenAllowed() {
      if (sent.current || readAnalyticsConsent() !== "granted") return;
      sent.current = true;
      void trackFunnelEvent(measurement);
    }

    sendWhenAllowed();
    window.addEventListener(CONSENT_CHANGED_EVENT, sendWhenAllowed);
    return () =>
      window.removeEventListener(CONSENT_CHANGED_EVENT, sendWhenAllowed);
  }, [measurement]);

  return null;
}
