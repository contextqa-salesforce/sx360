import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

async function json(path) {
  return JSON.parse(await readFile(resolve(root, path), "utf8"));
}

test("publishes a synthetic candidate without customer receipts", async () => {
  const asset = await json("assets/sales-cloud/lead-to-closed-won/asset.json");
  const bindings = await json("assets/sales-cloud/lead-to-closed-won/bindings.example.json");
  const matrix = await json("certification/compatibility-matrix.json");

  assert.equal(asset.id, "lead-to-closed-won");
  assert.equal(asset.license, "Apache-2.0");
  assert.equal(asset.certification.tier, "candidate");
  assert.match(bindings.LEAD_COMPANY, /Synthetic Example/);
  assert.equal(matrix.assets["lead-to-closed-won@0.1.0"].executionStatus, "not-run");
  assert.doesNotMatch(JSON.stringify(matrix), /receipt|customer|orgId/i);
});

test("schema and candidate agree on required top-level fields", async () => {
  const asset = await json("assets/sales-cloud/lead-to-closed-won/asset.json");
  const schema = await json("schemas/asset.schema.json");
  for (const key of schema.required) assert.ok(key in asset, key);
  assert.equal(schema.properties.schemaVersion.const, asset.schemaVersion);
});
