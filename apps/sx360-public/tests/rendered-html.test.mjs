import assert from "node:assert/strict";
import { access, readFile, readdir, stat } from "node:fs/promises";
import test from "node:test";
import {
  BASELINE_EXPERIMENT,
  attributionFromUrl,
  createFunnelEvent,
} from "../lib/funnel.ts";
import { renderWorker as render } from "./helpers/render-worker.mjs";

const projectRoot = new URL("../", import.meta.url);
const repositoryRoot = new URL("../../../", import.meta.url);

test("server-renders the SX360 acquisition page and stable metadata", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);
  assert.equal(
    response.headers.get("cross-origin-opener-policy"),
    "same-origin",
  );
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  assert.equal(response.headers.get("x-frame-options"), "DENY");
  assert.equal(
    response.headers.get("referrer-policy"),
    "strict-origin-when-cross-origin",
  );
  assert.match(
    response.headers.get("content-security-policy") ?? "",
    /frame-src https:\/\/www\.youtube-nocookie\.com/,
  );
  assert.match(
    response.headers.get("permissions-policy") ?? "",
    /camera=\(\)/,
  );

  const html = await response.text();
  assert.match(
    html,
    /<title>Open-source Salesforce Release Readiness · SX360<\/title>/i,
  );
  assert.match(html, /Know what changed\. Prove what was tested/);
  assert.match(html, /Open the free evidence register/);
  assert.match(html, /How release-ready is your Salesforce test suite/);
  assert.match(html, /nOWSBN_i_jU/);
  assert.match(html, /utm_campaign=salesforce_release_readiness/);
  assert.match(html, /utm_term=salesforce_testing/);
  assert.match(html, /sx360_intent=salesforce_testing/);
  assert.match(html, /https:\/\/contextqa\.com\/solutions\/salesforce-testing\//);
  assert.match(html, /https:\/\/contextqa\.com\/book-a-demo\//);
  assert.match(html, /sx360-release-evidence-og\.jpg/);
  assert.match(html, /application\/ld\+json/);
  assert.match(html, /"@type":"WebSite"/);
  assert.match(html, /"@type":"WebPage"/);
  assert.match(html, /"@type":"VideoObject"/);
  assert.match(html, /FAQPage/);
  assert.match(
    html,
    /rel="canonical" href="https:\/\/sx360-open-source\.deep-inbound\.chatgpt\.site\/?"/i,
  );
  assert.doesNotMatch(html, /codex-preview/);
  assert.doesNotMatch(html, /Your site is taking shape/);
  assert.doesNotMatch(html, /react-loading-skeleton/);
  assert.doesNotMatch(html, /fonts\.googleapis\.com|fonts\.gstatic\.com/);
});

test("server-renders incoming campaign attribution before client hydration", async () => {
  const redirect = await render(
    "/?utm_source=linkedin&utm_medium=organic&utm_campaign=winter27&" +
      "utm_content=launch_post&utm_term=release_testing&" +
      "email=private%40example.com&token=do-not-serialize",
  );
  assert.equal(redirect.status, 307);
  assert.equal(redirect.headers.get("cache-control"), "no-store");
  const location = new URL(redirect.headers.get("location"));
  assert.equal(location.searchParams.get("utm_source"), "linkedin");
  assert.equal(location.searchParams.get("email"), null);
  assert.equal(location.searchParams.get("token"), null);

  const response = await render(`${location.pathname}${location.search}`);
  assert.equal(response.status, 200);
  const html = await response.text();

  assert.match(
    html,
    /https:\/\/contextqa\.com\/book-a-demo\/\?[^"]*utm_source=linkedin/,
  );
  assert.match(html, /utm_medium=organic/);
  assert.match(html, /utm_campaign=winter27/);
  assert.match(html, /utm_content=launch_post/);
  assert.match(html, /utm_term=release_testing/);
  assert.match(html, /sx360_placement=home\.commercial\.primary/);
  assert.match(html, /sx360_asset_version=0\.1\.0/);
  assert.match(html, /sx360_experiment_id=salesforce-readiness-baseline/);
  assert.match(html, /sx360_experiment_variant=control/);
  assert.doesNotMatch(
    html,
    /private(?:%40|@)example\.com|do-not-serialize/,
  );

  assert.match(
    html,
    /href="\/assets\/lead-to-closed-won\?[^"]*utm_source=linkedin/,
  );
  assert.match(
    html,
    /href="\/releases\/winter-27-testing-checklist\?[^"]*utm_source=linkedin/,
  );
});

