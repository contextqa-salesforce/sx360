"use client";

import {
  ATTRIBUTION_KEYS,
  attributionFromUrl,
  createFunnelEvent,
  type FunnelAttribution,
  type FunnelTouchpoint,
} from "./funnel.ts";

export const ANALYTICS_CONSENT_KEY = "sx360_analytics_consent";
export const ATTRIBUTION_SESSION_KEY = "sx360_funnel_attribution";
export const CONSENT_CHANGED_EVENT = "sx360:consent-changed";

export type AnalyticsConsent = "granted" | "denied" | null;

export function readAnalyticsConsent(): AnalyticsConsent {
  try {
    const value = window.localStorage.getItem(ANALYTICS_CONSENT_KEY);
    return value === "granted" || value === "denied" ? value : null;
  } catch {
    return null;
  }
}

export function writeAnalyticsConsent(value: Exclude<AnalyticsConsent, null>) {
  try {
    window.localStorage.setItem(ANALYTICS_CONSENT_KEY, value);
  } catch {
    // A blocked preference store leaves analytics disabled.
  }
  if (value === "denied") clearFunnelAttribution();
  window.dispatchEvent(
    new CustomEvent(CONSENT_CHANGED_EVENT, { detail: value }),
  );
}

export function resetAnalyticsConsent() {
  try {
    window.localStorage.removeItem(ANALYTICS_CONSENT_KEY);
  } catch {
    // If storage is blocked, analytics is already disabled.
  }
  clearFunnelAttribution();
  window.dispatchEvent(new CustomEvent(CONSENT_CHANGED_EVENT));
}

export function clearFunnelAttribution() {
  try {
    window.sessionStorage.removeItem(ATTRIBUTION_SESSION_KEY);
  } catch {
    // A blocked session store simply disables first-touch persistence.
  }
}

function safeSessionAttribution(value: unknown): FunnelAttribution | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const input = value as Record<string, unknown>;
  const allowed = new Set([
    ...ATTRIBUTION_KEYS,
    "landing_path",
    "referrer_host",
    "referral_type",
  ]);
  if (Object.keys(input).some((key) => !allowed.has(key))) return null;
  if (
    typeof input.landing_path !== "string" ||
    !input.landing_path.startsWith("/") ||
    input.landing_path.length > 256 ||
    /[?#]/.test(input.landing_path)
  ) {
    return null;
  }

  const query = new URLSearchParams();
  for (const key of ATTRIBUTION_KEYS) {
    const valueAtKey = input[key];
    if (valueAtKey === undefined) continue;
    if (typeof valueAtKey !== "string") return null;
    query.set(key, valueAtKey);
  }

  let referrer = "";
  if (input.referrer_host !== undefined) {
    if (
      typeof input.referrer_host !== "string" ||
      !/^[a-z0-9.-]+$/.test(input.referrer_host) ||
      input.referrer_host.length > 253
    ) {
      return null;
    }
    referrer = `https://${input.referrer_host}/`;
  }

  const normalized = attributionFromUrl(
    `https://sx360.invalid${input.landing_path}?${query}`,
    referrer,
  );
  if (normalized.referral_type !== input.referral_type) return null;
  for (const key of ATTRIBUTION_KEYS) {
    if (normalized[key] !== input[key]) return null;
  }
  return normalized;
}

function readSessionAttribution(): FunnelAttribution | null {
  try {
    const stored = window.sessionStorage.getItem(ATTRIBUTION_SESSION_KEY);
    if (!stored) return null;
    return safeSessionAttribution(JSON.parse(stored));
  } catch {
    return null;
  }
}

function writeSessionAttribution(attribution: FunnelAttribution) {
  try {
    window.sessionStorage.setItem(
      ATTRIBUTION_SESSION_KEY,
      JSON.stringify(attribution),
    );
  } catch {
    // A blocked session store leaves events on current-page attribution.
  }
}

export function resolveFunnelAttribution(
  currentLocation: string,
  referrer = "",
): FunnelAttribution {
  const current = attributionFromUrl(currentLocation, referrer);
  const stored = readSessionAttribution();
  const campaignChanged = ATTRIBUTION_KEYS.some(
    (key) => current[key] && current[key] !== stored?.[key],
  );
  const startsNewAcquisition =
    Boolean(current.referrer_host) || Boolean(campaignChanged);
  const resolved = stored && !startsNewAcquisition ? stored : current;
  writeSessionAttribution(resolved);
  return resolved;
}

export async function trackFunnelEvent(
  touchpoint: FunnelTouchpoint,
): Promise<"accepted" | "consent_required" | "failed"> {
  if (readAnalyticsConsent() !== "granted") return "consent_required";

  const payload = createFunnelEvent(
    touchpoint,
    resolveFunnelAttribution(window.location.href, document.referrer),
  );

  window.dispatchEvent(
    new CustomEvent("sx360:funnel-event", { detail: payload }),
  );

  try {
    const response = await fetch("/api/events", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
      credentials: "same-origin",
      keepalive: true,
    });
    return response.ok ? "accepted" : "failed";
  } catch {
    return "failed";
  }
}
