import { copyFile, mkdir } from "node:fs/promises";
import { constants } from "node:fs";

// Placeholder-only local bootstrap. Never replace an existing binding file.
const directory = new URL("../apps/sx360-public/.openai/", import.meta.url);
await mkdir(directory, { recursive: true });
try {
  await copyFile(new URL("hosting.example.json", directory), new URL("hosting.json", directory), constants.COPYFILE_EXCL);
  console.log("Created local placeholder hosting.json. No cloud credentials are required.");
} catch (error) {
  if (error.code !== "EEXIST") throw error;
  console.log("Kept existing hosting.json unchanged.");
}
console.log("Next: npm run dev, then open /tools/release-readiness at the printed local URL.");
