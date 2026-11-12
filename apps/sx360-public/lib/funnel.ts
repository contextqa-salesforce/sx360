export const FUNNEL_SCHEMA_VERSION = "1.0" as const;
export const SALESFORCE_INTENT = "salesforce_testing" as const;

export const FUNNEL_EVENT_DEFINITIONS = {
  resource_view: { stage: "discover" },
  resource_download: { stage: "engage" },
  video_start: { stage: "engage" },
  readiness_started: { stage: "evaluate" },
  readiness_completed: { stage: "evaluate" },
  release_register_started: { stage: "evaluate" },
  changes_imported: { stage: "evaluate" },
  assessment_completed: { stage: "evaluate" },
  report_exported: { stage: "engage" },
  managed_evidence_click: { stage: "convert" },
  solution_click: { stage: "evaluate" },
  demo_click: { stage: "convert" },
  demo_submitted: { stage: "convert" },
  qualified_inquiry: { stage: "qualify" },
  pipeline_created: { stage: "pipeline" },
  product_handoff: { stage: "product" },
} as const;

export type FunnelEventName = keyof typeof FUNNEL_EVENT_DEFINITIONS;
export type FunnelStage =
  (typeof FUNNEL_EVENT_DEFINITIONS)[FunnelEventName]["stage"];
export type FunnelDestination =
  | "internal"
  | "download"
  | "youtube"
  | "contextqa_solution"
  | "contextqa_demo"
  | "local_product"
  | "crm";
export type ReferralType =
  | "direct"
  | "answer_engine"
  | "search"
  | "partner"
  | "other";

export const ATTRIBUTION_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
] as const;

export type AttributionKey = (typeof ATTRIBUTION_KEYS)[number];

export type FunnelAttribution = Partial<Record<AttributionKey, string>> & {
  landing_path: string;
  referrer_host?: string;
  referral_type: ReferralType;
};

export type FunnelTouchpoint = {
  eventName: FunnelEventName;
  placement: string;
  assetId: string | null;
  assetVersion: string;
  experimentId: string;
  experimentVariant: string;
  destination: FunnelDestination;
};

export type FunnelEvent = {
  schema_version: typeof FUNNEL_SCHEMA_VERSION;
  event_id: string;
  event_name: FunnelEventName;
  funnel_stage: FunnelStage;
  occurred_at: string;
  placement: string;
  asset_id: string | null;
  asset_version: string;
  experiment_id: string;
  experiment_variant: string;
  destination: FunnelDestination;
  attribution: FunnelAttribution;
  consent: "granted";
};

export const BASELINE_EXPERIMENT = {
  experimentId: "salesforce-readiness-baseline",
  experimentVariant: "control",
} as const;

export const FUNNEL_SEQUENCE = [
  "resource_view",
  "resource_download",
  "video_start",
  "readiness_completed",
  "solution_click",
  "demo_click",
  "demo_submitted",
  "qualified_inquiry",
  "pipeline_created",
] as const satisfies readonly FunnelEventName[];

/**
 * Product-qualified demand signal for the client-only release register.
 * These milestones never include release names, change titles, owners,
 * evidence links, notes, or any other register contents.
 */
export const RELEASE_REGISTER_SEQUENCE = [
  "resource_view",
  "release_register_started",
  "changes_imported",
  "assessment_completed",
  "report_exported",
  "managed_evidence_click",
  "demo_submitted",
  "qualified_inquiry",
  "pipeline_created",
] as const satisfies readonly FunnelEventName[];

export const LIFECYCLE_EVENT_NAMES = [
  "demo_submitted",
  "qualified_inquiry",
  "pipeline_created",
] as const satisfies readonly FunnelEventName[];

