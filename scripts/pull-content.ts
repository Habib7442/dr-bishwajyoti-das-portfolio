/**
 * Build-time content pull: fetches what the admin panel saves in Sanity, validates it and writes
 *   data/generated/settings.json  doctor profile + chamber (used by data/site.ts)
 *   data/generated/posts.json     published articles, newest first (used by data/posts.ts)
 *   data/generated/catalog.json   visible services, hub pages and conditions (used by data/services.ts)
 * All are validated before any is written, so a snapshot is never half new.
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
  conditionDocSchema,
  contentCatalogSchema,
  contentPostSchema,
  contentSettingsSchema,
  HUB_KEYS,
  hubDocSchema,
  postDocSchema,
  serviceDocSchema,
  settingsDocSchema,
  type ContentCatalog,
  type ContentPost,
  type ContentSettings,
} from "../lib/content-schema";

const DIR = join(process.cwd(), "data", "generated");
const SETTINGS = join(DIR, "settings.json");
const POSTS = join(DIR, "posts.json");
const CATALOG = join(DIR, "catalog.json");
const API_VERSION = "v2025-02-19";
const IMAGE_PARAMS = "?w=1200&auto=format"; // must match images.remotePatterns in next.config.ts

const onVercel = process.env.VERCEL === "1";
const projectId = process.env.SANITY_PROJECT_ID || process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || "";
const dataset = process.env.SANITY_DATASET || process.env.NEXT_PUBLIC_SANITY_DATASET || "production";
const token = process.env.SANITY_READ_TOKEN || "";

function fail(message: string): never {
  if (onVercel || ![SETTINGS, POSTS, CATALOG].every((f) => existsSync(f))) {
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

/** Checks one Sanity document; a bad one stops the pull and is named in the message */
function parse<T extends z.ZodType>(schema: T, raw: unknown, what: string): z.output<T> {
  const doc = schema.safeParse(raw);
  if (doc.success) return doc.data;
  const { title, name } = (raw ?? {}) as { title?: string; name?: string };
  fail(`the ${what} "${title ?? name ?? "(untitled)"}" failed validation: ${describe(doc.error)}`);
}

function toPost(raw: unknown): ContentPost {
  const { cover, body, ...rest } = parse(postDocSchema, raw, "article");
  return contentPostSchema.parse({
    ...rest,
    cover: cover ? { url: imageUrl(cover.asset._ref), alt: cover.alt } : null,
    body: body.map((b) => (b._type === "image" ? { _type: "photo", _key: b._key, ...photo(b.asset._ref, b.alt) } : b)),
  });
}

type RawCatalog = { services?: unknown[]; hubs?: unknown[]; conditions?: unknown[]; hiddenSlugs?: unknown[] };

/** Document ids become slugs. Links to services that aren't shown are left out, so pages never meet a missing one. */
function toCatalog(raw: RawCatalog): ContentCatalog {
  const services = (raw.services ?? []).map((s) => parse(serviceDocSchema, s, "service"));
  const slugOf = new Map(services.map((s) => [s._id, s.slug]));
  const slugs = (ids: string[]) => ids.flatMap((id) => slugOf.get(id) ?? []);

  const repeated = services.find((s, i) => services.findIndex((x) => x.slug === s.slug) !== i);
  if (repeated) fail(`two services use the web address "${repeated.slug}"`);

  const hubs = (raw.hubs ?? []).map((h) => parse(hubDocSchema, h, "hub page"));
  const catalog = contentCatalogSchema.safeParse({
    services: services.map(({ _id, image, related, ...s }) => ({
      ...s,
      image: image ? imageUrl(image.asset._ref) : "",
      imageAlt: image?.alt ?? s.title,
      related: slugs(related).filter((r) => r !== slugOf.get(_id)),
    })),
    // always in this order, which is also the order of the buttons on /services
    hubs: HUB_KEYS.map((key) => {
      const hub = hubs.find((h) => h.slug === key) ?? fail(`the hub page "${key}" was not found`);
      const related = hub.related ? { title: hub.related.title, services: slugs(hub.related.services) } : null;
      return { ...hub, services: slugs(hub.services), related: related?.services.length ? related : null };
    }),
    conditions: (raw.conditions ?? []).flatMap((c) => {
      const { service, ...rest } = parse(conditionDocSchema, c, "condition");
      const target = slugOf.get(service);
      return target ? [{ ...rest, service: target }] : [];
    }),
    // a visible service may have taken over the address of a hidden one
    hiddenSlugs: (raw.hiddenSlugs ?? []).filter((s) => !services.some((x) => x.slug === s)),
  });
  if (!catalog.success) fail(`the services failed validation: ${describe(catalog.error)}`);
  return catalog.data;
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
    "posts": *[_type == "post" && status == "published" && reviewedByDoctor == true] | order(publishedAt desc, _id asc),
    "catalog": {
      "services": *[_type == "service" && published != false && status != "removed"] | order(order asc, _id asc){
        _id, slug, title, shortTitle, short, icon, problem, filters, kind, intro, signs, visit, image, "related": related[]._ref
      },
      "hubs": *[_type == "hub"]{
        slug, eyebrow, title, metaTitle, description, intro, covers, "services": services[]._ref,
        "related": select(defined(related) => { "title": related.title, "services": related.services[]._ref })
      },
      "conditions": *[_type == "condition" && status != "removed"] | order(order asc, name asc){ name, group, "service": service._ref },
      "hiddenSlugs": *[_type == "service" && published == false && slugLocked == true && status != "removed"] | order(slug asc).slug
    }
  }`);
  const url = `https://${projectId}.api.sanity.io/${API_VERSION}/data/query/${dataset}?query=${query}&perspective=published`;

  let body: { result?: { settings?: unknown; posts?: unknown[]; catalog?: RawCatalog } };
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

  const catalog = toCatalog(body.result.catalog ?? {});

  write(SETTINGS, snapshot, "settings");
  write(POSTS, posts, `articles (${posts.length} published)`);
  write(CATALOG, catalog, `services (${catalog.services.length} shown, ${catalog.conditions.length} conditions)`);
}

main();
