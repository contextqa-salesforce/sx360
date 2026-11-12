/** Cloudflare Worker entry point for the vinext-starter template. */
import { handleImageOptimization, DEFAULT_DEVICE_SIZES, DEFAULT_IMAGE_SIZES } from "vinext/server/image-optimization";
import handler from "vinext/server/app-router-entry";
import { handleFunnelEventRequest } from "@/lib/funnel-endpoint";
import {
  ATTRIBUTION_KEYS,
  attributionLocationForPage,
  type PageSearchParams,
} from "@/lib/funnel";

interface Env {
  ASSETS: Fetcher;
  DB?: D1Database;
  SX360_FUNNEL_INGEST_TOKEN?: string;
  IMAGES: {
    input(stream: ReadableStream): {
      transform(options: Record<string, unknown>): {
        output(options: { format: string; quality: number }): Promise<{ response(): Response }>;
      };
    };
  };
}

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

const PUBLIC_SECURITY_HEADERS = {
  "content-security-policy":
    "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; img-src 'self' data: https://i.ytimg.com; font-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; connect-src 'self'; frame-src https://www.youtube-nocookie.com",
  "permissions-policy":
    "camera=(), geolocation=(), microphone=(), payment=(), usb=()",
  "referrer-policy": "strict-origin-when-cross-origin",
  "cross-origin-opener-policy": "same-origin",
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
} as const;

function withPublicSecurityHeaders(
  request: Request,
  response: Response,
): Response {
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(PUBLIC_SECURITY_HEADERS)) {
    if (!headers.has(name)) headers.set(name, value);
  }
  if (
    new URL(request.url).protocol === "https:" &&
    !headers.has("strict-transport-security")
  ) {
    headers.set(
      "strict-transport-security",
      "max-age=31536000; includeSubDomains",
    );
  }
  return new Response(response.body, {
    headers,
    status: response.status,
    statusText: response.statusText,
  });
}

const PUBLIC_DOCUMENT_PATHS = new Set([
  "/",
  "/assets/lead-to-closed-won",
  "/demo",
  "/releases/winter-27-testing-checklist",
]);

function sanitizeDocumentLocation(request: Request): Response | null {
  if (
    !["GET", "HEAD"].includes(request.method)
  ) {
    return null;
  }

  const current = new URL(request.url);
  if (!PUBLIC_DOCUMENT_PATHS.has(current.pathname) || !current.search) {
    return null;
  }

  const searchParams: PageSearchParams = {};
  for (const key of ATTRIBUTION_KEYS) {
    searchParams[key] = current.searchParams.get(key) ?? undefined;
  }
  const sanitized = new URL(
    attributionLocationForPage(
      `${current.origin}${current.pathname}`,
      searchParams,
    ),
  );
  if (request.headers.get("rsc") === "1") {
    const cacheBuster = current.searchParams.get("_rsc");
    if (
      cacheBuster !== null &&
      /^[A-Za-z0-9_-]{0,64}$/.test(cacheBuster)
    ) {
      // Next owns this cache key and removes it before page searchParams.
      // Preserve it so an RSC redirect cannot invalidate client navigation.
      sanitized.searchParams.set("_rsc", cacheBuster);
    }
  }
  if (sanitized.toString() === current.toString()) return null;

  return new Response(null, {
    status: 307,
    headers: {
      "cache-control": "no-store",
      location: sanitized.toString(),
    },
  });
}

// Image security config. SVG sources with .svg extension auto-skip the
// optimization endpoint on the client side (served directly, no proxy).
// To route SVGs through the optimizer (with security headers), set
// dangerouslyAllowSVG: true in next.config.js and uncomment below:
// const imageConfig: ImageConfig = { dangerouslyAllowSVG: true };

const worker = {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const sanitizedLocation = sanitizeDocumentLocation(request);
    if (sanitizedLocation) {
      return withPublicSecurityHeaders(request, sanitizedLocation);
    }

    let response: Response;
    if (url.pathname === "/api/events") {
      response = await handleFunnelEventRequest(
        request,
        env.DB,
        env.SX360_FUNNEL_INGEST_TOKEN,
      );
    } else if (url.pathname === "/_vinext/image") {
      const allowedWidths = [...DEFAULT_DEVICE_SIZES, ...DEFAULT_IMAGE_SIZES];
      response = await handleImageOptimization(request, {
        fetchAsset: (path) => env.ASSETS.fetch(new Request(new URL(path, request.url))),
        transformImage: async (body, { width, format, quality }) => {
          const result = await env.IMAGES.input(body).transform(width > 0 ? { width } : {}).output({ format, quality });
          return result.response();
        },
      }, allowedWidths);
    } else {
      response = await handler.fetch(request, env, ctx);
    }

    return withPublicSecurityHeaders(request, response);
  },
};

export default worker;
