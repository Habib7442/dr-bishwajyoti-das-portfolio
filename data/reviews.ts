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
 * Reviews are off. The NMC's "Guidelines on Ethical Advertising and Public Communication" (public notice of
 * 6 October 2026) say a doctor shall not request or share patient testimonials or reviews for promotion
 * (Explanation V, clause 8.1(ii)). The site owner took them off on 19 December 2026 to be safe: no review cards,
 * no "Write a review", no rating, no /reviews page. The neutral Google profile link in the footer stays.
 * Set to true only if the doctor decides otherwise.
 */
export const SHOW_REVIEWS = false;

/**
 * Which version of the Reviews band to show (always "hidden" while SHOW_REVIEWS is false):
 * - "full": 2+ real reviews → carousel
 * - "fallback": fewer than 2, but a review/listing URL exists → "Your feedback matters"
 * - "hidden": fewer than 2 and no URLs → no section, and no "Reviews" nav link
 */
export function reviewsState(): "full" | "fallback" | "hidden" {
  if (!SHOW_REVIEWS) return "hidden";
  if (reviews.length >= 2) return "full";
  if (reviewSummary.writeReviewUrl || reviewSummary.listingUrl) return "fallback";
  return "hidden";
}
