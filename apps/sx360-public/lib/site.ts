import type { Metadata } from "next";
import {
  BASELINE_EXPERIMENT,
  SALESFORCE_INTENT,
} from "./funnel.ts";

const FALLBACK_SITE_URL =
  "https://sx360-open-source.deep-inbound.chatgpt.site";

function normalizeSiteUrl(candidate: string | undefined): string {
  try {
    const url = new URL(candidate || FALLBACK_SITE_URL);
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      return FALLBACK_SITE_URL;
    }
    return url.origin;
  } catch {
    return FALLBACK_SITE_URL;
  }
}

export const SITE_URL = normalizeSiteUrl(process.env.NEXT_PUBLIC_SITE_URL);

export const CONTEXTQA_SALESFORCE_URL =
  "https://contextqa.com/solutions/salesforce-testing/";
export const CONTEXTQA_DEMO_URL = "https://contextqa.com/book-a-demo/";
export const SALESFORCE_VIDEO_URL =
  "https://www.youtube.com/watch?v=nOWSBN_i_jU";
export const SALESFORCE_VIDEO_EMBED_URL =
  "https://www.youtube-nocookie.com/embed/nOWSBN_i_jU";

export function absoluteUrl(path = "/"): string {
  return new URL(path, `${SITE_URL}/`).toString();
}

export const WEBSITE_ID = `${absoluteUrl("/")}#website`;

const SOCIAL_IMAGE = {
  url: "/sx360-release-evidence-og.jpg",
  width: 1200,
  height: 630,
  alt: "SX360 Release Evidence Register — know what changed and prove what was tested",
} as const;

export function socialMetadata({
  description,
  path,
  title,
}: {
  description: string;
  path: string;
  title: string;
}): Pick<Metadata, "openGraph" | "twitter"> {
  return {
    openGraph: {
      title,
      description,
      type: "website",
      url: path,
      siteName: "SX360",
      locale: "en_US",
      images: [SOCIAL_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [SOCIAL_IMAGE.url],
    },
  };
}

export function contextQaUrl(
  destination: "solution" | "demo",
  content: string,
): string {
  return campaignUrl(
    destination === "solution"
      ? CONTEXTQA_SALESFORCE_URL
      : CONTEXTQA_DEMO_URL,
    content,
    "opensource",
  );
}

/**
 * Create an attributable discovery URL for links emitted by llms.txt.
 *
 * These URLs are intentionally separate from canonical and structured-data
 * identity URLs. They preserve clean canonical entities while making a click
 * from the supplemental answer-engine map measurable end to end.
 */
export function machineReadableUrl(
  destination: string,
  content: string,
): string {
  return campaignUrl(destination, content, "answer_engine");
}

function campaignUrl(
  destination: string,
  content: string,
  medium: "answer_engine" | "opensource",
): string {
  const url = new URL(destination, `${SITE_URL}/`);
  url.searchParams.set("utm_source", "sx360");
  url.searchParams.set("utm_medium", medium);
  url.searchParams.set("utm_campaign", "salesforce_release_readiness");
  url.searchParams.set("utm_content", content);
  url.searchParams.set("utm_term", SALESFORCE_INTENT);
  url.searchParams.set("sx360_intent", SALESFORCE_INTENT);
  url.searchParams.set("sx360_placement", content);
  url.searchParams.set(
    "sx360_experiment_id",
    BASELINE_EXPERIMENT.experimentId,
  );
  url.searchParams.set(
    "sx360_experiment_variant",
    BASELINE_EXPERIMENT.experimentVariant,
  );
  return url.toString();
}
