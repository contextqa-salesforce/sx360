"use client";

import { useSyncExternalStore } from "react";
import {
  propagateAttribution,
  type FunnelTouchpoint,
} from "@/lib/funnel";

export function useAttributedHref(
  href: string,
  initialLocation: string,
  measurement?: FunnelTouchpoint,
) {
  const currentLocation = useSyncExternalStore(
    (notify) => {
      window.addEventListener("popstate", notify);
      window.addEventListener("hashchange", notify);
      return () => {
        window.removeEventListener("popstate", notify);
        window.removeEventListener("hashchange", notify);
      };
    },
    () => window.location.href,
    () => initialLocation,
  );
  return currentLocation
    ? propagateAttribution(href, currentLocation, measurement)
    : href;
}
