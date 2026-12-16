/**
 * "What the doctor sees" posters (components/ScopeViewPoster.tsx) and the gallery, edited in the admin panel.
 * `scripts/pull-content.ts` copies the shown photos into data/generated/extras.json before every build. Don't edit
 * them here or in the JSON.
 * The photos are real: never filter or recolour them, and put no labels on them (client request).
 */

import type { ContentExtras } from "@/lib/content-schema";
import snapshot from "./generated/extras.json";

/** `focus`, `rotate` and `zoom` cut the circle out of the first 8 photos; see lib/content-schema.ts */
export type ScopeView = ContentExtras["gallery"][number];

// checked by scripts/pull-content.ts; "unknown" because the JSON's inferred type changes with its content
export const scopeViews = (snapshot as unknown as ContentExtras).gallery;

export const scopeViewsFor = (serviceSlug: string) => scopeViews.filter((v) => v.services.includes(serviceSlug));