test("sanitizes document queries for wildcard and RSC navigation requests", async () => {
  const cases = [
    {
      name: "wildcard document",
      headers: { accept: "*/*" },
      expectedRsc: null,
    },
    {
      name: "RSC navigation",
      headers: { accept: "text/x-component", rsc: "1" },
      expectedRsc: "AbCd_123",
      suffix: "&_rsc=AbCd_123",
    },
  ];

  for (const testCase of cases) {
    const response = await render(
      `/?utm_source=chatgpt&email=private%40example.com&token=do-not-serialize${testCase.suffix ?? ""}`,
      "localhost",
      { headers: testCase.headers },
    );
    assert.equal(response.status, 307, testCase.name);
    assert.equal(response.headers.get("cache-control"), "no-store");
    const location = new URL(response.headers.get("location"));
    assert.equal(location.searchParams.get("utm_source"), "chatgpt");
    assert.equal(location.searchParams.get("_rsc"), testCase.expectedRsc);
    assert.equal(location.searchParams.get("email"), null);
    assert.equal(location.searchParams.get("token"), null);

    let sanitized = await render(
      `${location.pathname}${location.search}`,
      "localhost",
      { headers: testCase.headers },
    );
    // The updated RSC runtime can canonicalize an arbitrary client cache key.
    // Follow only a same-origin redirect and verify it keeps private input out.
    for (let hop = 0; hop < 2 && sanitized.status === 307 && testCase.expectedRsc; hop += 1) {
      const redirected = new URL(sanitized.headers.get("location"), location);
      assert.equal(redirected.origin, location.origin);
      assert.equal(redirected.searchParams.get("email"), null);
      assert.equal(redirected.searchParams.get("token"), null);
      sanitized = await render(`${redirected.pathname}${redirected.search}`, "localhost", { headers: testCase.headers });
    }
    assert.equal(sanitized.status, 200, testCase.name);
    const body = await sanitized.text();
    assert.doesNotMatch(
      body,
      /private(?:%40|@)example\.com|do-not-serialize/,
      testCase.name,
    );
  }
});

test("explains the separated local product at /demo and marks it noindex", async () => {
  const response = await render("/demo");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /The functional product now runs separately/);
  assert.match(html, /npm run dev:app/);
  assert.match(html, /Salesforce credentials, AI keys/);
  assert.match(html, /name="robots" content="noindex, nofollow, nocache"/i);
});

test("renders asset evidence and a current release-readiness route", async () => {
  const [assetResponse, releaseResponse] = await Promise.all([
    render("/assets/lead-to-closed-won"),
    render("/releases/winter-27-testing-checklist"),
  ]);
  assert.equal(assetResponse.status, 200);
  assert.equal(releaseResponse.status, 200);

  const assetHtml = await assetResponse.text();
  assert.match(
    assetHtml,
    /rel="canonical" href="https:\/\/sx360-open-source\.deep-inbound\.chatgpt\.site\/assets\/lead-to-closed-won"/i,
  );
  assert.match(assetHtml, /Candidate—not certified/);
  assert.match(assetHtml, /Sandbox-only safety boundary/);
  assert.match(assetHtml, /Read-only config check/);
  assert.match(assetHtml, /Not independently verified/);
  assert.match(assetHtml, /Not run/);
  assert.match(assetHtml, /\/downloads\/lead-to-closed-won/);
  assert.match(assetHtml, /SoftwareSourceCode/);

  const releaseHtml = await releaseResponse.text();
  assert.match(
    releaseHtml,
    /rel="canonical" href="https:\/\/sx360-open-source\.deep-inbound\.chatgpt\.site\/releases\/winter-27-testing-checklist"/i,
  );
  assert.match(releaseHtml, /Winter ’27 Salesforce testing checklist/);
  assert.match(releaseHtml, /Aug 27, 2026/);
  assert.match(releaseHtml, /Preview reveals change/);
  assert.match(releaseHtml, /not Winter ’27 certification/);
});

