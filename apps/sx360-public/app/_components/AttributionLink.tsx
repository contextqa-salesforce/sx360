"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { useAttributedHref } from "./useAttributedHref";

type AttributionLinkProps = Omit<ComponentProps<typeof Link>, "href"> & {
  href: string;
  initialLocation: string;
};

export default function AttributionLink({
  href,
  initialLocation,
  ...props
}: AttributionLinkProps) {
  return (
    <Link
      {...props}
      href={useAttributedHref(href, initialLocation)}
    />
  );
}
