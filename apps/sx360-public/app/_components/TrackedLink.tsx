"use client";

import type {
  AnchorHTMLAttributes,
  MouseEvent,
} from "react";
import type { FunnelTouchpoint } from "@/lib/funnel";
import { trackFunnelEvent } from "@/lib/funnel-client";
import { useAttributedHref } from "./useAttributedHref";

type TrackedLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string;
  initialLocation: string;
  measurement: FunnelTouchpoint;
};

export default function TrackedLink({
  href,
  initialLocation,
  measurement,
  onClick,
  ...props
}: TrackedLinkProps) {
  const resolvedHref = useAttributedHref(
    href,
    initialLocation,
    measurement,
  );

  function track(event: MouseEvent<HTMLAnchorElement>) {
    void trackFunnelEvent(measurement);
    onClick?.(event);
  }

  return <a {...props} href={resolvedHref} onClick={track} />;
}
