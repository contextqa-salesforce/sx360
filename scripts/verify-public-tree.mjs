import { execFileSync } from "node:child_process";
import { readdir, lstat } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { inspectPublicFile, toPosixRelative } from "./public-boundary.mjs";

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const repositoryRoot = resolve(scriptDirectory, "..");

async function recursivelyList(root, current = root) {
  const files = [];
  for (const entry of await readdir(current, { withFileTypes: true })) {
    if ([".git", "node_modules", ".next", ".vinext", ".wrangler", "dist", "coverage"].includes(entry.name)) {
      continue;
    }
    const absolute = join(current, entry.name);
    const stat = await lstat(absolute);
    if (stat.isSymbolicLink()) {
      throw new Error(`Symlink found in public tree: ${absolute}`);
    }
    if (stat.isDirectory()) files.push(...(await recursivelyList(root, absolute)));
    else files.push(toPosixRelative(relative(root, absolute)));
  }
  return files;
}

function trackedFiles(root) {
  try {
    const topLevel = execFileSync("git", ["rev-parse", "--show-toplevel"], {
      cwd: root,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    }).trim();
    if (resolve(topLevel) !== resolve(root)) return null;
    const files = execFileSync("git", ["ls-files", "-z"], {
      cwd: root,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    })
      .split("\0")
      .filter(Boolean);
    return files.length ? files : null;
  } catch {
    return null;
  }
}

export async function verifyPublicTree(root = repositoryRoot) {
  const files = trackedFiles(root) ?? (await recursivelyList(root));
  const required = [
    "README.md",
    "LICENSE",
    "SECURITY.md",
    "PUBLIC_EXPORT_MANIFEST.json",
    "apps/sx360-public/public/sx360-release-evidence-og.jpg",
    "packages/release-control/package.json",
    "packages/release-assets/package.json",
  ];
  for (const item of required) {
    if (!files.includes(item)) throw new Error(`Required public file is missing: ${item}`);
  }

  let bytes = 0;
  for (const item of files) {
    const inspected = await inspectPublicFile(join(root, item), item);
    bytes += inspected.bytes;
  }
  return { bytes, files: files.length };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = await verifyPublicTree();
  console.log(`Verified ${result.files} public files (${result.bytes} bytes).`);
}
