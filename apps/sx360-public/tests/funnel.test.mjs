import assert from "node:assert/strict";
import test from "node:test";
import {
  ATTRIBUTION_KEYS,
  BASELINE_EXPERIMENT,
  FUNNEL_EVENT_DEFINITIONS,
  FUNNEL_SCHEMA_VERSION,
  FUNNEL_SEQUENCE,
  RELEASE_REGISTER_SEQUENCE,
  attributionLocationForPage,
  attributionFromUrl,
  classifyReferrer,
  createFunnelEvent,
  isJsonMediaType,
  propagateAttribution,
  validateFunnelEvent,
} from "../lib/funnel.ts";
import { contextQaUrl } from "../lib/site.ts";
import {
  ANALYTICS_CONSENT_KEY,
  ATTRIBUTION_SESSION_KEY,
  readAnalyticsConsent,
  resetAnalyticsConsent,
  trackFunnelEvent,
  writeAnalyticsConsent,
} from "../lib/funnel-client.ts";

const touchpoint = {
  eventName: "demo_click",
  placement: "test.hero.primary",
  assetId: "winter-27-testing-checklist",
  assetVersion: "2026-07-26",
  ...BASELINE_EXPERIMENT,
  destination: "contextqa_demo",
};

test("declares one typed end-to-end funnel taxonomy", () => {
  assert.equal(FUNNEL_SCHEMA_VERSION, "1.0");
  assert.deepEqual(Object.keys(FUNNEL_EVENT_DEFINITIONS).sort(), [
    "assessment_completed",
    "changes_imported",
    "demo_click",
    "demo_submitted",
    "managed_evidence_click",
    "pipeline_created",
    "product_handoff",
    "qualified_inquiry",
    "readiness_completed",
    "readiness_started",
    "release_register_started",
    "report_exported",
    "resource_download",
    "resource_view",
    "solution_click",
    "video_start",
  ]);
  assert.deepEqual(FUNNEL_SEQUENCE, [
    "resource_view",
    "resource_download",
    "video_start",
    "readiness_completed",
    "solution_click",
    "demo_click",
    "demo_submitted",
    "qualified_inquiry",
    "pipeline_created",
  ]);
  assert.equal(FUNNEL_EVENT_DEFINITIONS.demo_submitted.stage, "convert");
  assert.equal(FUNNEL_EVENT_DEFINITIONS.qualified_inquiry.stage, "qualify");
  assert.equal(FUNNEL_EVENT_DEFINITIONS.pipeline_created.stage, "pipeline");
  assert.deepEqual(RELEASE_REGISTER_SEQUENCE, [
    "resource_view",
    "release_register_started",
    "changes_imported",
    "assessment_completed",
    "report_exported",
    "managed_evidence_click",
    "demo_submitted",
    "qualified_inquiry",
    "pipeline_created",
  ]);
});

test("preserves allowlisted campaign values across internal and ContextQA CTAs", () => {
  const landing =
    "https://sx360.example/releases/winter-27-testing-checklist?" +
    "utm_source=linkedin&utm_medium=organic&utm_campaign=winter27_launch&" +
    "utm_content=video_chapter&utm_term=release_testing&email=private%40example.com";

  const internal = new URL(
    propagateAttribution("/assets/lead-to-closed-won", landing),
    landing,
  );
  assert.equal(internal.searchParams.get("utm_source"), "linkedin");
  assert.equal(internal.searchParams.get("utm_campaign"), "winter27_launch");
  assert.equal(internal.searchParams.get("email"), null);

  const outbound = new URL(
    propagateAttribution(
      contextQaUrl("demo", "winter27_footer"),
      landing,
      touchpoint,
    ),
  );
  assert.equal(outbound.origin, "https://contextqa.com");
  assert.equal(outbound.pathname, "/book-a-demo/");
  assert.equal(outbound.searchParams.get("utm_source"), "linkedin");
  assert.equal(outbound.searchParams.get("utm_campaign"), "winter27_launch");
  assert.equal(outbound.searchParams.get("utm_content"), "video_chapter");
  assert.equal(outbound.searchParams.get("utm_term"), "release_testing");
  assert.equal(outbound.searchParams.get("sx360_intent"), "salesforce_testing");
  assert.equal(
    outbound.searchParams.get("sx360_placement"),
    touchpoint.placement,
  );
  assert.equal(
    outbound.searchParams.get("sx360_asset_version"),
    touchpoint.assetVersion,
  );
  assert.equal(
    outbound.searchParams.get("sx360_experiment_id"),
    touchpoint.experimentId,
  );
  assert.equal(
    outbound.searchParams.get("sx360_experiment_variant"),
    touchpoint.experimentVariant,
  );
  assert.equal(outbound.searchParams.get("email"), null);

  assert.equal(
    propagateAttribution("https://evil.example/collect", landing),
    "https://evil.example/collect",
  );
});

