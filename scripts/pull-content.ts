/**
 * Build-time content pull: fetches the "settings" document (doctor profile + chamber) that the
 * admin panel saves in Sanity, validates it and writes data/generated/settings.json.
 * `data/site.ts` builds `site`, `about`, `chamber`, `quickFacts` and `footer.social` from that file.
 *
 * Runs automatically before `next build` (npm "prebuild"). Run it by hand with `npm run content:pull`.
 *
 * Env (server/build only, never sent to the browser):
 *   SANITY_PROJECT_ID, SANITY_DATASET  (fall back to NEXT_PUBLIC_SANITY_*)
 *   SANITY_READ_TOKEN                  the "website-read" Viewer token (the dataset is private)
 *
 * Failure rules, so the live site is never broken:
 *   - On Vercel (VERCEL=1): any problem exits 1, the build fails and the previous deployment stays live.
 *   - Locally: a problem prints a warning and keeps the committed snapshot, so dev works without keys.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { contentSettingsSchema, settingsDocSchema, type ContentSettings } from "../lib/content-schema";

const OUT = join(process.cwd(), "data", "generated", "settings.json");
const API_VERSION = "v2025-02-19";
const PORTRAIT_PARAMS = "?w=1200&auto=format"; // must match images.remotePatterns in next.config.ts

const onVercel = process.env.VERCEL === "1";
const projectId = process.env.SANITY_PROJECT_ID || process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || "";
const dataset = process.env.SANITY_DATASET || process.env.NEXT_PUBLIC_SANITY_DATASET || "production";
const token = process.env.SANITY_READ_TOKEN || "";

function fail(message: string): never {
  if (onVercel || !existsSync(OUT)) {
    console.error(`✗ pull-content: ${message}`);
    console.error(onVercel ? "  Build stopped so the live site keeps its previous version." : "  No snapshot to fall back to.");
    process.exit(1);
  }
  console.warn(`⚠ pull-content: ${message}`);
  console.warn("  Using the committed data/generated/settings.json instead.");
  process.exit(0);
}

/** "image-<hash>-1200x1500-jpg" → https://cdn.sanity.io/images/<project>/<dataset>/<hash>-1200x1500.jpg?… */
function imageUrl(ref: string) {
  const [, id, dims, ext] = ref.split("-");
  return `https://cdn.sanity.io/images/${projectId}/${dataset}/${id}-${dims}.${ext}${PORTRAIT_PARAMS}`;
}

async function main() {
  if (!/^[a-z0-9]+$/.test(projectId)) fail("SANITY_PROJECT_ID is missing or invalid.");
  if (!/^[a-z0-9_-]+$/.test(dataset)) fail("SANITY_DATASET is invalid.");
  if (!token) fail("SANITY_READ_TOKEN is not set.");

  const query = encodeURIComponent(`*[_id == "settings"][0]`);
  const url = `https://${projectId}.api.sanity.io/${API_VERSION}/data/query/${dataset}?query=${query}&perspective=published`;

  let body: { result?: unknown };
  try {
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(20_000) });
    if (!res.ok) fail(`Sanity answered ${res.status} ${res.statusText}${res.status === 401 ? " (check SANITY_READ_TOKEN)" : ""}.`);
    body = await res.json();
  } catch (err) {
    fail(`could not reach Sanity (${err instanceof Error ? err.message : String(err)}).`);
  }

  if (!body.result) fail('the "settings" document was not found. Save "My Profile & Chamber" in the admin first.');

  const doc = settingsDocSchema.safeParse(body.result);
  if (!doc.success) {
    const issues = doc.error.issues.map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`).join("; ");
    fail(`the settings document failed validation: ${issues}`);
  }

  const { portrait, ...rest } = doc.data;
  const snapshot: ContentSettings = contentSettingsSchema.parse({
    ...rest,
    portrait: portrait ? { url: imageUrl(portrait.asset._ref), alt: portrait.alt } : null,
  });

  const json = `${JSON.stringify(snapshot, null, 2)}\n`;
  if (existsSync(OUT) && readFileSync(OUT, "utf8") === json) {
    console.log("✓ pull-content: settings unchanged");
    return;
  }
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, json);
  console.log("✓ pull-content: data/generated/settings.json updated from Sanity");
}

main();
