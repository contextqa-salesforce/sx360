import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { renderWorker } from "./helpers/render-worker.mjs";

const SITE_URL = "https://sx360-open-source.deep-inbound.chatgpt.site";
const WEBSITE_ID = `${SITE_URL}/#website`;
const INDEXABLE_ROUTES = [
  "/",
  "/tools/release-readiness",
  "/assets/lead-to-closed-won",
  "/releases/winter-27-testing-checklist",
];
const HTML_ROUTES = [...INDEXABLE_ROUTES, "/demo"];

function tags(html, tagName) {
  return [
    ...html.matchAll(
      new RegExp(
        `<${tagName}\\b[^>]*>(?:[\\s\\S]*?<\\/${tagName}>)?`,
        "gi",
      ),
    ),
  ].map((match) => match[0]);
}

function attribute(tag, name) {
  const match = tag.match(
    new RegExp(`\\b${name}=(["'])([\\s\\S]*?)\\1`, "i"),
  );
  return match?.[2]?.replaceAll("&amp;", "&") ?? null;
}

function textContent(fragment) {
  return fragment
    .replace(/<script\b[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replaceAll("&apos;", "'")
    .replaceAll("&#x27;", "'")
    .replaceAll("&#39;", "'")
    .replaceAll("&amp;", "&")
    .replaceAll("&quot;", '"')
    .replace(/\s+/g, " ")
    .trim();
}

function metaValues(html, key, value) {
  return tags(html, "meta")
    .filter((tag) => attribute(tag, key)?.toLowerCase() === value.toLowerCase())
    .map((tag) => attribute(tag, "content"));
}

function canonicalFor(path) {
  return new URL(path, `${SITE_URL}/`).toString();
}

function structuredGraph(html) {
  const scripts = tags(html, "script").filter(
    (tag) => attribute(tag, "type") === "application/ld+json",
  );
  return scripts.flatMap((script) => {
    const body = script.replace(/^<script\b[^>]*>/i, "").replace(/<\/script>$/i, "");
    const value = JSON.parse(body);
    return value["@graph"] ?? [value];
  });
}

test("every public HTML route has a durable semantic and metadata contract", async () => {
  for (const path of HTML_ROUTES) {
    const response = await renderWorker(path);
    assert.equal(response.status, 200, path);
    assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);
    const html = await response.text();

    assert.match(html, /<html\b[^>]*\blang="en"/i, `${path} language`);
    assert.match(html, /<header\b/i, `${path} header landmark`);
    assert.match(html, /<nav\b[^>]*aria-label="Primary navigation"/i);
    assert.match(
      html,
      /<main\b(?=[^>]*\bid="main-content")(?=[^>]*\btabindex="-1")[^>]*>/i,
    );
    assert.match(html, /<footer\b/i, `${path} footer landmark`);
    assert.match(
      html,
      /<a\b[^>]*class="skip-link"[^>]*href="#main-content"[^>]*>[\s\S]*?Skip to main content/i,
    );

    const headings = [
      ...html.matchAll(/<h([1-6])\b[^>]*>[\s\S]*?<\/h\1>/gi),
    ].map((match) => ({
      level: Number(match[1]),
      text: textContent(match[0]),
    }));
    assert.equal(
      headings.filter(({ level }) => level === 1).length,
      1,
      `${path} must have one h1`,
    );
    assert.equal(headings[0]?.level, 1, `${path} must start at h1`);
    for (let index = 1; index < headings.length; index += 1) {
      assert.ok(
        headings[index].level - headings[index - 1].level <= 1,
        `${path} skips from h${headings[index - 1].level} to h${headings[index].level}`,
      );
    }
    assert.ok(headings.every(({ text }) => text.length > 0));

    for (const anchor of tags(html, "a")) {
      const name = attribute(anchor, "aria-label") || textContent(anchor);
      assert.ok(name, `${path} has an unnamed link: ${anchor.slice(0, 120)}`);
      assert.notEqual(attribute(anchor, "href"), "#", `${path} placeholder link`);
    }
    for (const button of tags(html, "button")) {
      const name = attribute(button, "aria-label") || textContent(button);
      assert.ok(name, `${path} has an unnamed button`);
    }
    for (const image of tags(html, "img")) {
      assert.notEqual(attribute(image, "alt"), null, `${path} image lacks alt`);
    }

    const canonicals = tags(html, "link")
      .filter((tag) => attribute(tag, "rel") === "canonical")
      .map((tag) => new URL(attribute(tag, "href")).href);
    assert.deepEqual(canonicals, [canonicalFor(path)]);

    const descriptions = metaValues(html, "name", "description");
    assert.equal(descriptions.length, 1);
    assert.ok(descriptions[0].length >= 50 && descriptions[0].length <= 180);

    if (INDEXABLE_ROUTES.includes(path)) {
      assert.deepEqual(metaValues(html, "name", "robots"), ["index, follow"]);
      assert.equal(metaValues(html, "property", "og:image").length, 1);
      assert.equal(metaValues(html, "property", "og:image:alt").length, 1);
      assert.equal(metaValues(html, "name", "twitter:image").length, 1);
      assert.equal(new URL(metaValues(html, "property", "og:url")[0]).href, canonicalFor(path));
    } else {
      assert.match(metaValues(html, "name", "robots")[0] ?? "", /noindex/);
    }
  }
});

test("internal links, fragments, and attributed commercial handoffs resolve", async () => {
  const pages = new Map();
  for (const path of HTML_ROUTES) {
    pages.set(path, await (await renderWorker(path)).text());
  }

  const internalTargets = new Set();
  for (const [sourcePath, html] of pages) {
    for (const anchor of tags(html, "a")) {
      const href = attribute(anchor, "href");
      if (!href) continue;
      if (href.startsWith("/") || href.startsWith("#")) {
        const resolved = new URL(href, canonicalFor(sourcePath));
        internalTargets.add(resolved.pathname);
        if (resolved.hash) {
          const targetHtml =
            pages.get(resolved.pathname) ??
            (await (await renderWorker(resolved.pathname)).text());
          assert.match(
            targetHtml,
            new RegExp(`\\bid=(["'])${resolved.hash.slice(1)}\\1`, "i"),
            `${sourcePath} has a broken fragment ${href}`,
          );
        }
      }
    }

    const contextQaLinks = tags(html, "a")
      .map((anchor) => attribute(anchor, "href"))
      .filter((href) => href?.startsWith("https://contextqa.com/"));
    for (const href of contextQaLinks) {
      const url = new URL(href);
      for (const key of [
        "utm_source",
        "utm_medium",
        "utm_campaign",
        "utm_content",
        "utm_term",
        "sx360_intent",
        "sx360_placement",
      ]) {
        assert.ok(url.searchParams.get(key), `${sourcePath} missing ${key}`);
      }
    }
  }

  for (const path of internalTargets) {
    const response = await renderWorker(path);
    assert.equal(response.status, 200, `broken internal link ${path}`);
  }
});

test("structured data is parseable, connected, deduplicated, and evidence-safe", async () => {
  const expectedTypes = new Map([
    ["/", ["FAQPage", "VideoObject", "WebPage", "WebSite"]],
    ["/tools/release-readiness", ["SoftwareApplication", "WebPage"]],
    [
      "/assets/lead-to-closed-won",
      ["BreadcrumbList", "SoftwareSourceCode", "TechArticle", "WebPage"],
    ],
    [
      "/releases/winter-27-testing-checklist",
      ["BreadcrumbList", "FAQPage", "TechArticle", "WebPage"],
    ],
  ]);

  for (const path of INDEXABLE_ROUTES) {
    const html = await (await renderWorker(path)).text();
    const graph = structuredGraph(html);
    const ids = graph.map((node) => node["@id"]);
    assert.ok(ids.every(Boolean), `${path} graph node lacks @id`);
    assert.equal(new Set(ids).size, ids.length, `${path} duplicates an @id`);
    assert.deepEqual(
      graph.map((node) => node["@type"]).sort(),
      expectedTypes.get(path),
    );

    const webPage = graph.find((node) => node["@type"] === "WebPage");
    assert.equal(webPage?.["@id"], `${canonicalFor(path)}#webpage`);
    assert.equal(webPage?.isPartOf?.["@id"], WEBSITE_ID);
    if (path !== "/tools/release-readiness") {
      assert.equal(
        graph.some((node) => node["@type"] === "SoftwareApplication"),
        false,
        "the candidate asset is source code, not an evidenced software offer",
      );
    }

    const article = graph.find((node) => node["@type"] === "TechArticle");
    if (article) {
      assert.equal(article.mainEntityOfPage?.["@id"], webPage["@id"]);
      assert.ok(article.image);
      assert.equal(article.author?.name, "SX360 contributors");
    }

    const faq = graph.find((node) => node["@type"] === "FAQPage");
    if (faq) {
      assert.equal(faq.mainEntity.length, tags(html, "details").length);
      assert.ok(
        faq.mainEntity.every(
          (entry) =>
            entry["@type"] === "Question" &&
            entry.name &&
            entry.acceptedAnswer?.["@type"] === "Answer" &&
            entry.acceptedAnswer.text,
        ),
      );
    }

    const video = graph.find((node) => node["@type"] === "VideoObject");
    if (video) {
      assert.match(video.uploadDate, /^\d{4}-\d{2}-\d{2}$/);
      assert.match(video.duration, /^PT\d+M\d+S$/);
      assert.ok(video.thumbnailUrl?.length);
      assert.equal(video.isPartOf?.["@id"], webPage["@id"]);
    }

    const breadcrumb = graph.find(
      (node) => node["@type"] === "BreadcrumbList",
    );
    if (breadcrumb) {
      const current = tags(html, "span").filter(
        (tag) => attribute(tag, "aria-current") === "page",
      );
      assert.equal(current.length, 1);
      assert.equal(
        textContent(current[0]),
        breadcrumb.itemListElement.at(-1).name,
      );
      assert.equal(
        breadcrumb.itemListElement.at(-1).item,
        canonicalFor(path),
      );
    }
  }
});

test("robots, sitemap, llms map, and mobile semantics stay consistent", async () => {
  const [robotsResponse, sitemapResponse, llmsResponse] = await Promise.all([
    renderWorker("/robots.txt"),
    renderWorker("/sitemap.xml"),
    renderWorker("/llms.txt"),
  ]);
  assert.equal(robotsResponse.status, 200);
  assert.equal(sitemapResponse.status, 200);
  assert.equal(llmsResponse.status, 200);
  assert.match(robotsResponse.headers.get("content-type") ?? "", /^text\/plain\b/i);
  assert.match(sitemapResponse.headers.get("content-type") ?? "", /xml/i);
  assert.match(llmsResponse.headers.get("content-type") ?? "", /^text\/plain\b/i);

  const robots = await robotsResponse.text();
  assert.match(robots, /User-Agent: \*/i);
  assert.match(robots, /User-Agent: OAI-SearchBot/i);
  assert.match(robots, /Disallow: \/api\//i);
  assert.match(robots, /Disallow: \/downloads\//i);
  assert.match(robots, new RegExp(`Sitemap: ${SITE_URL}/sitemap\\.xml`, "i"));

  const sitemap = await sitemapResponse.text();
  const locations = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(
    (match) => match[1],
  );
  assert.deepEqual(locations.sort(), INDEXABLE_ROUTES.map(canonicalFor).sort());
  assert.doesNotMatch(sitemap, /\/demo|\/downloads\//);

  const llms = await llmsResponse.text();
  assert.match(llms, /supplemental machine-readable map/i);
  assert.match(llms, new RegExp(`${SITE_URL}/assets/lead-to-closed-won`));
  assert.match(llms, /candidate, not certified/i);
  assert.match(llms, /Salesforce API 67\.0 by default/i);
  const machineLinks = [...llms.matchAll(/\]\((https?:\/\/[^)]+)\)/g)].map(
    (match) => new URL(match[1]),
  );
  assert.equal(machineLinks.length, 9);
  for (const url of machineLinks) {
    for (const key of [
      "utm_source",
      "utm_medium",
      "utm_campaign",
      "utm_content",
      "utm_term",
      "sx360_intent",
      "sx360_placement",
      "sx360_experiment_id",
      "sx360_experiment_variant",
    ]) {
      assert.ok(url.searchParams.get(key), `${url.origin} is missing ${key}`);
    }
    assert.equal(url.searchParams.get("utm_medium"), "answer_engine");
  }

  for (const path of INDEXABLE_ROUTES) {
    const html = await (await renderWorker(path)).text();
    const canonical = tags(html, "link").find(
      (tag) => attribute(tag, "rel") === "canonical",
    );
    assert.doesNotMatch(attribute(canonical ?? "", "href") ?? "", /[?&](?:utm_|sx360_)/);
    for (const node of structuredGraph(html)) {
      for (const value of [node["@id"], node.url]) {
        if (typeof value === "string") {
          assert.doesNotMatch(value, /[?&](?:utm_|sx360_)/);
        }
      }
    }
  }

  const releaseHtml = await (
    await renderWorker("/releases/winter-27-testing-checklist")
  ).text();
  assert.match(releaseHtml, /<table>/i);
  assert.match(releaseHtml, /<caption>Preview and non-preview sandbox roles/i);
  assert.match(releaseHtml, /<th scope="col">/i);
  assert.match(releaseHtml, /<th scope="row">/i);

  const css = await readFile(
    new URL("../app/campaign.module.css", import.meta.url),
    "utf8",
  );
  assert.doesNotMatch(
    css,
    /\.header nav > a:not\(\.navDemo\)\s*\{[^}]*display:\s*none/i,
  );
  assert.doesNotMatch(css, /\.compareTable thead\s*\{[^}]*display:\s*none/i);
  assert.doesNotMatch(
    css,
    /(?:a|button|summary):focus-visible[\s\S]{0,180}outline:[^;]*rgba/i,
  );

  const globalCss = await readFile(
    new URL("../app/globals.css", import.meta.url),
    "utf8",
  );
  assert.doesNotMatch(
    globalCss,
    /(?:a|button|input|textarea):focus-visible[\s\S]{0,180}outline:[^;]*rgba/i,
  );
});
