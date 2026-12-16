import { z } from "zod";

/**
 * Shape of the "settings" document the admin panel saves in Sanity (doctor profile + chamber),
 * and of the snapshot `scripts/pull-content.ts` writes to `data/generated/settings.json`.
 * The rules match the admin's `lib/settings-schema.ts`. An empty string means "not filled in":
 * `data/site.ts` turns it into "TODO", so the existing hiding logic keeps working.
 *
 * Used only at build time by the pull script. `data/site.ts` imports the *type* only, so zod
 * never reaches the browser bundle.
 */

export const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;

/** missing / null → "", trimmed */
const text = (max: number) =>
  z
    .string()
    .nullish()
    .transform((v) => (v ?? "").trim())
    .pipe(z.string().max(max));
const required = (max: number) => text(max).pipe(z.string().min(1));
/** "" or an https:// link (blocks javascript: and http: links reaching hrefs and iframes) */
const link = text(600).pipe(z.string().refine((v) => v === "" || /^https:\/\/\S+$/.test(v), "must start with https://"));
const time = z
  .string()
  .nullish()
  .transform((v) => v || null)
  .pipe(z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).nullable());

const day = z
  .object({ day: z.enum(WEEKDAYS), open: time, close: time })
  .refine((d) => (d.open === null) === (d.close === null), "fill in both times, or neither")
  .refine((d) => d.open === null || d.close === null || d.open < d.close, "closing time must be after opening time");

const fields = {
  name: required(80),
  title: required(80),
  qualifications: text(120),
  experienceYears: text(10),
  registrationNo: text(60),
  languages: text(120),
  bio: text(1200),
  phone: text(20).pipe(z.string().refine((v) => v === "" || /^\+?[\d\s-]{10,16}$/.test(v))),
  whatsapp: text(10).pipe(z.string().refine((v) => v === "" || /^\d{10}$/.test(v))),
  whatsappMessage: text(200),
  onlineBooking: link,
  fee: required(20),
  feeNote: text(80),
  address: z.object({
    hospital: required(80),
    street: text(120),
    area: text(80),
    locality: required(80),
    region: text(80),
    postalCode: text(6).pipe(z.string().refine((v) => v === "" || /^\d{6}$/.test(v))),
  }),
  mapEmbed: link,
  mapLink: link,
  social: z.object({ facebook: link, instagram: link, youtube: link, google: link }),
};

/** Always 7 days, Monday first, whatever order Sanity returns them in */
const schedule = z
  .array(day)
  .refine((days) => WEEKDAYS.every((w) => days.filter((d) => d.day === w).length === 1), "needs each weekday exactly once")
  .transform((days) => WEEKDAYS.map((w) => days.find((d) => d.day === w)!));

/** The document as stored in Sanity */
export const settingsDocSchema = z.object({
  ...fields,
  schedule,
  portrait: z
    .object({
      asset: z.object({ _ref: z.string().regex(/^image-[a-f0-9]+-\d+x\d+-(jpg|jpeg|png|webp)$/) }),
      alt: text(160),
    })
    .nullish(),
});

/** The committed snapshot the website builds from */
export const contentSettingsSchema = z.object({
  ...fields,
  schedule,
  portrait: z.object({ url: z.string().startsWith("https://cdn.sanity.io/images/"), alt: z.string() }).nullable(),
});

export type ContentSettings = z.output<typeof contentSettingsSchema>;

/* ---------------- articles ("post" documents) ---------------- */

export const TOPICS = ["Ear", "Nose", "Throat", "Allergy", "Children"] as const;

const slug = z.string().max(80).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);
const assetRef = z.string().regex(/^image-[a-f0-9]+-\d+x\d+-(jpg|jpeg|png|webp)$/);
const isoDate = z.string().refine((v) => !Number.isNaN(Date.parse(v)), "not a date");
/** https://… or a path on this site (/services/…). Blocks javascript:, http:, //host and /\host. */
export const articleHref = z
  .string()
  .max(600)
  .regex(/^(https:\/\/[^\s/\\][^\s\\]*|\/(?![/\\])[^\s\\]*)$/, "links must start with https:// or /");

/** Text blocks: exactly the formats the admin's editor can make. Anything else fails the pull. */
const textBlock = z.object({
  _type: z.literal("block"),
  _key: z.string(),
  style: z.enum(["normal", "h2", "h3"]),
  listItem: z.enum(["bullet", "number"]).optional(),
  level: z.number().int().min(1).max(5).optional(),
  markDefs: z.array(z.object({ _key: z.string(), _type: z.literal("link"), href: articleHref })),
  children: z.array(z.object({ _type: z.literal("span"), _key: z.string(), text: z.string(), marks: z.array(z.string()) })),
});
const photoDoc = z.object({ _type: z.literal("image"), _key: z.string(), asset: z.object({ _ref: assetRef }), alt: required(160) });
const photo = z.object({
  _type: z.literal("photo"),
  _key: z.string(),
  url: z.string().startsWith("https://cdn.sanity.io/images/"),
  alt: z.string().min(1),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
});

