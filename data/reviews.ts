/**
 * REAL REVIEWS ONLY, added in the admin panel. `scripts/pull-content.ts` copies the shown ones into
 * data/generated/extras.json before every build, and stops the build when one has no link to the original or no
 * confirmation (real, copied word for word, the patient agreed). Don't edit them here or in the JSON.
 * - Never invent reviews, ratings or review counts.
 * - No Review / AggregateRating JSON-LD: Google doesn't allow self-serving review markup.
 */

import type { ContentExtras } from "@/lib/content-schema";
import { isTodo } from "@/lib/site-helpers";
import { footer } from "./site";
import snapshot from "./generated/extras.json";

// checked by scripts/pull-content.ts; "unknown" because the JSON's inferred type changes with its content
const extras = snapshot as unknown as ContentExtras;

export type Review = ContentExtras["reviews"][number];
export const reviews = extras.reviews;

export const reviewSummary = {
  ...extras.reviewSummary,
  source: "Google",
  /** the Google Business Profile link from "My Profile & Chamber" */
  listingUrl: isTodo(footer.social.google) ? "" : footer.social.google,
};

/**
 * Which version of the Reviews band to show:
 * - "full": 2+ real reviews → carousel
 * - "fallback": fewer than 2, but a review/listing URL exists → "Your feedback matters"
 * - "hidden": fewer than 2 and no URLs → no section, and no "Reviews" nav link
 */
export function reviewsState(): "full" | "fallback" | "hidden" {
  if (reviews.length >= 2) return "full";
  if (reviewSummary.writeReviewUrl || reviewSummary.listingUrl) return "fallback";
  return "hidden";
}