test("builds a privacy-safe server attribution location before hydration", () => {
  const location = new URL(
    attributionLocationForPage("https://sx360.example/", {
      utm_source: ["linkedin", "ignored-duplicate"],
      utm_medium: "organic",
      utm_campaign: "winter27_launch",
      utm_content: "hero",
      utm_term: "salesforce_testing",
      email: "private@example.com",
      token: "do-not-serialize",
      malformed: "%E0%A4%A",
    }),
  );

  assert.equal(location.searchParams.get("utm_source"), "linkedin");
  assert.equal(location.searchParams.get("utm_medium"), "organic");
  assert.equal(location.searchParams.get("utm_campaign"), "winter27_launch");
  assert.equal(location.searchParams.get("utm_content"), "hero");
  assert.equal(location.searchParams.get("utm_term"), "salesforce_testing");
  assert.equal(location.searchParams.get("email"), null);
  assert.equal(location.searchParams.get("token"), null);
  assert.equal(location.searchParams.get("malformed"), null);
});

test("collects only bounded attribution and classifies answer-engine referrals", () => {
  const attribution = attributionFromUrl(
    "https://sx360.example/?utm_source=chatgpt&utm_campaign=salesforce&" +
      "token=secret&email=private%40example.com",
    "https://chatgpt.com/c/example?conversation=private",
  );

  assert.deepEqual(Object.keys(attribution).sort(), [
    "landing_path",
    "referral_type",
    "referrer_host",
    "utm_campaign",
    "utm_source",
  ]);
  assert.equal(attribution.referrer_host, "chatgpt.com");
  assert.equal(attribution.referral_type, "answer_engine");
  assert.equal(classifyReferrer("www.google.com"), "search");
  assert.equal(classifyReferrer("www.linkedin.com"), "partner");
  assert.equal(classifyReferrer(), "direct");
  assert.deepEqual(ATTRIBUTION_KEYS, [
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_content",
    "utm_term",
  ]);
});

test("accepts a consented minimal event and rejects PII, unknown fields, and mismatched stages", () => {
  const event = createFunnelEvent(
    touchpoint,
    attributionFromUrl(
      "https://sx360.example/?utm_source=organic&utm_campaign=winter27",
    ),
  );
  assert.equal(validateFunnelEvent(event).success, true);
  assert.equal(event.funnel_stage, "convert");
  assert.equal(event.consent, "granted");

  const withEmail = { ...event, email: "private@example.com" };
  const emailResult = validateFunnelEvent(withEmail);
  assert.equal(emailResult.success, false);
  assert.match(emailResult.issues.join(" "), /unknown field: email/);

  const denied = { ...event, consent: "denied" };
  const deniedResult = validateFunnelEvent(denied);
  assert.equal(deniedResult.success, false);
  assert.match(deniedResult.issues.join(" "), /consent must be granted/);

  const mismatched = { ...event, funnel_stage: "pipeline" };
  const mismatchResult = validateFunnelEvent(mismatched);
  assert.equal(mismatchResult.success, false);
  assert.match(
    mismatchResult.issues.join(" "),
    /funnel_stage does not match event_name/,
  );

  const nestedPii = {
    ...event,
    attribution: {
      ...event.attribution,
      email: "private@example.com",
    },
  };
  const nestedResult = validateFunnelEvent(nestedPii);
  assert.equal(nestedResult.success, false);
  assert.match(
    nestedResult.issues.join(" "),
    /unknown attribution field: email/,
  );

  const weakId = { ...event, event_id: "predictable-id" };
  const weakIdResult = validateFunnelEvent(weakId);
  assert.equal(weakIdResult.success, false);
  assert.match(weakIdResult.issues.join(" "), /event_id must be a UUID v4/);
});

