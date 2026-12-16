/**
 * Services, hub pages and conditions, edited in the admin panel. `scripts/pull-content.ts` copies the visible ones
 * into data/generated/catalog.json before every build. Don't edit them here or in the JSON.
 *
 * Separate from data/site.ts because browser components import that file: import only *types* from here in
 * "use client" files, so the service text isn't added to their download.
 */

import type { ContentCatalog } from "@/lib/content-schema";
import snapshot from "./generated/catalog.json";

// checked by scripts/pull-content.ts; "unknown" because the JSON's inferred type changes with its content
const catalog = snapshot as unknown as ContentCatalog;

/** Order = order everywhere: the home page shows the first `servicesVisible`, the footer the first 5 */
export type Service = ContentCatalog["services"][number];
export type ServiceIcon = Service["icon"];
export type ServiceFilter = Service["filters"][number];
export const services = catalog.services;

/** Footer "Treatments" column and booking button */
export const shortName = (s: Service) => s.shortTitle || s.title;

/** /surgeries, /endoscopy, /allergy-clinic: intro + the listed service cards; optional "covers" list and second grid */
export type Hub = ContentCatalog["hubs"][number];
export type HubKey = Hub["slug"];
export const hubs = Object.fromEntries(catalog.hubs.map((h) => [h.slug, h])) as Record<HubKey, Hub>;

/** /conditions: A–Z by group, each linking to its service page */
export const conditionGroups = ["Ear", "Nose", "Throat & Neck", "Allergy"] as const satisfies Condition["group"][];
export type Condition = ContentCatalog["conditions"][number];
export const conditions = catalog.conditions;
