const SENSITIVE_QUERY_NAME = /^(?:access[_-]?token|refresh[_-]?token|api[_-]?key|key|signature|sig|credential|authorization|auth|password|passwd|secret|client[_-]?secret|jwt|expires|x-amz-.+|x-goog-.+)$/i;
const URL_PATTERN = /https?:\/\/[^\s<>"']+/gi;
const PRIVATE_KEY = /-----BEGIN(?: [A-Z0-9]+)? PRIVATE KEY-----[\s\S]*?-----END(?: [A-Z0-9]+)? PRIVATE KEY-----/gi;
const AUTHORIZATION = /\b(Bearer|Basic)\s+[A-Za-z0-9._~+/=-]{8,}/gi;
const SECRET_ASSIGNMENT = /\b(password|passwd|secret|client[_-]?secret|api[_-]?key|access[_-]?token|refresh[_-]?token|authorization)\s*[:=]\s*(?:"[^"]*"|'[^']*'|[^\s,;]+)/gi;
const KNOWN_TOKEN = /\b(?:sk-(?:proj-)?[A-Za-z0-9_-]{12,}|gh[pousr]_[A-Za-z0-9]{12,}|xox[baprs]-[A-Za-z0-9-]{12,}|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}(?:\.[A-Za-z0-9_-]{8,})?)\b/g;

export function sanitizeEvidenceUrl(value) {
  const source = String(value ?? "").trim();
  if (!source) return "";
  if (["[REDACTED_URL]", "[REDACTED_SIGNED_URL]"].includes(source)) return source;
  let parsed;
  try {
    parsed = new URL(source);
  } catch {
    return "[REDACTED_URL]";
  }
  if (!["http:", "https:"].includes(parsed.protocol)) return "[REDACTED_URL]";
  if (parsed.username || parsed.password) return "[REDACTED_SIGNED_URL]";
  if ([...parsed.searchParams.keys()].some((key) => SENSITIVE_QUERY_NAME.test(key))) {
    return "[REDACTED_SIGNED_URL]";
  }
  parsed.hash = "";
  return parsed.toString();
}

export function sanitizeExportText(value) {
  return String(value ?? "")
    .replaceAll("\0", "")
    .replace(PRIVATE_KEY, "[REDACTED_PRIVATE_KEY]")
    .replace(AUTHORIZATION, "$1 [REDACTED]")
    .replace(SECRET_ASSIGNMENT, "$1=[REDACTED]")
    .replace(KNOWN_TOKEN, "[REDACTED_TOKEN]")
    .replace(URL_PATTERN, (candidate) => sanitizeEvidenceUrl(candidate));
}

export function spreadsheetSafeCell(value) {
  const sanitized = sanitizeExportText(value);
  const protectedValue = /^(?:[\t\r\n]|\s*[=+\-@])/.test(sanitized) ? `'${sanitized}` : sanitized;
  return `"${protectedValue.replaceAll('"', '""')}"`;
}