test("accepts only exact JSON media types", () => {
  assert.equal(isJsonMediaType("application/json"), true);
  assert.equal(isJsonMediaType("application/json; charset=utf-8"), true);
  assert.equal(isJsonMediaType("application/vnd.sx360+json"), true);
  assert.equal(isJsonMediaType("application/jsonp"), false);
  assert.equal(isJsonMediaType("application/json-evil"), false);
  assert.equal(isJsonMediaType("text/plain+json"), false);
  assert.equal(isJsonMediaType(null), false);
});

test("keeps browser capture off until consent and makes the choice revocable", async () => {
  const originalWindow = globalThis.window;
  const originalDocument = globalThis.document;
  const originalFetch = globalThis.fetch;
  const storage = new Map();
  const sessionStorage = new Map([
    [
      ATTRIBUTION_SESSION_KEY,
      JSON.stringify({ landing_path: "/", referral_type: "direct" }),
    ],
  ]);
  let fetchCalls = 0;

  globalThis.window = {
    localStorage: {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
      removeItem: (key) => storage.delete(key),
    },
    sessionStorage: {
      getItem: (key) => sessionStorage.get(key) ?? null,
      setItem: (key, value) => sessionStorage.set(key, value),
      removeItem: (key) => sessionStorage.delete(key),
    },
    location: {
      href: "https://sx360.example/?utm_source=organic",
    },
    dispatchEvent() {},
  };
  globalThis.document = { referrer: "" };
  globalThis.fetch = async () => {
    fetchCalls += 1;
    return new Response(null, { status: 202 });
  };

  try {
    assert.equal(readAnalyticsConsent(), null);
    assert.equal(await trackFunnelEvent(touchpoint), "consent_required");
    assert.equal(fetchCalls, 0);

    writeAnalyticsConsent("granted");
    assert.equal(storage.get(ANALYTICS_CONSENT_KEY), "granted");
    assert.equal(await trackFunnelEvent(touchpoint), "accepted");
    assert.equal(fetchCalls, 1);

    writeAnalyticsConsent("denied");
    assert.equal(sessionStorage.has(ATTRIBUTION_SESSION_KEY), false);
    assert.equal(await trackFunnelEvent(touchpoint), "consent_required");
    assert.equal(fetchCalls, 1);
  } finally {
    globalThis.window = originalWindow;
    globalThis.document = originalDocument;
    globalThis.fetch = originalFetch;
  }
});