test("server-renders the local-only evidence register with an explainable decision contract", async () => {
  const response = await render("/tools/release-readiness");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(
    html,
    /rel="canonical" href="https:\/\/sx360-open-source\.deep-inbound\.chatgpt\.site\/tools\/release-readiness"/i,
  );
  assert.match(html, /Make the release decision defensible/);
  assert.match(html, /Your register stays in this browser/);
  assert.match(html, /Load realistic sample/);
  assert.match(html, /Current change and evidence register/);
  assert.match(html, /Download buyer report/);
  assert.match(html, /Saved release versions/);
  assert.match(html, /A proof register, not a testing claim/);
  assert.match(html, /"@type":"SoftwareApplication"/);
  assert.doesNotMatch(html, /Salesforce access token|OpenAI API key/i);
});

test("serves robots, sitemap, and a versioned canonical asset download", async () => {
  const [robotsResponse, sitemapResponse, downloadResponse] = await Promise.all([
    render("/robots.txt"),
    render("/sitemap.xml"),
    render("/downloads/lead-to-closed-won"),
  ]);

  assert.equal(robotsResponse.status, 200);
  const robots = await robotsResponse.text();
  assert.match(robots, /User-Agent: OAI-SearchBot/i);
  assert.match(robots, /Disallow: \/api\//i);
  assert.match(robots, /Sitemap: https:\/\/sx360-open-source\.deep-inbound\.chatgpt\.site\/sitemap\.xml/i);

  assert.equal(sitemapResponse.status, 200);
  const sitemap = await sitemapResponse.text();
  assert.match(sitemap, /\/tools\/release-readiness/);
  assert.match(sitemap, /\/assets\/lead-to-closed-won/);
  assert.match(sitemap, /\/releases\/winter-27-testing-checklist/);
  assert.doesNotMatch(sitemap, /\/demo/);

  assert.equal(downloadResponse.status, 200);
  assert.match(
    downloadResponse.headers.get("content-disposition") ?? "",
    /sx360-lead-to-closed-won-v0\.1\.0\.json/,
  );
  assert.match(
    downloadResponse.headers.get("x-robots-tag") ?? "",
    /noindex/,
  );
  const downloaded = await downloadResponse.json();
  const canonical = JSON.parse(
    await readFile(
      new URL(
        "packages/release-assets/assets/sales-cloud/lead-to-closed-won/asset.json",
        repositoryRoot,
      ),
      "utf8",
    ),
  );
  assert.deepEqual(downloaded, canonical);
});

test("canonical metadata ignores a forwarded-host injection", async () => {
  const response = await render("/", "attacker.example");
  const html = await response.text();
  assert.match(
    html,
    /https:\/\/sx360-open-source\.deep-inbound\.chatgpt\.site\//,
  );
  assert.doesNotMatch(html, /attacker\.example/);
});

test("accepts only validated, consented, same-origin first-party funnel events", async () => {
  const statements = [];
  const storedEventIds = new Set();
  const fakeDb = {
    prepare(sql) {
      return {
        sql,
        values: [],
        bind(...values) {
          this.values = values;
          return this;
        },
      };
    },
    async batch(prepared) {
      for (const statement of prepared) {
        statements.push({ sql: statement.sql, values: statement.values });
      }
      return prepared.map((statement) => {
        if (!/INSERT OR IGNORE INTO funnel_events/.test(statement.sql)) {
          return { success: true, meta: { changes: 0 } };
        }
        const eventId = statement.values[0];
        const inserted = !storedEventIds.has(eventId);
        storedEventIds.add(eventId);
        return {
          success: true,
          meta: { changes: inserted ? 1 : 0 },
        };
      });
    },
  };

  const event = createFunnelEvent(
    {
      eventName: "demo_click",
      placement: "test.api",
      assetId: "winter-27-testing-checklist",
      assetVersion: "2026-07-26",
      ...BASELINE_EXPERIMENT,
      destination: "contextqa_demo",
    },
    attributionFromUrl(
      "http://localhost/?utm_source=chatgpt&utm_campaign=winter27",
      "https://chatgpt.com/c/private",
    ),
  );

  const accepted = await render(
    "/api/events",
    "localhost",
    {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/json",
        origin: "http://localhost",
      },
      body: JSON.stringify(event),
    },
    { DB: fakeDb },
  );
  assert.equal(accepted.status, 202);
  assert.equal(accepted.headers.get("cache-control"), "no-store");
  assert.equal(statements.length, 2);
  const insert = statements.find((statement) =>
    /INSERT OR IGNORE INTO funnel_events/.test(statement.sql),
  );
  assert.ok(insert);
  assert.equal(insert.values.includes("private@example.com"), false);
  assert.ok(
    statements.some((statement) =>
      /DELETE FROM funnel_events WHERE received_at/.test(statement.sql),
    ),
  );

  const crossOrigin = await render(
    "/api/events",
    "localhost",
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "https://attacker.example",
      },
      body: JSON.stringify(event),
    },
    { DB: fakeDb },
  );
  assert.equal(crossOrigin.status, 403);

  const withPii = await render(
    "/api/events",
    "localhost",
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost",
      },
      body: JSON.stringify({ ...event, email: "private@example.com" }),
    },
    { DB: fakeDb },
  );
  assert.equal(withPii.status, 422);

  const wrongContentType = await render(
    "/api/events",
    "localhost",
    { method: "POST", body: JSON.stringify(event) },
    { DB: fakeDb },
  );
  assert.equal(wrongContentType.status, 415);

  const readAttempt = await render(
    "/api/events",
    "localhost",
    { headers: { accept: "application/json" } },
    { DB: fakeDb },
  );
  assert.equal(readAttempt.status, 405);
  assert.equal(readAttempt.headers.get("allow"), "POST");
  assert.match(
    readAttempt.headers.get("content-security-policy") ?? "",
    /default-src 'none'/,
  );

  const lifecycleEvent = createFunnelEvent(
    {
      eventName: "qualified_inquiry",
      placement: "crm.salesforce_campaign",
      assetId: "winter-27-testing-checklist",
      assetVersion: "2026-07-26",
      ...BASELINE_EXPERIMENT,
      destination: "crm",
    },
    attributionFromUrl(
      "http://localhost/?utm_source=linkedin&utm_campaign=winter27",
    ),
  );
  const ingestToken = "test-only-lifecycle-token-at-least-32";

  const unauthenticatedLifecycle = await render(
    "/api/events",
    "localhost",
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(lifecycleEvent),
    },
    { DB: fakeDb, SX360_FUNNEL_INGEST_TOKEN: ingestToken },
  );
  assert.equal(unauthenticatedLifecycle.status, 401);

  const authenticatedLifecycle = await render(
    "/api/events",
    "localhost",
    {
      method: "POST",
      headers: {
        authorization: `Bearer ${ingestToken}`,
        "content-type": "application/json",
      },
      body: JSON.stringify(lifecycleEvent),
    },
    { DB: fakeDb, SX360_FUNNEL_INGEST_TOKEN: ingestToken },
  );
  assert.equal(authenticatedLifecycle.status, 202);
  assert.deepEqual(await authenticatedLifecycle.json(), {
    accepted: true,
    event_id: lifecycleEvent.event_id,
    inserted: true,
  });

  const duplicateLifecycle = await render(
    "/api/events",
    "localhost",
    {
      method: "POST",
      headers: {
        authorization: `Bearer ${ingestToken}`,
        "content-type": "application/json",
      },
      body: JSON.stringify(lifecycleEvent),
    },
    { DB: fakeDb, SX360_FUNNEL_INGEST_TOKEN: ingestToken },
  );
  assert.equal(duplicateLifecycle.status, 202);
  assert.deepEqual(await duplicateLifecycle.json(), {
    accepted: true,
    event_id: lifecycleEvent.event_id,
    inserted: false,
  });

  const missingBrowserOrigin = await render(
    "/api/events",
    "localhost",
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(event),
    },
    { DB: fakeDb },
  );
  assert.equal(missingBrowserOrigin.status, 403);
});