const postFields = {
  title: required(90),
  slug,
  topic: z.enum(TOPICS),
  excerpt: required(160),
  /** slug of a service in data/site.ts, or "" */
  service: text(80),
  sources: z
    .array(z.object({ name: required(160), url: z.string().max(600).regex(/^https:\/\/[^\s/\\][^\s\\]*$/) }))
    .nullish()
    .transform((v) => v ?? []),
  publishedAt: isoDate,
  contentUpdatedAt: isoDate,
};

/** A published article as stored in Sanity */
export const postDocSchema = z.object({
  ...postFields,
  status: z.literal("published"),
  reviewedByDoctor: z.literal(true),
  cover: z.object({ asset: z.object({ _ref: assetRef }), alt: required(160) }).nullish(),
  body: z.array(z.union([textBlock, photoDoc])).min(1).max(500),
});

/** The committed snapshot of one article */
export const contentPostSchema = z.object({
  ...postFields,
  cover: photo.pick({ url: true, alt: true }).nullable(),
  body: z.array(z.union([textBlock, photo])),
});

export type ContentPost = z.output<typeof contentPostSchema>;
export type ArticlePhoto = z.output<typeof photo>;

/* ---------------- services, hub pages and conditions ---------------- */

export const HUB_KEYS = ["surgeries", "endoscopy", "allergy-clinic"] as const;
export const CONDITION_GROUPS = ["Ear", "Nose", "Throat & Neck", "Allergy"] as const;
/** Old service addresses that next.config.ts redirects; a service can't use them again. Same list as in the admin. */
const RETIRED_SLUGS = ["ear", "sinus", "throat", "endoscopy"];

const lines = (count: number, max: number) => z.array(required(max)).min(1).max(count);
/** Sanity document ids of services */
const serviceRefs = (count: number) =>
  z
    .array(z.string())
    .max(count)
    .nullish()
    .transform((v) => v ?? []);

const serviceFields = {
  slug: slug.refine((v) => !RETIRED_SLUGS.includes(v), "this web address is an old one that redirects"),
  title: required(60),
  /** footer "Treatments" column and booking button; "" = use the title */
  shortTitle: text(20),
  short: required(155),
  /** shown when there is no photo */
  icon: z.enum(["Ear", "Wind", "Flower2", "Mic", "RotateCw", "BedDouble", "ScanEye", "Stethoscope"]),
  /** pre-selects the booking form's chip (booking.problems in data/site.ts) */
  problem: z.enum(["Ear", "Nose", "Throat", "Allergy", "Other"]),
  /** the /services chips the card appears under */
  filters: z.array(z.enum(["ear", "nose", "throat", "allergy", "endoscopy", "surgery"])).min(1),
  /** picks the detail-page wording and the JSON-LD type (MedicalCondition vs MedicalProcedure) */
  kind: z.enum(["condition", "procedure"]),
  intro: lines(4, 1000),
  signs: lines(10, 200),
  visit: lines(8, 300),
};

/** A visible service as stored in Sanity (`related` = document ids) */
export const serviceDocSchema = z.object({
  ...serviceFields,
  _id: z.string(),
  related: serviceRefs(3),
  image: z.object({ asset: z.object({ _ref: assetRef }), alt: required(160) }).nullish(),
});

const hubFields = {
  slug: z.enum(HUB_KEYS),
  eyebrow: required(40),
  title: required(60),
  metaTitle: required(70),
  description: required(160),
  intro: lines(4, 1000),
  covers: z.object({ title: required(80), items: lines(12, 200) }).nullish().transform((v) => v ?? null),
};
export const hubDocSchema = z.object({
  ...hubFields,
  services: serviceRefs(12),
  related: z.object({ title: required(80), services: serviceRefs(6) }).nullish(),
});

const conditionFields = { name: required(60), group: z.enum(CONDITION_GROUPS) };
export const conditionDocSchema = z.object({ ...conditionFields, service: z.string() });