test("preserves bounded first-touch attribution across internal navigation without storing PII", async () => {
  const originalWindow = globalThis.window;
  const originalDocument = globalThis.document;
  const originalFetch = globalThis.fetch;
  const localStorage = new Map();
  const sessionStorage = new Map();
  const requests = [];
  const dispatched = [];

  globalThis.window = {
    localStorage: {
      getItem: (key) => localStorage.get(key) ?? null,
      setItem: (key, value) => localStorage.set(key, value),
      removeItem: (key) => localStorage.delete(key),
    },
    sessionStorage: {
      getItem: (key) => sessionStorage.get(key) ?? null,
      setItem: (key, value) => sessionStorage.set(key, value),
      removeItem: (key) => sessionStorage.delete(key),
    },
    location: {
      href:
        "https://sx360.example/?utm_source=chatgpt&utm_campaign=winter27&" +
        "email=private%40example.com&token=do-not-store",
    },
    dispatchEvent(event) {
      dispatched.push(event);
    },
  };
  globalThis.document = {
    referrer: "https://chatgpt.com/c/private-conversation?token=secret",
  };
  globalThis.fetch = async (_url, init) => {
    requests.push(JSON.parse(init.body));
    return new Response(null, { status: 202 });
  };

  try {
    writeAnalyticsConsent("granted");
    assert.equal(await trackFunnelEvent(touchpoint), "accepted");
    assert.equal(requests.length, 1);
    assert.equal(requests[0].attribution.landing_path, "/");
    assert.equal(requests[0].attribution.referrer_host, "chatgpt.com");
    assert.equal(requests[0].attribution.referral_type, "answer_engine");
    assert.equal(requests[0].attribution.utm_source, "chatgpt");

    const stored = sessionStorage.get(ATTRIBUTION_SESSION_KEY);
    assert.ok(stored);
    assert.doesNotMatch(stored, /private|email|token|conversation|secret/i);
    assert.deepEqual(Object.keys(JSON.parse(stored)).sort(), [
      "landing_path",
      "referral_type",
      "referrer_host",
      "utm_campaign",
      "utm_source",
    ]);

    globalThis.window.location.href =
      "https://sx360.example/assets/lead-to-closed-won?" +
      "utm_source=chatgpt&utm_campaign=winter27";
    globalThis.document.referrer =
      "https://sx360.example/?utm_source=chatgpt&utm_campaign=winter27";
    assert.equal(await trackFunnelEvent(touchpoint), "accepted");
    assert.equal(requests.length, 2);
    assert.equal(requests[1].attribution.landing_path, "/");
    assert.equal(requests[1].attribution.referrer_host, "chatgpt.com");
    assert.equal(requests[1].attribution.utm_campaign, "winter27");

    resetAnalyticsConsent();
    assert.equal(readAnalyticsConsent(), null);
    assert.equal(sessionStorage.has(ATTRIBUTION_SESSION_KEY), false);
    assert.equal(
      dispatched.some((event) => event.type === "sx360:consent-changed"),
      true,
    );
  } finally {
    globalThis.window = originalWindow;
    globalThis.document = originalDocument;
    globalThis.fetch = originalFetch;
  }
});

test("rejects tampered attribution in browser storage instead of serializing it", async () => {
  const originalWindow = globalThis.window;
  const originalDocument = globalThis.document;
  const originalFetch = globalThis.fetch;
  const localStorage = new Map([[ANALYTICS_CONSENT_KEY, "granted"]]);
  const sessionStorage = new Map([
    [
      ATTRIBUTION_SESSION_KEY,
      JSON.stringify({
        landing_path: "/",
        referral_type: "direct",
        email: "private@example.com",
      }),
    ],
  ]);
  let payload;

  globalThis.window = {
    localStorage: {
      getItem: (key) => localStorage.get(key) ?? null,
      setItem: (key, value) => localStorage.set(key, value),
      removeItem: (key) => localStorage.delete(key),
    },
    sessionStorage: {
      getItem: (key) => sessionStorage.get(key) ?? null,
      setItem: (key, value) => sessionStorage.set(key, value),
      removeItem: (key) => sessionStorage.delete(key),
    },
    location: { href: "https://sx360.example/?utm_source=organic" },
    dispatchEvent() {},
  };
  globalThis.document = { referrer: "" };
  globalThis.fetch = async (_url, init) => {
    payload = JSON.parse(init.body);
    return new Response(null, { status: 202 });
  };

  try {
    assert.equal(await trackFunnelEvent(touchpoint), "accepted");
    assert.equal(payload.attribution.utm_source, "organic");
    assert.equal("email" in payload.attribution, false);
    assert.doesNotMatch(
      sessionStorage.get(ATTRIBUTION_SESSION_KEY),
      /private|email/i,
    );
  } finally {
    globalThis.window = originalWindow;
    globalThis.document = originalDocument;
    globalThis.fetch = originalFetch;
  }
});
