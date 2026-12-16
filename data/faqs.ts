/**
 * Questions and answers, edited in the admin panel. `scripts/pull-content.ts` copies the shown ones into
 * data/generated/extras.json before every build. Don't edit them here or in the JSON.
 * The answers about timings, fee and address are built from the profile, so they always match the rest of the site.
 * Also the source of the FAQPage JSON-LD.
 */

import type { AutoFaq, ContentExtras } from "@/lib/content-schema";
import { allTimings, chamber, closedDays, fullAddress, site } from "./site";
import snapshot from "./generated/extras.json";

// checked by scripts/pull-content.ts; "unknown" because the JSON's inferred type changes with its content
const { faqs: stored } = snapshot as unknown as ContentExtras;

const answers: Record<AutoFaq, string> = {
  timings: `${site.name} sees patients ${allTimings || `${site.days}, ${site.hours}`}, at ${site.address.hospital}, ${site.address.area}, ${site.address.locality}.${
    closedDays.length ? ` The chamber is closed on ${closedDays.join(" and ")}s.` : ""
  }`,
  fee: chamber.feeNote
    ? `The consultation fee is ${site.fee}, ${chamber.feeNote.charAt(0).toLowerCase()}${chamber.feeNote.slice(1)}.`
    : `The consultation fee is ${site.fee}.`,
  location: `At ${fullAddress}. Use the map above for directions.`,
};

export type FaqItem = { id: string; q: string; a: string };

/** In website order */
export const faqs: FaqItem[] = stored.map((f) => ({ id: f.id, q: f.question, a: f.answer ?? answers[f.id as AutoFaq] }));
