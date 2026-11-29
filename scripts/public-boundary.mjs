import { readFile, lstat } from "node:fs/promises";
import { basename, extname, isAbsolute, normalize, sep } from "node:path";

export const MAX_PUBLIC_FILE_BYTES = 8 * 1024 * 1024;

const ROOT_FILES = new Set([
  ".gitignore",
  "CHANGELOG.md",
  "CODE_OF_CONDUCT.md",
  "CONTRIBUTING.md",
  "GOVERNANCE.md",
  "GTM_PLAYBOOK.md",
  "LAUNCH_CHECKLIST.md",
  "LICENSE",
  "NOTICE",
  "PUBLIC_EXPORT_MANIFEST.json",
  "README.md",
  "ROADMAP.md",
  "SECURITY.md",
  "TRADEMARKS.md",
  "package-lock.json",
  "package.json",
]);

// Individually reviewed public guides; do not open the whole docs tree.
const PUBLIC_GUIDES = new Set(["docs/EVIDENCE-HANDOFF.md"]);

const PUBLIC_PREFIXES = [
  ".github/",
  "apps/sx360-public/",
  "packages/release-assets/",
  "packages/release-control/",
  "scripts/",
];

const DENIED_SEGMENTS = new Set([
  ".git",
  ".next",
  ".sx360",
  ".vinext",
  ".wrangler",
  "coverage",
  "dist",
  "node_modules",
]);

const DENIED_PUBLIC_PATHS = new Set([
  "apps/sx360-public/public/salesforce-release-lab-og.jpg",
  "apps/sx360-public/public/sx360-release-evidence-og.png",
]);

const CANONICAL_BINARY_PATHS = new Set([
  "apps/sx360-public/public/sx360-release-evidence-og.jpg",
]);

const TEXT_EXTENSIONS = new Set([
  ".css",
  ".html",
  ".js",
  ".json",
  ".jsx",
  ".md",
  ".mjs",
  ".sql",
  ".svg",
  ".ts",
  ".tsx",
  ".txt",
  ".yaml",
  ".yml",
]);

const EXTENSIONLESS_TEXT = new Set([".env.example", ".gitignore", "LICENSE", "NOTICE"]);

const SECRET_PATTERNS = [
  ["private key", /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/],
  ["OpenAI-style token", /\bsk-[A-Za-z0-9_-]{20,}\b/],
  ["GitHub token", /\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})\b/],
  ["AWS access key", /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/],
  ["JWT", /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/],
  ["Salesforce session token", /\b00D[A-Za-z0-9]{9,18}![A-Za-z0-9._-]{20,}\b/],
  ["signed URL", /(?:(?:X-Amz-Signature|X-Goog-Signature)=|[?&]Signature=)[A-Za-z0-9%_-]{12,}/i],
];

const SECRET_ASSIGNMENT =
  /(?:api[_-]?key|client[_-]?secret|access[_-]?token|refresh[_-]?token|authorization)["']?\s*[:=]\s*["']([^"'\r\n]{8,})["']/gi;

const DEPLOYMENT_ASSIGNMENT =
  /(?:project|deployment|site|database|account)[_-]?id["']?\s*[:=]\s*["']([^"'\r\n]+)["']/gi;

const SAFE_PLACEHOLDER =
  /^(?:0{8}-0{4}-[04]000-[08]000-0{12}|local-placeholder|example|placeholder|your[-_])/i;

export function toPosixRelative(value) {
  return value.split(sep).join("/");
}

export function assertPortableRelativePath(relativePath) {
  if (!relativePath || isAbsolute(relativePath)) {
    throw new Error(`Public path must be non-empty and relative: ${relativePath}`);
  }
  const posix = toPosixRelative(normalize(relativePath));
  if (posix === "." || posix.startsWith("../") || posix.includes("/../")) {
    throw new Error(`Public path escapes its root: ${relativePath}`);
  }
  if (posix.includes("\\") || posix.includes("\0")) {
    throw new Error(`Public path contains unsafe characters: ${relativePath}`);
  }
  return posix;
}

export function assertSafePublicPath(relativePath) {
  const posix = assertPortableRelativePath(relativePath);
  const parts = posix.split("/");
  for (const part of parts) {
    if (DENIED_SEGMENTS.has(part)) {
      throw new Error(`Denied public path segment '${part}' in ${posix}`);
    }
    if (part === ".env" || (part.startsWith(".env.") && part !== ".env.example")) {
      throw new Error(`Environment file is not public: ${posix}`);
    }
  }
  if (parts.includes(".openai") && posix !== "apps/sx360-public/.openai/hosting.example.json") {
    throw new Error(`Only the placeholder hosting example may be public: ${posix}`);
  }
  if (DENIED_PUBLIC_PATHS.has(posix)) {
    throw new Error(`Undocumented or intermediate asset is not public: ${posix}`);
  }
  if (!ROOT_FILES.has(posix) && !PUBLIC_GUIDES.has(posix) && !PUBLIC_PREFIXES.some((prefix) => posix.startsWith(prefix))) {
    throw new Error(`Path is outside the public repository boundary: ${posix}`);
  }
  return posix;
}

export function isTextPublicPath(relativePath) {
  const name = basename(relativePath);
  return EXTENSIONLESS_TEXT.has(name) || TEXT_EXTENSIONS.has(extname(name).toLowerCase());
}

export function assertAllowedFileType(relativePath) {
  if (isTextPublicPath(relativePath)) return;
  if (CANONICAL_BINARY_PATHS.has(toPosixRelative(relativePath))) return;
  throw new Error(`Binary or unknown file type is not allowlisted: ${relativePath}`);
}

export function findSensitiveContent(text) {
  const findings = [];
  for (const [label, pattern] of SECRET_PATTERNS) {
    if (pattern.test(text)) findings.push(label);
  }

  SECRET_ASSIGNMENT.lastIndex = 0;
  for (const match of text.matchAll(SECRET_ASSIGNMENT)) {
    const value = match[1].trim();
    if (!SAFE_PLACEHOLDER.test(value) && !/^\$\{|^{{|process\.env|import\.meta\.env/i.test(value)) {
      findings.push("assigned secret value");
      break;
    }
  }

  DEPLOYMENT_ASSIGNMENT.lastIndex = 0;
  for (const match of text.matchAll(DEPLOYMENT_ASSIGNMENT)) {
    const value = match[1].trim();
    if (!SAFE_PLACEHOLDER.test(value)) {
      findings.push("deployment identifier");
      break;
    }
  }

  return [...new Set(findings)];
}

export async function inspectPublicFile(sourcePath, destinationRelative) {
  const publicPath = assertSafePublicPath(destinationRelative);
  assertAllowedFileType(publicPath);
  const stat = await lstat(sourcePath);
  if (stat.isSymbolicLink()) {
    throw new Error(`Symlinks are not exported: ${sourcePath}`);
  }
  if (!stat.isFile()) {
    throw new Error(`Expected a regular file: ${sourcePath}`);
  }
  if (stat.size > MAX_PUBLIC_FILE_BYTES) {
    throw new Error(`Public file exceeds ${MAX_PUBLIC_FILE_BYTES} bytes: ${publicPath}`);
  }
  if (isTextPublicPath(publicPath)) {
    const contents = await readFile(sourcePath, "utf8");
    const findings = findSensitiveContent(contents);
    if (findings.length) {
      throw new Error(`Sensitive content in ${publicPath}: ${findings.join(", ")}`);
    }
  }
  return { bytes: stat.size, publicPath, sourcePath };
}
