import asset from "@sx360/release-assets/lead-to-closed-won";
import compatibility from "@sx360/release-assets/compatibility";

export const leadToClosedWonAsset = asset;
export const leadToClosedWonCompatibility = compatibility;

const compatibilityResult =
  compatibility.assets["lead-to-closed-won@0.1.0"];

export const leadToClosedWonFacts = {
  id: asset.id,
  version: asset.version,
  status: asset.certification.tier,
  releaseDeclaration: asset.salesforce.releases.join(", "),
  clouds: asset.salesforce.clouds,
  editions: asset.salesforce.editions,
  objects: asset.salesforce.objects,
  permissions: asset.salesforce.requiredPermissions,
  bindingCount: Object.keys(asset.bindings).length,
  setupRequestCount: asset.stages.setup.requests.length,
  browserStepCount: asset.stages.browser.steps.length,
  assertionCount: asset.stages.assertions.length,
  cleanupRequestCount: asset.stages.cleanup.requests.length,
  verifiedAt: compatibility.updatedAt,
  configurationCompatibility: "Not independently verified",
  executionStatus:
    compatibilityResult.executionStatus === "not-run"
      ? "Not run"
      : compatibilityResult.executionStatus,
} as const;
