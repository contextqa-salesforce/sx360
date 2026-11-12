import {
  FunnelStoreUnavailableError,
  saveFunnelEvent,
} from "@/db/funnel-events";
import {
  isJsonMediaType,
  LIFECYCLE_EVENT_NAMES,
  validateFunnelEvent,
} from "@/lib/funnel";
import {
  readBoundedRequestText,
  RequestBodyTooLargeError,
} from "@/lib/bounded-request";

const MAX_EVENT_BYTES = 8_192;
const NO_STORE_HEADERS = {
  "cache-control": "no-store",
  "content-security-policy": "default-src 'none'; frame-ancestors 'none'",
  "x-content-type-options": "nosniff",
} as const;
const LIFECYCLE_EVENTS = new Set<string>(LIFECYCLE_EVENT_NAMES);

function error(status: number, code: string, issues?: string[]) {
  return Response.json(
    { error: code, ...(issues ? { issues: issues.slice(0, 12) } : {}) },
    { status, headers: NO_STORE_HEADERS },
  );
}

async function tokensMatch(provided: string, expected: string) {
  if (!provided || !expected || provided.length > 512 || expected.length > 512) {
    return false;
  }
  const encoder = new TextEncoder();
  const [providedHash, expectedHash] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(provided)),
    crypto.subtle.digest("SHA-256", encoder.encode(expected)),
  ]);
  const left = new Uint8Array(providedHash);
  const right = new Uint8Array(expectedHash);
  let difference = left.length ^ right.length;
  for (let index = 0; index < left.length; index += 1) {
    difference |= left[index] ^ right[index];
  }
  return difference === 0;
}

export async function handleFunnelEventRequest(
  request: Request,
  database?: D1Database,
  lifecycleIngestToken?: string,
): Promise<Response> {
  if (request.method !== "POST") {
    const response = error(405, "method_not_allowed");
    response.headers.set("allow", "POST");
    return response;
  }

  const origin = request.headers.get("origin");
  if (origin) {
    try {
      if (new URL(origin).origin !== new URL(request.url).origin) {
        return error(403, "cross_origin_request");
      }
    } catch {
      return error(403, "cross_origin_request");
    }
  }

  if (!isJsonMediaType(request.headers.get("content-type"))) {
    return error(415, "json_required");
  }

  const declaredLength = Number(request.headers.get("content-length") || "0");
  if (declaredLength > MAX_EVENT_BYTES) {
    return error(413, "event_too_large");
  }

  let text: string;
  try {
    text = await readBoundedRequestText(request, MAX_EVENT_BYTES);
  } catch (caught) {
    if (caught instanceof RequestBodyTooLargeError) {
      return error(413, "event_too_large");
    }
    return error(400, "invalid_body");
  }

  if (!text) return error(400, "invalid_body");

  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return error(400, "invalid_json");
  }

  const validated = validateFunnelEvent(body);
  if (!validated.success) {
    return error(422, "invalid_event", validated.issues);
  }

  const lifecycleEvent = LIFECYCLE_EVENTS.has(validated.data.event_name);
  if (lifecycleEvent) {
    if (!lifecycleIngestToken || lifecycleIngestToken.length < 32) {
      return error(503, "lifecycle_ingest_unavailable");
    }
    const authorization = request.headers.get("authorization") || "";
    const provided = authorization.startsWith("Bearer ")
      ? authorization.slice("Bearer ".length)
      : "";
    if (!(await tokensMatch(provided, lifecycleIngestToken))) {
      return error(401, "lifecycle_authorization_required");
    }
  } else if (!origin) {
    return error(403, "origin_required");
  }

  try {
    const inserted = await saveFunnelEvent(validated.data, database);
    if (lifecycleEvent) {
      return Response.json(
        {
          accepted: true,
          event_id: validated.data.event_id,
          inserted,
        },
        { status: 202, headers: NO_STORE_HEADERS },
      );
    }
  } catch (caught) {
    if (caught instanceof FunnelStoreUnavailableError) {
      return error(503, "event_store_unavailable");
    }
    return error(503, "event_store_unavailable");
  }

  return new Response(null, { status: 202, headers: NO_STORE_HEADERS });
}