export function isJsonMediaType(value: string | null): boolean {
  if (!value) return false;
  const mediaType = value.split(";", 1)[0]?.trim().toLowerCase();
  if (mediaType === "application/json") return true;
  return /^application\/[a-z0-9!#$&^_.+-]+\+json$/.test(mediaType);
}

const EVENT_KEYS = new Set([
  "schema_version",
  "event_id",
  "event_name",
  "funnel_stage",
  "occurred_at",
  "placement",
  "asset_id",
  "asset_version",
  "experiment_id",
  "experiment_variant",
  "destination",
  "attribution",
  "consent",
]);

const ATTRIBUTION_EVENT_KEYS = new Set([
  ...ATTRIBUTION_KEYS,
  "landing_path",
  "referrer_host",
  "referral_type",
]);

const DESTINATIONS = new Set<FunnelDestination>([
  "internal",
  "download",
  "youtube",
  "contextqa_solution",
  "contextqa_demo",
  "local_product",
  "crm",
]);

const REFERRAL_TYPES = new Set<ReferralType>([
  "direct",
  "answer_engine",
  "search",
  "partner",
  "other",
]);

const ANSWER_ENGINE_HOSTS = [
  "chatgpt.com",
  "perplexity.ai",
  "copilot.microsoft.com",
  "gemini.google.com",
  "claude.ai",
] as const;

const SEARCH_HOSTS = [
  "google.com",
  "bing.com",
  "duckduckgo.com",
  "search.brave.com",
] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function safeValue(value: string | null, max = 100): string | undefined {
  if (!value) return undefined;
  const normalized = value.trim().slice(0, max);
  return /^[a-zA-Z0-9][a-zA-Z0-9._~:/+\- ]*$/.test(normalized)
    ? normalized
    : undefined;
}

export type PageSearchParams = Record<
  string,
  string | string[] | undefined
>;

export function attributionLocationForPage(
  pageUrl: string,
  searchParams: PageSearchParams | undefined,
): string {
  const location = new URL(pageUrl);
  for (const key of ATTRIBUTION_KEYS) {
    const raw = searchParams?.[key];
    const value = safeValue(Array.isArray(raw) ? raw[0] ?? null : raw ?? null);
    if (value) location.searchParams.set(key, value);
  }
  return location.toString();
}

function safeHostname(value: string): string | undefined {
  const normalized = value.toLowerCase().replace(/\.$/, "").slice(0, 253);
  return /^[a-z0-9.-]+$/.test(normalized) ? normalized : undefined;
}

function hostnameMatches(hostname: string, candidates: readonly string[]) {
  return candidates.some(
    (candidate) =>
      hostname === candidate || hostname.endsWith(`.${candidate}`),
  );
}

export function classifyReferrer(hostname?: string): ReferralType {
  if (!hostname) return "direct";
  if (hostnameMatches(hostname, ANSWER_ENGINE_HOSTS)) return "answer_engine";
  if (hostnameMatches(hostname, SEARCH_HOSTS)) return "search";
  if (
    hostnameMatches(hostname, [
      "salesforce.com",
      "trailblazer.me",
      "linkedin.com",
      "youtube.com",
      "youtu.be",
    ])
  ) {
    return "partner";
  }
  return "other";
}

export function attributionFromUrl(
  currentLocation: string,
  referrer = "",
): FunnelAttribution {
  const current = new URL(currentLocation, "https://sx360.invalid");
  const attribution: FunnelAttribution = {
    landing_path: current.pathname.slice(0, 256) || "/",
    referral_type: "direct",
  };

  for (const key of ATTRIBUTION_KEYS) {
    const value = safeValue(current.searchParams.get(key));
    if (value) attribution[key] = value;
  }

  if (referrer) {
    try {
      const referrerUrl = new URL(referrer);
      const referrerHost = safeHostname(referrerUrl.hostname);
      if (referrerHost && referrerHost !== current.hostname.toLowerCase()) {
        attribution.referrer_host = referrerHost;
        attribution.referral_type = classifyReferrer(referrerHost);
      }
    } catch {
      // Invalid referrers are discarded rather than persisted.
    }
  }

  return attribution;
}

function isContextQaHost(hostname: string): boolean {
  return hostname === "contextqa.com" || hostname.endsWith(".contextqa.com");
}

export function propagateAttribution(
  destination: string,
  currentLocation: string,
  touchpoint?: FunnelTouchpoint,
): string {
  if (
    destination.startsWith("#") ||
    destination.startsWith("mailto:") ||
    destination.startsWith("tel:")
  ) {
    return destination;
  }

  try {
    const current = new URL(currentLocation);
    const target = new URL(destination, current);
    if (!["http:", "https:"].includes(target.protocol)) return destination;

    const isInternal = target.origin === current.origin;
    const isContextQa = isContextQaHost(target.hostname);
    if (!isInternal && !isContextQa) return destination;

    for (const key of ATTRIBUTION_KEYS) {
      const value = safeValue(current.searchParams.get(key));
      if (value) target.searchParams.set(key, value);
    }

    if (isContextQa) {
      target.searchParams.set("sx360_intent", SALESFORCE_INTENT);
      if (!target.searchParams.has("utm_term")) {
        target.searchParams.set("utm_term", SALESFORCE_INTENT);
      }
      if (touchpoint) {
        target.searchParams.set("sx360_placement", touchpoint.placement);
        target.searchParams.set(
          "sx360_asset_version",
          touchpoint.assetVersion,
        );
        target.searchParams.set(
          "sx360_experiment_id",
          touchpoint.experimentId,
        );
        target.searchParams.set(
          "sx360_experiment_variant",
          touchpoint.experimentVariant,
        );
      }
    }

    return isInternal
      ? `${target.pathname}${target.search}${target.hash}`
      : target.toString();
  } catch {
    return destination;
  }
}

export function createFunnelEvent(
  touchpoint: FunnelTouchpoint,
  attribution: FunnelAttribution,
  now = new Date(),
): FunnelEvent {
  return {
    schema_version: FUNNEL_SCHEMA_VERSION,
    event_id: crypto.randomUUID(),
    event_name: touchpoint.eventName,
    funnel_stage: FUNNEL_EVENT_DEFINITIONS[touchpoint.eventName].stage,
    occurred_at: now.toISOString(),
    placement: touchpoint.placement,
    asset_id: touchpoint.assetId,
    asset_version: touchpoint.assetVersion,
    experiment_id: touchpoint.experimentId,
    experiment_variant: touchpoint.experimentVariant,
    destination: touchpoint.destination,
    attribution,
    consent: "granted",
  };
}

export type FunnelValidation =
  | { success: true; data: FunnelEvent }
  | { success: false; issues: string[] };

function validateIdentifier(
  issues: string[],
  value: unknown,
  field: string,
  max = 120,
) {
  if (
    typeof value !== "string" ||
    value.length < 1 ||
    value.length > max ||
    !/^[a-zA-Z0-9][a-zA-Z0-9._:\-]*$/.test(value)
  ) {
    issues.push(`${field} is invalid`);
  }
}

export function validateFunnelEvent(input: unknown): FunnelValidation {
  const issues: string[] = [];
  if (!isRecord(input)) {
    return { success: false, issues: ["body must be an object"] };
  }

  for (const key of Object.keys(input)) {
    if (!EVENT_KEYS.has(key)) issues.push(`unknown field: ${key}`);
  }

  if (input.schema_version !== FUNNEL_SCHEMA_VERSION) {
    issues.push("schema_version is unsupported");
  }

  if (
    typeof input.event_id !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      input.event_id,
    )
  ) {
    issues.push("event_id must be a UUID v4");
  }
  validateIdentifier(issues, input.placement, "placement");
  validateIdentifier(issues, input.asset_version, "asset_version", 80);
  validateIdentifier(issues, input.experiment_id, "experiment_id");
  validateIdentifier(
    issues,
    input.experiment_variant,
    "experiment_variant",
    80,
  );

  if (
    input.asset_id !== null &&
    (typeof input.asset_id !== "string" ||
      input.asset_id.length > 120 ||
      !/^[a-zA-Z0-9][a-zA-Z0-9._:\-]*$/.test(input.asset_id))
  ) {
    issues.push("asset_id is invalid");
  }

  if (
    typeof input.event_name !== "string" ||
    !(input.event_name in FUNNEL_EVENT_DEFINITIONS)
  ) {
    issues.push("event_name is invalid");
  } else if (
    input.funnel_stage !==
    FUNNEL_EVENT_DEFINITIONS[input.event_name as FunnelEventName].stage
  ) {
    issues.push("funnel_stage does not match event_name");
  }

  if (
    typeof input.destination !== "string" ||
    !DESTINATIONS.has(input.destination as FunnelDestination)
  ) {
    issues.push("destination is invalid");
  }

  if (input.consent !== "granted") {
    issues.push("consent must be granted");
  }

  const occurredAt =
    typeof input.occurred_at === "string"
      ? Date.parse(input.occurred_at)
      : Number.NaN;
  const now = Date.now();
  if (
    !Number.isFinite(occurredAt) ||
    occurredAt < now - 7 * 24 * 60 * 60 * 1_000 ||
    occurredAt > now + 5 * 60 * 1_000
  ) {
    issues.push("occurred_at is outside the accepted window");
  }

  if (!isRecord(input.attribution)) {
    issues.push("attribution must be an object");
  } else {
    for (const key of Object.keys(input.attribution)) {
      if (!ATTRIBUTION_EVENT_KEYS.has(key)) {
        issues.push(`unknown attribution field: ${key}`);
      }
    }

    if (
      typeof input.attribution.landing_path !== "string" ||
      !input.attribution.landing_path.startsWith("/") ||
      input.attribution.landing_path.length > 256 ||
      /[?#]/.test(input.attribution.landing_path)
    ) {
      issues.push("attribution.landing_path is invalid");
    }

    if (
      typeof input.attribution.referral_type !== "string" ||
      !REFERRAL_TYPES.has(
        input.attribution.referral_type as ReferralType,
      )
    ) {
      issues.push("attribution.referral_type is invalid");
    }

    if (
      input.attribution.referrer_host !== undefined &&
      (typeof input.attribution.referrer_host !== "string" ||
        input.attribution.referrer_host.length > 253 ||
        !/^[a-z0-9.-]+$/.test(input.attribution.referrer_host))
    ) {
      issues.push("attribution.referrer_host is invalid");
    }

    for (const key of ATTRIBUTION_KEYS) {
      const value = input.attribution[key];
      if (
        value !== undefined &&
        (typeof value !== "string" ||
          value.length > 100 ||
          !/^[a-zA-Z0-9][a-zA-Z0-9._~:/+\- ]*$/.test(value))
      ) {
        issues.push(`attribution.${key} is invalid`);
      }
    }
  }

  return issues.length
    ? { success: false, issues }
    : { success: true, data: input as FunnelEvent };
}
