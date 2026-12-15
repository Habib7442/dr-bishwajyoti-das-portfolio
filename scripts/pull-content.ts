/**
 * Build-time content pull: fetches what the admin panel saves in Sanity, validates it and writes
 *   data/generated/settings.json  doctor profile + chamber (used by data/site.ts)
 *   data/generated/posts.json     published articles, newest first (used by data/posts.ts)
 * Both are validated before either is written, so a snapshot is never half new.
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
import { join } from "node:path";
import type { z } from "zod";
import {
  contentPostSchema,
  contentSettingsSchema,
  postDocSchema,
  settingsDocSchema,
  type ContentPost,
  type ContentSettings,
} from "../lib/content-schema";

const DIR = join(process.cwd(), "data", "generated");
const SETTINGS = join(DIR, "settings.json");
const POSTS = join(DIR, "posts.json");
const API_VERSION = "v2025-02-19";
const IMAGE_PARAMS = "?w=1200&auto=format"; // must match images.remotePatterns in next.config.ts

const onVercel = process.env.VERCEL === "1";
const projectId = process.env.SANITY_PROJECT_ID || process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || "";
const dataset = process.env.SANITY_DATASET || process.env.NEXT_PUBLIC_SANITY_DATASET || "production";
const token = process.env.SANITY_READ_TOKEN || "";

function fail(message: string): never {
  if (onVercel || !existsSync(SETTINGS) || !existsSync(POSTS)) {
    console.error(`✗ pull-content: ${message}`);
    console.error(onVercel ? "  Build stopped so the live site keeps its previous version." : "  No snapshot to fall back to.");
    process.exit(1);
  }
  console.warn(`⚠ pull-content: ${message}`);
  console.warn("  Using the committed files in data/generated/ instead.");
  process.exit(0);
}

/** "image-<hash>-1200x1500-jpg" → https://cdn.sanity.io/images/<project>/<dataset>/<hash>-1200x1500.jpg?… */
function imageUrl(ref: string) {
  const [, id, dims, ext] = ref.split("-");
  return `https://cdn.sanity.io/images/${projectId}/${dataset}/${id}-${dims}.${ext}${IMAGE_PARAMS}`;
}

/** The same image with its size, for photos inside an article */
function photo(ref: string, alt: string) {
  const [width, height] = ref.split("-")[2].split("x").map(Number);
  return { url: imageUrl(ref), alt, width, height };
}

const describe = (error: z.ZodError) => error.issues.map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`).join("; ");

function toPost(raw: unknown): ContentPost {
  const label = (raw as { title?: string } | null)?.title ?? "(untitled)";
  const doc = postDocSchema.safeParse(raw);
  if (!doc.success) fail(`the article "${label}" failed validation: ${describe(doc.error)}`);
  const { cover, body, ...rest } = doc.data;
  return contentPostSchema.parse({
    ...rest,
    cover: cover ? { url: imageUrl(cover.asset._ref), alt: cover.alt } : null,
    body: body.map((b) => (b._type === "image" ? { _type: "photo", _key: b._key, ...photo(b.asset._ref, b.alt) } : b)),
  });
}

function write(file: string, data: unknown, label: string) {
  const json = `${JSON.stringify(data, null, 2)}\n`;
  // ignore line endings: git may check the file out with CRLF on Windows
  if (existsSync(file) && readFileSync(file, "utf8").replace(/\r\n/g, "\n") === json) {
    console.log(`✓ pull-content: ${label} unchanged`);
    return;
  }
  mkdirSync(DIR, { recursive: true });
  writeFileSync(file, json);
  console.log(`✓ pull-content: ${label} updated from Sanity`);
}

async function main() {
  if (!/^[a-z0-9]+$/.test(projectId)) fail("SANITY_PROJECT_ID is missing or invalid.");
  if (!/^[a-z0-9_-]+$/.test(dataset)) fail("SANITY_DATASET is invalid.");
  if (!token) fail("SANITY_READ_TOKEN is not set.");

  const query = encodeURIComponent(`{
    "settings": *[_id == "settings"][0],
    "posts": *[_type == "post" && status == "published" && reviewedByDoctor == true] | order(publishedAt desc, _id asc)
  }`);
  const url = `https://${projectId}.api.sanity.io/${API_VERSION}/data/query/${dataset}?query=${query}&perspective=published`;

  let body: { result?: { settings?: unknown; posts?: unknown[] } };
  try {
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(20_000) });
    if (!res.ok) fail(`Sanity answered ${res.status} ${res.statusText}${res.status === 401 ? " (check SANITY_READ_TOKEN)" : ""}.`);
    body = await res.json();
  } catch (err) {
    fail(`could not reach Sanity (${err instanceof Error ? err.message : String(err)}).`);
  }

  if (!body.result?.settings) fail('the "settings" document was not found. Save "My Profile & Chamber" in the admin first.');

  const doc = settingsDocSchema.safeParse(body.result.settings);
  if (!doc.success) fail(`the settings document failed validation: ${describe(doc.error)}`);

  const { portrait, ...rest } = doc.data;
  const snapshot: ContentSettings = contentSettingsSchema.parse({
    ...rest,
    portrait: portrait ? { url: imageUrl(portrait.asset._ref), alt: portrait.alt } : null,
  });

  const posts = (body.result.posts ?? []).map(toPost);
  const repeated = posts.find((p, i) => posts.findIndex((x) => x.slug === p.slug) !== i);
  if (repeated) fail(`two published articles use the web address "${repeated.slug}"`);

  write(SETTINGS, snapshot, "settings");
  write(POSTS, posts, `articles (${posts.length} published)`);
}

main();