/** The committed snapshot. Links are service slugs, and only ever to services in this file. */
export const contentCatalogSchema = z.object({
  services: z
    .array(
      z.object({
        ...serviceFields,
        /** "" = no photo: the icon is shown */
        image: z.union([z.literal(""), z.string().startsWith("https://cdn.sanity.io/images/")]),
        imageAlt: z.string(),
        related: z.array(slug),
      }),
    )
    .min(1, "at least one service must be shown"),
  hubs: z.array(
    z.object({ ...hubFields, services: z.array(slug), related: z.object({ title: required(80), services: z.array(slug) }).nullable() }),
  ),
  conditions: z.array(z.object({ ...conditionFields, service: slug })),
  /** hidden services that were on the website before: next.config.ts sends their address to /services */
  hiddenSlugs: z.array(slug),
});

export type ContentCatalog = z.output<typeof contentCatalogSchema>;

/* ---------------- FAQs, reviews and gallery ---------------- */

/** Questions whose answer data/faqs.ts builds from the profile, so a new fee or timing changes it too. Same list as in the admin. */
export const AUTO_FAQS = ["timings", "fee", "location"] as const;
export type AutoFaq = (typeof AUTO_FAQS)[number];
const isAuto = (id: string) => (AUTO_FAQS as readonly string[]).includes(id);
const httpsUrl = z.string().max(600).regex(/^https:\/\/[^\s/\\][^\s\\]*$/, "must start with https://");

const faqFields = { id: z.string().regex(/^[a-z0-9-]{1,90}$/), question: required(120) };
/** `id` = the Sanity id without "faq-". The stored answer of an automatic question is an old copy, so it is dropped. */
export const faqDocSchema = z
  .object({ ...faqFields, answer: text(600) })
  .refine((f) => f.answer !== "" || isAuto(f.id), "the answer is missing")
  .transform((f) => ({ ...f, answer: isAuto(f.id) ? null : f.answer }));

const reviewFields = {
  name: required(60),
  rating: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
  text: required(1500),
  headline: text(80),
  tag: z.enum(["Ear", "Nose", "Throat", "Allergy", "General"]).nullish().transform((v) => v ?? null),
  source: z.enum(["Google", "Justdial", "Practo", "Other"]),
  sourceUrl: httpsUrl,
  date: text(20),
};
/** A shown review. Without the doctor's confirmation (real, word for word, patient agreed) the pull stops. */
export const reviewDocSchema = z.object({ ...reviewFields, permissionConfirmed: z.literal(true, "the confirmation box isn't ticked") });

const summary = z
  .object({
    rating: z.number().min(1).max(5).nullish().transform((v) => v ?? null),
    count: z.number().int().min(1).max(100_000).nullish().transform((v) => v ?? null),
    writeReviewUrl: link,
  })
  .refine((v) => (v.rating === null) === (v.count === null), "fill in both the rating and the number of reviews, or neither");
export const reviewSummaryDocSchema = summary;

const percent = z.number().min(0).max(100);
const photoFields = {
  slug,
  title: required(60),
  text: required(220),
  caption: required(120),
  /**
   * How the circle is cut from the photos of the first import: `focus` = object-position in %, `rotate` turns the photo
   * to the standard view, `zoom` keeps the black scope edge out. Photos from the admin are already cut to the circle.
   */
  focus: z.object({ x: percent, y: percent }).nullish().transform((v) => ({ x: v?.x ?? 50, y: v?.y ?? 50 })),
  rotate: z.union([z.literal(0), z.literal(180)]).nullish().transform((v) => v ?? 0),
  zoom: z.number().min(1).max(3).nullish().transform((v) => v ?? 1),
};
/** A shown gallery photo. The 8 imported ones have no permissionConfirmed; every save in the admin sets it. */
export const galleryDocSchema = z.object({
  ...photoFields,
  image: z.object({ asset: z.object({ _ref: assetRef }), alt: required(160) }),
  services: serviceRefs(4),
  permissionConfirmed: z.literal(true, "the confirmation box isn't ticked").nullish(),
});

/** The committed snapshot of everything in this section */
export const contentExtrasSchema = z.object({
  faqs: z.array(z.object({ ...faqFields, answer: z.string().nullable() })).min(1, "at least one question must be shown"),
  reviews: z.array(z.object(reviewFields)),
  reviewSummary: summary,
  gallery: z
    .array(
      z.object({
        ...photoFields,
        image: z.string().startsWith("https://cdn.sanity.io/images/"),
        alt: z.string().min(1),
        /** slugs of shown services */
        services: z.array(slug),
      }),
    )
    .min(1, "at least one gallery photo must be shown"),
  /** hidden photos that were on the website before: next.config.ts sends their address to /gallery */
  hiddenPhotoSlugs: z.array(slug),
});

export type ContentExtras = z.output<typeof contentExtrasSchema>;