test("keeps the public workspace acquisition-only and self-contained", async () => {
  const [page, layout, site, css, campaignCss, packageJson, viteConfig, readme, worker, trackedLink, funnelClient] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/layout.tsx", import.meta.url), "utf8"),
    readFile(new URL("../lib/site.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
    readFile(new URL("../app/campaign.module.css", import.meta.url), "utf8"),
    readFile(new URL("../package.json", import.meta.url), "utf8"),
    readFile(new URL("../vite.config.ts", import.meta.url), "utf8"),
    readFile(new URL("README.md", repositoryRoot), "utf8"),
    readFile(new URL("../worker/index.ts", import.meta.url), "utf8"),
    readFile(
      new URL("../app/_components/TrackedLink.tsx", import.meta.url),
      "utf8",
    ),
    readFile(new URL("../lib/funnel-client.ts", import.meta.url), "utf8"),
  ]);

  assert.match(page, /<MarketingHeader initialLocation=/);
  assert.match(page, /<ReadinessCheck initialLocation=/);
  assert.match(layout, /metadataBase/);
  assert.match(site, /sx360-release-evidence-og\.jpg/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(campaignCss, /@media \(max-width:/);
  assert.match(packageJson, /"name": "@sx360\/public"/);
  assert.match(packageJson, /acquisition site/);
  assert.doesNotMatch(packageJson, /react-loading-skeleton/);
  assert.doesNotMatch(viteConfig, /\benvDir\s*:/);
  assert.match(readme, /# SX360/);
  assert.match(readme, /Release Evidence Register/);

  await assert.rejects(
    access(new URL("app/_sites-preview", projectRoot)),
  );
  assert.match(worker, /handleFunnelEventRequest\(/);
  assert.match(worker, /env\.SX360_FUNNEL_INGEST_TOKEN/);
  assert.doesNotMatch(trackedLink, /dataLayer|sx360:conversion/);
  assert.match(funnelClient, /fetch\("\/api\/events"/);
  await assert.rejects(access(new URL("app/api", projectRoot)));
  await assert.rejects(access(new URL("lib/server", projectRoot)));
  await assert.rejects(access(new URL("public/og.png", projectRoot)));
  const socialImage = new URL(
    "public/sx360-release-evidence-og.jpg",
    projectRoot,
  );
  await access(socialImage);
  assert.ok(
    (await stat(socialImage)).size <= 256_000,
    "The canonical social image must remain at or below 256 KB.",
  );

  const builtAssets = await readdir(
    new URL("../dist/client", import.meta.url),
    { recursive: true },
  );
  assert.ok(
    builtAssets.some((file) => file.endsWith(".js.br")),
    "The local production server requires precompressed JavaScript assets.",
  );
  assert.ok(
    builtAssets.some((file) => file.endsWith(".css.br")),
    "The local production server requires precompressed stylesheet assets.",
  );
});

test("keeps browser interactions keyboard-operable, restartable, and privacy explicit", async () => {
  const [readiness, video, trackedLink, attributionLink, choices, css] =
    await Promise.all([
    readFile(
      new URL("../app/_components/ReadinessCheck.tsx", import.meta.url),
      "utf8",
    ),
    readFile(
      new URL("../app/_components/PrivacyVideo.tsx", import.meta.url),
      "utf8",
    ),
    readFile(
      new URL("../app/_components/TrackedLink.tsx", import.meta.url),
      "utf8",
    ),
    readFile(
      new URL("../app/_components/AttributionLink.tsx", import.meta.url),
      "utf8",
    ),
    readFile(
      new URL("../app/_components/AnalyticsChoices.tsx", import.meta.url),
      "utf8",
    ),
    readFile(new URL("../app/campaign.module.css", import.meta.url), "utf8"),
  ]);

  assert.match(readiness, /role="group"/);
  assert.match(readiness, /aria-pressed=/);
  assert.match(readiness, /aria-live="polite"/);
  assert.match(readiness, /Restart the self-check/);
  assert.match(readiness, /firstAnswer\.current\?\.focus\(\)/);
  assert.match(readiness, /Your answers stay in\s+this browser/);
  assert.doesNotMatch(readiness, /No data leaves this\s+browser/);
  assert.match(video, /if \(started\)[\s\S]*<iframe/);
  assert.match(video, /YouTube loads only after you choose play/i);
  assert.match(trackedLink, /<a \{\.\.\.props\} href=\{resolvedHref\}/);
  assert.doesNotMatch(trackedLink, /preventDefault/);
  assert.match(
    attributionLink,
    /useAttributedHref\(href, initialLocation\)/,
  );
  assert.match(choices, /resetAnalyticsConsent/);
  assert.match(css, /@media \(max-width: 620px\)/);
  assert.match(css, /\.marketingShell,\s*\.header,\s*\.footer\s*\{/);
  assert.match(css, /\.header a,\s*\.footer a\s*\{/);
  assert.match(css, /\.consentActions\s*\{[\s\S]*flex-direction: column/);
  assert.match(css, /\.readinessRestart/);
});

test("packages the additive, repeat-safe funnel retention migration for Sites", async () => {
  const source = await readFile(
    new URL("../dist/.openai/drizzle/0001_whole_scarecrow.sql", import.meta.url),
    "utf8",
  );
  assert.match(
    source,
    /CREATE INDEX IF NOT EXISTS `funnel_events_received_time_idx` ON `funnel_events` \(`received_at`\)/,
  );
});
