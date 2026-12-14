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
