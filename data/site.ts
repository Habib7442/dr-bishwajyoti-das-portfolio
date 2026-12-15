/**
 * Site content.
 *
 * The doctor's profile, contacts, address, timings, fee, social links and portrait are edited in the
 * admin panel ("My Profile & Chamber") and stored in Sanity. `scripts/pull-content.ts` copies them into
 * data/generated/settings.json before every build; this file turns that snapshot into `site`, `about`,
 * `chamber`, `quickFacts` and `footer.social` (same shapes as before, so components don't change).
 * An empty field becomes "TODO", which the site hides or shows as a placeholder.
 *
 * Everything else below (services, hubs, FAQs, pages…) is still edited here until its CMS phase.
 */

import { formatTime } from "@/lib/chamber-hours";
import type { ContentSettings } from "@/lib/content-schema";
import snapshot from "./generated/settings.json";

const settings = snapshot as ContentSettings;

const unsplash = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1600&q=80`;

/** empty admin field → "TODO" (hidden / placeholder on the site, never sent to JSON-LD) */
const orTodo = (v: string) => v.trim() || "TODO";

const addr = settings.address;
const city = addr.locality;
/** "Nightingale Hospital, Meherpur" */
const place = [addr.hospital, addr.area].filter(Boolean).join(", ");

/* ---------- timings, derived from the weekly schedule ---------- */

const DAY_SHORT: Record<ChamberDay["day"], string> = {
  Monday: "Mon", Tuesday: "Tue", Wednesday: "Wed", Thursday: "Thu", Friday: "Fri", Saturday: "Sat", Sunday: "Sun",
};

/** Open days grouped by identical hours; the summary uses the largest group (ties: the earliest) */
const hourGroups = (() => {
  const groups: { open: string; close: string; days: number[] }[] = [];
  settings.schedule.forEach((d, i) => {
    if (!d.open || !d.close) return;
    const g = groups.find((x) => x.open === d.open && x.close === d.close);
    if (g) g.days.push(i);
    else groups.push({ open: d.open, close: d.close, days: [i] });
  });
  return groups;
})();
const mainGroup = hourGroups.reduce<(typeof hourGroups)[number] | undefined>((a, g) => (!a || g.days.length > a.days.length ? g : a), undefined);

/** [0,1,2,3,4,5] → "Mon–Sat" / "Monday – Saturday"; gaps → "Mon, Wed–Fri" */
function dayRange(days: number[], long: boolean) {
  if (days.length === 7) return long ? "Every day" : "Daily";
  const name = (i: number) => (long ? settings.schedule[i].day : DAY_SHORT[settings.schedule[i].day]);
  const runs: number[][] = [];
  for (const d of days) {
    const last = runs.at(-1);
    if (last && d === last.at(-1)! + 1) last.push(d);
    else runs.push([d]);
  }
  return runs.map((r) => (r.length === 1 ? name(r[0]) : `${name(r[0])}${long ? " – " : "–"}${name(r.at(-1)!)}`)).join(", ");
}

/** "14:30","21:00" → "2:30–9:00 PM" (short: "2:30–9 PM"); different halves → "10:00 AM–1:00 PM" */
function timeRange(open: string, close: string, short: boolean) {
  const fmt = (t: string) => (short ? formatTime(t).replace(":00 ", " ") : formatTime(t));
  const [a, b] = [fmt(open), fmt(close)];
  const [aTime, aHalf] = a.split(" ");
  return aHalf === b.split(" ")[1] ? `${aTime}–${b}` : `${a}–${b}`;
}

const timings = mainGroup
  ? {
      days: dayRange(mainGroup.days, true),
      hours: `${formatTime(mainGroup.open)} – ${formatTime(mainGroup.close)}`,
      quick: `${dayRange(mainGroup.days, false)} · ${timeRange(mainGroup.open, mainGroup.close, false)}`,
      quickShort: `${dayRange(mainGroup.days, false)} · ${timeRange(mainGroup.open, mainGroup.close, true)}`,
    }
  : { days: "By appointment", hours: "please call to confirm", quick: "Call for timings", quickShort: "Call for timings" };

/** every group, for sentences: "Monday – Saturday, 2:30 PM – 9:00 PM and Sunday, 10:00 AM – 1:00 PM" */
const allTimings = hourGroups
  .map((g) => `${dayRange(g.days, true)}, ${formatTime(g.open)} – ${formatTime(g.close)}`)
  .join(" and ");

const closedDayNames = settings.schedule.filter((d) => !d.open).map((d) => d.day);
const allAfternoon = hourGroups.every((g) => g.open >= "12:00" && g.close >= "17:00");

/* ---------- exports ---------- */

export const site = {
  // Canonical origin for metadata, og:image, JSON-LD, sitemap and robots (server-side only).
  // 1. NEXT_PUBLIC_SITE_URL: set it in Vercel once the custom domain is connected (e.g. https://example.com)
  // 2. VERCEL_PROJECT_PRODUCTION_URL: Vercel's own production domain, set automatically on every Vercel build
  // 3. fallback for local builds: the live domain
  // (A wrong origin here breaks link previews: og:image pointed at a domain that doesn't exist.)
  url:
    process.env.NEXT_PUBLIC_SITE_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "https://www.biswajyotidasent.com"),

  name: settings.name,
  title: settings.title,
  city,
  tagline: `${settings.title} in ${city}`,
  heroEyebrow: `${settings.title} · ${city}`,
  heroSub: `${settings.name} treats ear, nose, throat and allergy problems for children, adults and seniors.`,
  shortBio: `Personal, unhurried ENT and allergy care for children, adults and senior citizens at ${place}.`,
  qualifications: orTodo(settings.qualifications),
  experienceYears: orTodo(settings.experienceYears), // shown as "14+" stat and "14+ years" in About
  registrationNo: orTodo(settings.registrationNo),

  chamber: [addr.hospital, addr.area, addr.locality, addr.region].filter(Boolean).join(", "),
  address: { ...addr, country: "IN" }, // empty parts are skipped where the address is shown
  days: timings.days, // main group, e.g. "Monday – Saturday"
  hours: timings.hours, // e.g. "2:30 PM – 9:00 PM"
  fee: settings.fee,

  phone: orTodo(settings.phone), // e.g. "+91 98XXXXXXXX"
  whatsapp: orTodo(settings.whatsapp), // 10 digits, no +91; links add 91 automatically
  whatsappMessage: settings.whatsappMessage || "Hello Doctor, I'd like to book an appointment.",
  // the fallback for every booking link while the numbers are TODO; /book if the admin clears it
  onlineBooking: settings.onlineBooking || "/book",
  mapEmbed: orTodo(settings.mapEmbed), // Google Maps → Share → Embed a map → the src="..." URL
  mapLink:
    settings.mapLink ||
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([addr.hospital, addr.area, city].filter(Boolean).join(" "))}`,

  images: {
    // decorative background illustration (2400×1350 recommended); alt is empty on purpose
    hero: { src: "/images/hero-ear-cool.webp", alt: "" },
    chamber: { src: unsplash("1519494026892-80bbd2d6fd0d"), alt: `Hospital reception desk (placeholder for ${addr.hospital})` },
  },
};

/** Short facts shown as pills in the hero */
export const quickFacts = {
  place,
  hours: timings.quick, // "Mon–Sat · 2:30–9:00 PM"
  fee: `Fee ${settings.fee}`,
};

/** Shorter quick-fact labels for phones (below md) */
export const quickFactsShort: Record<keyof typeof quickFacts, string> = {
  place: addr.hospital,
  hours: timings.quickShort, // "Mon–Sat · 2:30–9 PM"
  fee: settings.fee,
};

/** Section "Meet Your Doctor" band. Anything still starting with TODO is hidden on the page. */
export type AboutInfo = { label: string; value: string };
export type ApproachIcon = "Ear" | "MessagesSquare" | "HandHeart";

const languages = orTodo(settings.languages);
const bio = settings.bio
  .split(/\n\s*\n/)
  .map((p) => p.trim())
  .filter(Boolean);

export const about = {
  eyebrow: "Meet your doctor",
  // headline, not a quote: no quotation marks, not attributed to the doctor
  statement: { lead: "Good treatment starts with", accent: "listening." },
  name: site.name,
  role: site.title,
  // the photo uploaded in the admin (Sanity CDN); the bundled photo until one is set
  portrait: settings.portrait?.url ?? "/images/doctor/portrait.webp",
  portraitAlt: settings.portrait?.alt || `${site.name}, ${site.title} in ${city}`,
  qualifications: site.qualifications,
  experienceYears: site.experienceYears,
  registration: site.registrationNo,
  languages,
  bio: bio.length ? bio : ["TODO: 2–3 short sentences in the doctor's own words (add them in the admin)."],
  approach: [
    { icon: "Ear", title: "Listens first", text: "Takes time to understand your problem before suggesting any treatment." },
    { icon: "MessagesSquare", title: "Explains clearly", text: "Tells you what is wrong and what the options are, in simple words." },
    { icon: "HandHeart", title: "Treats gently", text: "Careful, comfortable check-ups, especially for children and older patients." },
  ] as { icon: ApproachIcon; title: string; text: string }[],
  // info bar, in this order; each item is shown only once its value is filled in
  info: [
    { label: "Practices at", value: quickFacts.place },
    { label: "Available", value: quickFacts.hours },
    { label: "Fee", value: site.fee },
    { label: "Qualification", value: site.qualifications },
    { label: "Experience", value: site.experienceYears === "TODO" ? "TODO" : `${site.experienceYears} years` },
    { label: "Speaks", value: languages },
    { label: "Registration", value: site.registrationNo },
  ] as AboutInfo[],
  marquee: ["Ear", "Nose", "Throat", "Allergy", "Hearing", "Sinus", "Voice"],
};

/** Primary "Visit the Chamber" band. `schedule` is also the source for the JSON-LD opening hours. */
export type ChamberDay = {
  day: "Monday" | "Tuesday" | "Wednesday" | "Thursday" | "Friday" | "Saturday" | "Sunday";
  open: string | null; // "HH:MM" 24h, Asia/Kolkata; null = closed
  close: string | null;
};

export const chamber = {
  eyebrow: "Chamber & timings",
  titleLine1: "Visit the",
  titleLine2: "Chamber", // accent
  intro: `Consultations run ${allAfternoon ? "every afternoon and evening" : "every day"}${
    closedDayNames.length ? ` except ${closedDayNames.join(" and ")}` : ""
  } at ${place}.`,
  hospital: addr.hospital,
  address: [addr.area, addr.locality, addr.region].filter(Boolean).join(", "),
  mapsQuery: [addr.hospital, addr.area, city].filter(Boolean).join(" "),
  timeZone: "Asia/Kolkata",
  schedule: settings.schedule as ChamberDay[],
  fee: site.fee,
  feeNote: settings.feeNote, // may be empty: then not shown
  bringList: ["Old prescriptions and test reports", "List of medicines you take now", "Hearing test or X-ray/CT reports, if any"],
  whatsappMessage: `Hello Doctor, I'd like to book an appointment at ${place}.`,
};

/** Soft "Who We Help" band. `problem` pre-selects the hero form's chip from the card link. */
export type WhoGroup = {
  key: "children" | "adults" | "seniors";
  title: string;
  text: string;
  conditions: string[];
  image: string;
  imageAlt: string;
  bg: "tint-1" | "tint-2" | "tint-3";
  problem: (typeof booking.problems)[number];
};

export const whoWeHelp = {
  eyebrow: "Care for every age",
  titleLead: "Who We",
  titleAccent: "Help?",
  intro: "ENT problems look different at every age. Dr. Das adjusts each check-up to the patient in front of him.",
  groups: [
    {
      key: "children",
      title: "Children",
      text: "Ear infections, blocked nose, tonsils, adenoids and mouth breathing. Gentle check-ups that don't scare little ones.",
      conditions: ["Ear infections", "Tonsils", "Adenoids"],
      image: "/images/who/children.webp",
      imageAlt: "Child smiling during a gentle ear check-up",
      bg: "tint-1",
      problem: "Ear",
    },
    {
      key: "adults",
      title: "Adults",
      text: "Sinus trouble, allergies, throat infections, voice problems and hearing changes from work or daily life.",
      conditions: ["Sinusitis", "Allergies", "Throat & voice"],
      image: "/images/who/adults.webp",
      imageAlt: "Smiling woman breathing easily through her nose",
      bg: "tint-2",
      problem: "Nose",
    },
    {
      key: "seniors",
      title: "Senior Citizens",
      text: "Hearing loss, ringing in the ears, dizziness and balance problems. Unhurried care with clear explanations.",
      conditions: ["Hearing loss", "Vertigo", "Tinnitus"],
      image: "/images/who/seniors.webp",
      imageAlt: "Smiling older man cupping his hand to his ear to listen",
      bg: "tint-3",
      problem: "Ear",
    },
  ] as WhoGroup[],
};


/** Primary intro band under the hero. Stats whose value starts with TODO are hidden. */
export type IntroLine = { text: string; indent: 0 | 1; asterisk?: boolean; accent?: boolean; pill?: string };
export type IntroStat = { value: string; label: string };

export const intro = {
  statementLines: [
    { text: "Expert care for your", indent: 0 },
    { text: "ear, nose & throat", indent: 1, asterisk: true },
    { text: "and every", indent: 0 },
    // accent word + small round image after it; file lives in /public (ear-icon fallback while missing)
    { text: "allergy", indent: 0, accent: true, pill: "/images/intro-pill.webp" },
  ] as IntroLine[],
  paragraph:
    "From blocked ears and sinus trouble to throat infections and allergies, Dr. Biswajyoti Das listens carefully, explains clearly and treats gently — for children, adults and seniors.",
  ctaLabel: "Book Appointment",
  stats: [
    { value: site.experienceYears, label: "Years of experience" },
    { value: "TODO", label: "Patients treated" },
    { value: "6 days", label: "Open every week" },
  ] as IntroStat[],
};

/** Booking form options (WhatsApp booking card in the hero) */
export const booking = {
  problems: ["Ear", "Nose", "Throat", "Allergy", "Other"] as const,
  timeSlots: ["2:30–4:00 PM", "4:00–6:00 PM", "6:00–7:30 PM", "7:30–9:00 PM"] as const,
  /** labels shown in the select on phones; the WhatsApp message always uses the full slot */
  timeSlotsShort: ["2:30–4", "4–6", "6–7:30", "7:30–9"] as const,
  /** same-day bookings allowed only before this hour (24h, Asia/Kolkata) */
  sameDayCutoffHour: 9,
  /** 0 = Sunday */
  closedWeekdays: [0] as number[],
  timeZone: "Asia/Kolkata",
  noteMax: 200,
};

/** Every link is its own page. "/reviews" is dropped while there are no reviews (see reviewsState()). */
export const nav = [
  { label: "Home", href: "/" },
  { label: "Services", href: "/services" },
  { label: "About", href: "/about" },
  { label: "Reviews", href: "/reviews" },
  // hidden from the 768–1023 desktop row (no room beside the name); still in the mobile menu, 1024+ and the footer
  { label: "Gallery", href: "/gallery", hideOnTablet: true },
  { label: "Blog", href: "/blog" },
  { label: "Contact", href: "/chamber" },
];

/** Standalone pages next to the one-page home. Copy only restates facts already on the site. */
export const pages = {
  book: {
    title: "Book an Appointment",
    eyebrow: "Appointments",
    heading: "Book an appointment",
    intro: "Choose your problem, a day and a time slot, then send the request on WhatsApp. You can also call or book online.",
    altHeading: "Prefer another way?",
    description:
      `Book an appointment with ${site.name}, ${site.title} in ${site.city}, at ${quickFacts.place}. ${quickFactsShort.hours.replace(" · ", ", ")}.`,
  },
  services: {
    title: "ENT Services in Silchar", // → "ENT Services in Silchar | Dr. Biswajyoti Das"
    eyebrow: "What we treat",
    heading: "Our Services",
    description:
      "Ear diseases, hearing loss, sinus surgery, tonsils, adenoids, allergy, vertigo, snoring, nasal endoscopy, laryngoscopy and head & neck surgery by Dr. Biswajyoti Das, ENT specialist in Silchar.",
    filterLabel: "Filter services",
    // row of links under the intro (also the order on the hub pages' breadcrumbs)
    hubLinks: [
      { label: "ENT Surgeries", href: "/surgeries" },
      { label: "Diagnostic Endoscopy", href: "/endoscopy" },
      { label: "Allergy Clinic", href: "/allergy-clinic" },
      { label: "Conditions Treated", href: "/conditions" },
    ],
    // "Not sure?" card that fills the last row of the grid
    help: {
      eyebrow: "Need help choosing?",
      title: "Not sure what you need?",
      text: "Tell us your problem on WhatsApp and we'll guide you to the right appointment.",
      whatsappLabel: "Ask on WhatsApp",
      whatsappMessage: "Hello, I'm not sure which appointment I need. Can you help?",
      // pills that open WhatsApp with the text prefilled (hidden while the WhatsApp number is TODO)
      quickLabel: "Tap to ask",
      quickQuestions: ["I have ear pain or blocked ears", "My nose is always blocked", "My child snores at night", "I keep sneezing / allergy"],
      // illustrative WhatsApp-style chat (labelled "Example conversation" on the page; not a real chat)
      chat: {
        name: "Dr. Biswajyoti Das' Chamber",
        // TODO (not shown as TODO): confirm with the clinic that this is true before launch
        status: "Usually replies during chamber hours",
        messages: [
          { from: "patient", text: "Hi, my son snores a lot at night. Can I book a check-up?", time: "6:42 PM" },
          {
            from: "clinic",
            text: `Yes, of course. Please share a convenient day. Chamber is ${quickFactsShort.hours.replace(" · ", ", ")} at ${site.address.hospital}.`,
            time: "6:44 PM",
          },
          { from: "patient", text: "Tomorrow evening works", time: "6:45 PM", thumbsUp: true },
        ] as { from: "patient" | "clinic"; text: string; time: string; thumbsUp?: boolean }[],
        inputPlaceholder: "Type your problem…",
        caption: "Example conversation",
      },
    },
  },
  conditions: {
    title: "Conditions Treated", // → "Conditions Treated | Dr. Biswajyoti Das"
    eyebrow: "What we treat",
    heading: "Conditions Treated",
    intro: "Ear, nose, throat and allergy problems the doctor sees, from A to Z. Tap a condition to read about it and book an appointment.",
    description:
      "Ear discharge, hearing loss, vertigo, sinusitis, nasal polyps, tonsillitis, hoarse voice, neck lumps and allergies treated by Dr. Biswajyoti Das, ENT specialist in Silchar.",
  },
  chamber: {
    title: "Chamber, Timings & Fee",
    description:
      `Visit ${site.name}, ${site.title}, at ${quickFacts.place}, ${site.city}. ${quickFactsShort.hours.replace(" · ", ", ")}. Consultation fee ${site.fee}. Map and directions.`,
  },
  faq: {
    title: "Frequently Asked Questions",
    description:
      `Answers about booking, timings, fees and visiting ${site.name}, ${site.title} at ${quickFacts.place}, ${site.city}.`,
  },
  blog: {
    title: "ENT & Allergy Health Blog",
    eyebrow: "Health tips",
    heading: "Blog",
    intro: "Simple, plain-language guides on ear, nose, throat and allergy care.",
    description: `Plain-language guides on ear, nose, throat and allergy care from ${site.name}, ${site.title} in ${site.city}.`,
    // while there are no published articles
    introEmpty: "Simple, plain-language guides on ear, nose, throat and allergy care are on the way.",
    descriptionEmpty: `Plain-language guides on ear, nose, throat and allergy care from ${site.name}, ${site.title} in ${site.city}. New articles coming soon.`,
    // article page
    backLabel: "All articles",
    updatedLabel: "Updated",
    sourcesTitle: "Sources",
    serviceLabel: "Read about",
    moreTitle: "More articles",
    comingSoon: "Coming soon",
    askTitle: "Have a question you'd like answered?",
    askText: "Send it on WhatsApp. Common questions help decide what we write about next.",
    askLabel: "Ask on WhatsApp",
    askMessage: "Hello, I have a question I'd like to see answered on the blog.",
  },
  gallery: {
    title: "Gallery: What the Doctor Sees",
    eyebrow: "Gallery",
    heading: "What the doctor sees",
    intro: "Real camera views, scans and photos from ENT care, with a short note on what each one shows.",
    description:
      "Real endoscopy views and scans from Dr. Biswajyoti Das's ENT practice in Silchar: the voice box, eardrum, nose and adenoids, explained in plain language.",
    viewLabel: "View photo",
    backLabel: "All photos",
    relatedLabel: "Related service",
  },
  notFound: {
    title: "Page not found",
    eyebrow: "Error 404",
    heading: "We couldn't find that page",
    text: "The page you're looking for doesn't exist or may have moved. Try one of these instead.",
    homeLabel: "Back to home",
    bookLabel: "Book an appointment",
    linksLabel: "Popular pages",
  },
  reviews: {
    title: "Patient Reviews",
    description: "Reviews from patients of Dr. Biswajyoti Das, ENT & Allergy Specialist in Silchar.",
  },
  about: {
    title: "About the Doctor",
    description:
      `Meet ${site.name}, ${site.title} in ${site.city}, seeing children, adults and senior citizens at ${quickFacts.place}.`,
  },
};

/**
 * Services: home accordion, /services cards, /services/<slug> detail pages, footer Treatments column.
 * - `problem` pre-selects the booking form's chip ("Book for this →")
 * - `filters` are the /services chips the card appears under (one card can sit under several)
 * - `kind` picks the detail-page wording and the JSON-LD type (MedicalCondition vs MedicalProcedure)
 * - `intro` / `signs` / `visit` fill the detail page; `related` links 3 other services by slug
 * The list is the doctor's own (11 services + Snoring). Order = order everywhere (home shows the first `servicesVisible`).
 */
export type ServiceIcon = "Ear" | "Wind" | "Flower2" | "Mic" | "RotateCw" | "BedDouble" | "ScanEye" | "Stethoscope";
export type ServiceFilter = "ear" | "nose" | "throat" | "allergy" | "endoscopy" | "surgery";
export type Service = {
  slug: string;
  title: string;
  /** label used in the footer "Treatments" column, booking button and JSON-LD knowsAbout */
  shortTitle?: string;
  short: string;
  image: string;
  imageAlt: string;
  icon: ServiceIcon;
  problem: (typeof booking.problems)[number];
  filters: ServiceFilter[];
  kind: "condition" | "procedure";
  intro: string[];
  signs: string[];
  visit: string[];
  related: string[];
};

// TODO (not shown on the page): the doctor to review the wording of intro / signs / visit on every service
export const services: Service[] = [
  {
    slug: "ear-diseases",
    shortTitle: "Ear Diseases",
    title: "Ear Diseases & Ear Infections",
    short: "Ear pain, ear discharge, blocked ears, wax, ringing in the ears and repeated ear infections in children and adults.",
    image: "/images/services/ear.webp",
    imageAlt: "Illustration of a woman cupping her ear, struggling to hear",
    icon: "Ear",
    problem: "Ear",
    filters: ["ear"],
    kind: "condition",
    intro: [
      "Ear problems are among the most common reasons people visit an ENT doctor. They range from wax and outer-ear infections to middle-ear infections, a perforated eardrum and long-standing ear discharge.",
      "Some settle quickly with the right care; others keep coming back if the cause is not found. A proper ear examination helps tell them apart.",
    ],
    signs: [
      "Ear pain that lasts more than a day or two",
      "Fluid, pus or blood coming from the ear",
      "A blocked or full feeling in the ear",
      "Ringing or buzzing in the ear",
      "Ear infections that keep coming back, especially in children",
      "Itching or swelling of the ear canal",
    ],
    visit: [
      "The doctor asks about your symptoms, how long they have lasted and any earlier treatment.",
      "Your ears are examined, with an otoendoscope (a thin camera) if a closer look is needed.",
      "A hearing test may be advised if your hearing seems affected.",
      "The doctor explains what he found and the treatment options in simple words.",
    ],
    related: ["hearing-loss", "otoendoscopy", "vertigo"],
  },
  {
    slug: "sinus-surgery",
    shortTitle: "Sinus",
    title: "Sinusitis & Sinus Surgery",
    short: "Sinusitis, blocked nose, facial pressure, nasal polyps and a bent nasal septum, from medical treatment to sinus surgery when needed.",
    image: "/images/services/sinus.webp",
    imageAlt: "Illustration of a man pressing the sides of his nose from sinus pressure",
    icon: "Wind",
    problem: "Nose",
    filters: ["nose", "surgery"],
    kind: "procedure",
    intro: [
      "Sinusitis is swelling of the air spaces around the nose. It can cause a blocked nose, thick discharge, facial pressure, headache and a reduced sense of smell. Nasal polyps and a bent septum (the wall between the nostrils) can cause similar problems.",
      "Most people are treated with medicines first. When symptoms keep returning or do not settle, the doctor may discuss endoscopic sinus surgery or septum correction, and will explain whether surgery is right for you and what it involves.",
    ],
    signs: [
      "A blocked nose on one or both sides for weeks",
      "Pressure or pain around the cheeks, eyes or forehead",
      "Thick nasal discharge or mucus running down the throat",
      "Reduced sense of smell",
      "Sinus infections that keep coming back",
      "Breathing through the mouth most of the time",
    ],
    visit: [
      "The doctor asks about your symptoms and any medicines you have already tried.",
      "Your nose is examined, often with a nasal endoscopy to see inside clearly.",
      "A CT scan of the sinuses may be advised if surgery is being considered.",
      "The doctor explains the options, medical or surgical, and answers your questions.",
    ],
    related: ["nasal-endoscopy", "allergy", "snoring"],
  },
  {
    slug: "allergy",
    shortTitle: "Allergy",
    title: "Allergy & Allergic Rhinitis",
    short: "Sneezing, runny or blocked nose, itchy eyes and dust or seasonal allergies. The cause is traced, then treated.",
    image: "/images/services/allergy.webp",
    imageAlt: "Illustration of a woman sneezing into a tissue near flowers",
    icon: "Flower2",
    problem: "Allergy",
    filters: ["allergy", "nose"],
    kind: "condition",
    intro: [
      "Allergic rhinitis is when the nose reacts to things in the air such as house dust, mites, pollen, mould or pet hair. It causes sneezing, a runny or blocked nose and itchy eyes, and often gets worse in certain seasons.",
      "Finding out what triggers your allergy helps plan treatment and simple changes at home that reduce your exposure.",
    ],
    signs: [
      "Repeated sneezing, especially in the morning",
      "A runny or blocked nose that keeps coming back",
      "Itchy nose, eyes or throat",
      "Symptoms that get worse with dust or in certain seasons",
      "Allergy symptoms that disturb sleep, work or school",
    ],
    visit: [
      "The doctor asks when your symptoms happen and what seems to set them off.",
      "Your nose and throat are examined to rule out other causes.",
      "Allergy testing may be advised to find your triggers.",
      "The doctor explains the treatment plan and how to reduce your exposure at home.",
    ],
    related: ["sinus-surgery", "nasal-endoscopy", "snoring"],
  },
  {
    slug: "tonsil-surgery",
    shortTitle: "Tonsils",
    title: "Tonsillitis & Tonsil Surgery",
    short: "Sore throat, repeated tonsillitis and enlarged tonsils in children and adults, with tonsil surgery when it is needed.",
    image: "/images/services/throat.webp",
    imageAlt: "Illustration of a man holding his sore throat with a cup of warm tea",
    icon: "Mic",
    problem: "Throat",
    filters: ["throat", "surgery"],
    kind: "procedure",
    intro: [
      "The tonsils sit at the back of the throat. When they get infected (tonsillitis) they cause a sore throat, fever and pain on swallowing. In some people this keeps coming back, or the tonsils stay large and affect breathing or sleep.",
      "Many cases are treated with medicines. When infections are frequent or the tonsils cause other problems, the doctor may discuss removing them (tonsillectomy), and will explain whether surgery is right for you or your child and what it involves.",
    ],
    signs: [
      "Sore throat with fever that keeps coming back",
      "Pain or difficulty swallowing",
      "Swollen, red tonsils or white patches on them",
      "Loud snoring or breathing pauses in sleep in children",
      "Bad breath that does not go away",
    ],
    visit: [
      "The doctor asks how often the throat infections happen and how they were treated.",
      "Your throat, tonsils and neck are examined.",
      "If surgery is being considered, the doctor explains what it involves and what to expect.",
      "You get clear advice on the next steps and any tests needed.",
    ],
    related: ["adenoids", "laryngoscopy", "snoring"],
  },
  {
    slug: "hearing-loss",
    shortTitle: "Hearing",
    title: "Hearing Problems & Hearing Loss",
    short: "Difficulty hearing, muffled sound and hearing changes in children, adults and older people, assessed with a proper ear check.",
    image: "/images/services/hearing-loss.webp",
    imageAlt: "Illustration of an older man in a shawl straining to hear on his phone",
    icon: "Ear",
    problem: "Ear",
    filters: ["ear"],
    kind: "condition",
    intro: [
      "Hearing loss can happen at any age. In children it can affect speech and school; in older adults it often comes on slowly and family members notice it first. Wax, fluid behind the eardrum, infections, noise and age-related changes are some of the causes.",
      "An ear examination and a hearing test help find out what kind of hearing loss it is, which guides the next steps.",
    ],
    signs: [
      "Asking people to repeat themselves often",
      "Turning the TV or phone volume up higher than others like",
      "Muffled hearing in one or both ears",
      "A child who does not respond to sounds or is slow to speak",
      "Sudden change in hearing in one ear (see a doctor soon)",
      "Ringing in the ears along with hearing difficulty",
    ],
    visit: [
      "The doctor asks when the hearing change started and whether it affects one or both ears.",
      "Your ears are examined, with an otoendoscope if needed.",
      "A hearing test (audiometry) may be advised to measure your hearing.",
      "The doctor explains the cause and the options, including hearing aid advice where relevant.",
    ],
    related: ["ear-diseases", "otoendoscopy", "vertigo"],
  },
  {
    slug: "vertigo",
    shortTitle: "Vertigo",
    title: "Vertigo & Dizziness",
    short: "A spinning feeling, imbalance and dizziness linked to the inner ear.",
    image: "/images/services/vertigo.webp",
    imageAlt: "Illustration of a woman feeling dizzy and steadying herself on a chair",
    icon: "RotateCw",
    problem: "Ear",
    filters: ["ear"],
    kind: "condition",
    intro: [
      "Vertigo is a feeling that you or the room is spinning. It often comes from the inner ear, which helps control balance. It can come on when you turn in bed, look up or stand up, and may come with nausea.",
      "Finding where the dizziness comes from is the first step. Some causes are in the ear and some are not, so a careful check matters.",
    ],
    signs: [
      "A spinning feeling when you move your head or turn in bed",
      "Unsteadiness or feeling off-balance",
      "Dizziness with nausea or vomiting",
      "Dizziness with ringing in the ear or hearing changes",
      "Repeated episodes of vertigo",
    ],
    visit: [
      "The doctor asks what the dizziness feels like, when it happens and how long it lasts.",
      "Your ears are examined and simple balance and eye-movement tests may be done.",
      "A hearing test or other tests may be advised.",
      "The doctor explains the likely cause and the treatment, including exercises where they help.",
    ],
    related: ["hearing-loss", "ear-diseases", "otoendoscopy"],
  },
  {
    slug: "adenoids",
    shortTitle: "Adenoids",
    title: "Adenoid Treatment",
    short: "Enlarged adenoids in children causing a blocked nose, mouth breathing, snoring and repeated ear problems.",
    image: "/images/services/adenoids.webp",
    imageAlt: "Illustration of a tired boy in bed breathing through his mouth while his mother comforts him",
    icon: "Mic",
    problem: "Throat",
    filters: ["throat", "nose"],
    kind: "condition",
    intro: [
      "Adenoids are tissue at the back of the nose, mostly in children. When they are enlarged they can block the nose, cause mouth breathing and snoring, and lead to repeated ear infections or fluid behind the eardrum.",
      "Some children are treated with medicines and the adenoids shrink with age. When they keep causing problems, the doctor may discuss removing them (adenoidectomy), and will explain whether it is right for your child and what it involves.",
    ],
    signs: [
      "Your child breathes through the mouth most of the time",
      "Loud snoring or restless sleep",
      "A blocked or runny nose that never fully clears",
      "Repeated ear infections or reduced hearing",
      "A nasal-sounding voice",
    ],
    visit: [
      "The doctor asks about your child's breathing, sleep and ear problems.",
      "The nose, throat and ears are examined. An endoscopy or X-ray may be advised to see the adenoids.",
      "A hearing check may be advised if ear problems are present.",
      "The doctor explains the options to you as a parent and answers your questions.",
    ],
    related: ["tonsil-surgery", "snoring", "ear-diseases"],
  },
  {
    slug: "snoring",
    shortTitle: "Snoring",
    title: "Snoring & Sleep Problems",
    short: "Loud snoring, mouth breathing and disturbed sleep caused by nose or throat blockage.",
    image: "/images/services/snoring.webp",
    imageAlt: "Illustration of a man snoring while his wife covers her ear",
    icon: "BedDouble",
    problem: "Nose",
    filters: ["nose"],
    kind: "condition",
    intro: [
      "Snoring happens when air cannot flow freely through the nose and throat during sleep. A blocked nose, a bent septum, enlarged tonsils or adenoids and weight can all play a part.",
      "Loud snoring with breathing pauses or daytime sleepiness is worth checking, as it can affect your health and your family's sleep.",
    ],
    signs: [
      "Loud snoring most nights",
      "Pauses in breathing, choking or gasping during sleep",
      "Waking up tired or with a headache",
      "Feeling sleepy during the day",
      "A child who snores or breathes through the mouth at night",
    ],
    visit: [
      "The doctor asks about your sleep and, if possible, what your family has noticed.",
      "Your nose and throat are examined, with an endoscopy if needed.",
      "A sleep study may be advised if breathing pauses are suspected.",
      "The doctor explains what is causing the snoring and the options.",
    ],
    related: ["sinus-surgery", "adenoids", "tonsil-surgery"],
  },
  {
    slug: "nasal-endoscopy",
    shortTitle: "Nasal Endoscopy",
    title: "Nasal Endoscopy",
    short: "A thin camera check of the inside of the nose and sinus openings for a clear diagnosis.",
    image: "/images/services/endoscopy.webp",
    imageAlt: "Illustration of a calm patient having a nasal endoscopy check-up",
    icon: "ScanEye",
    problem: "Nose",
    filters: ["nose", "endoscopy"],
    kind: "procedure",
    intro: [
      "A nasal endoscopy lets the doctor look deep inside the nose with a thin tube that has a camera and light at its tip. It shows the septum, the sinus openings and the back of the nose far more clearly than a regular check.",
      "It is a short outpatient check. A numbing spray may be used first to make it more comfortable.",
    ],
    signs: [
      "A blocked nose that does not clear",
      "Repeated sinus problems or suspected nasal polyps",
      "Nosebleeds that keep coming back",
      "Reduced sense of smell",
      "Before planning nose or sinus surgery",
    ],
    visit: [
      "The doctor explains the check and answers your questions first.",
      "A numbing spray may be used inside the nose.",
      "The thin endoscope is passed gently into the nose while you sit comfortably.",
      "The doctor shows and explains what he saw on the screen.",
    ],
    related: ["sinus-surgery", "allergy", "laryngoscopy"],
  },
  {
    slug: "laryngoscopy",
    shortTitle: "Laryngoscopy",
    title: "Laryngoscopy",
    short: "A camera check of the voice box and throat for hoarse voice, throat discomfort and swallowing problems.",
    image: "/images/services/laryngoscopy.webp",
    imageAlt: "Illustration of a man calmly having a laryngoscopy while a monitor shows the view of his voice box",
    icon: "ScanEye",
    problem: "Throat",
    filters: ["throat", "endoscopy"],
    kind: "procedure",
    intro: [
      "A laryngoscopy is a look at the voice box (larynx) and the back of the throat with a thin camera. It shows the vocal cords and the area around them clearly.",
      "It helps find the cause of a hoarse voice, a feeling of something stuck in the throat or difficulty swallowing. A numbing spray may be used first to make it more comfortable.",
    ],
    signs: [
      "A hoarse or changed voice for more than two or three weeks",
      "A feeling of something stuck in the throat",
      "Difficulty or pain when swallowing",
      "Long-standing throat discomfort or cough",
      "Voice strain in people who use their voice a lot, like teachers and singers",
    ],
    visit: [
      "The doctor asks about your voice, throat and swallowing.",
      "A numbing spray may be used in the nose or throat.",
      "A thin endoscope is used to look at the voice box while you breathe and speak.",
      "The doctor shows and explains what he saw and the next steps.",
    ],
    related: ["tonsil-surgery", "head-neck-tumour-surgery", "nasal-endoscopy"],
  },
  {
    slug: "otoendoscopy",
    shortTitle: "Otoendoscopy",
    title: "Otoendoscopy",
    short: "A magnified camera view of the ear canal and eardrum to find the cause of ear problems.",
    image: "/images/services/otoendoscopy.webp",
    imageAlt: "Illustration of a girl watching a screen while the doctor looks into her ear with a small camera",
    icon: "Ear",
    problem: "Ear",
    filters: ["ear", "endoscopy"],
    kind: "procedure",
    intro: [
      "An otoendoscopy uses a thin camera to look into the ear canal and at the eardrum on a screen. The magnified view helps spot infection, wax, a hole in the eardrum or fluid behind it.",
      "It is a quick outpatient check, and you can see the view of your own ear on the screen.",
    ],
    signs: [
      "Ear pain or discharge",
      "Blocked ear or reduced hearing",
      "A suspected hole in the eardrum",
      "Repeated ear infections",
      "Follow-up after ear treatment",
    ],
    visit: [
      "The doctor asks about your ear symptoms.",
      "The thin endoscope is placed at the opening of the ear canal while you sit still.",
      "The magnified view of the ear canal and eardrum is shown on the screen.",
      "The doctor explains what he saw and the treatment options.",
    ],
    related: ["ear-diseases", "hearing-loss", "vertigo"],
  },
  {
    slug: "head-neck-tumour-surgery",
    shortTitle: "Head & Neck",
    title: "Head & Neck Tumour Surgery",
    short: "Assessment of lumps and swellings in the neck, mouth, throat and salivary glands, with surgery when it is needed.",
    image: "/images/services/head-neck.webp",
    imageAlt: "Illustration of a doctor gently examining a woman's neck",
    icon: "Stethoscope",
    problem: "Other",
    filters: ["throat", "surgery"],
    kind: "procedure",
    intro: [
      "Lumps and swellings can appear in the neck, mouth, throat, thyroid or salivary glands. Many are harmless, but any lump that does not go away should be checked by a specialist.",
      "The doctor examines the area and may advise scans or a biopsy to find out what the lump is. If surgery is needed, he will explain whether it is right for you, what it involves and what to expect.",
    ],
    signs: [
      "A lump in the neck that lasts more than two or three weeks",
      "A sore or ulcer in the mouth that does not heal",
      "A hoarse voice that does not get better",
      "Difficulty or pain when swallowing",
      "A swelling in front of the ear or under the jaw",
    ],
    visit: [
      "The doctor asks about the lump or symptom and how long it has been there.",
      "The neck, mouth and throat are examined, with an endoscopy if needed.",
      "Scans, blood tests or a biopsy may be advised.",
      "The doctor explains the findings and the options clearly, and answers your questions.",
    ],
    related: ["laryngoscopy", "tonsil-surgery", "nasal-endoscopy"],
  },
];

/**
 * Hub pages (/surgeries, /endoscopy, /allergy-clinic): intro + the listed service cards (explicit slugs, in order).
 * `related` adds a second, smaller grid; `covers` adds a sky-dot list. From the doctor's own page list.
 * TODO (not shown on the page): the doctor to review the wording.
 */
export type HubKey = "surgeries" | "endoscopy" | "allergy-clinic";
export type Hub = {
  slug: HubKey;
  eyebrow: string;
  title: string;
  metaTitle: string;
  description: string;
  intro: string[];
  services: string[];
  covers?: { title: string; items: string[] };
  related?: { title: string; services: string[] };
};

export const hubs: Record<HubKey, Hub> = {
  surgeries: {
    slug: "surgeries",
    eyebrow: "ENT surgeries",
    title: "ENT Surgeries",
    metaTitle: "ENT Surgery in Silchar",
    description: "Sinus surgery, tonsil surgery and head & neck surgery by Dr. Biswajyoti Das, ENT surgeon in Silchar. Book a consultation.",
    intro: [
      "Most ear, nose and throat problems are treated with medicines first. Surgery is considered when a problem keeps coming back, does not settle with treatment or needs a closer look.",
      "At your consultation the doctor examines you, explains whether surgery is right for you, what it involves and what to expect before and after.",
    ],
    services: ["sinus-surgery", "tonsil-surgery", "head-neck-tumour-surgery"],
  },
  endoscopy: {
    slug: "endoscopy",
    eyebrow: "Diagnostic endoscopy",
    title: "Diagnostic Endoscopy",
    metaTitle: "Nasal Endoscopy, Laryngoscopy & Otoendoscopy in Silchar",
    description: "Nasal endoscopy, laryngoscopy and otoendoscopy: camera checks of the nose, throat and ear by Dr. Biswajyoti Das, ENT specialist in Silchar.",
    intro: [
      "An endoscope is a thin tube with a small camera and light at its tip. It lets the doctor see inside the nose, throat and ear far more clearly than a regular check, on a screen you can watch too.",
      "These are short outpatient checks that help find the cause of a problem before any treatment is planned.",
    ],
    services: ["nasal-endoscopy", "laryngoscopy", "otoendoscopy"],
  },
  "allergy-clinic": {
    slug: "allergy-clinic",
    eyebrow: "Allergy clinic",
    title: "Allergy Clinic",
    metaTitle: "Allergy Clinic in Silchar",
    description: "Allergy clinic in Silchar for sneezing, runny or blocked nose and dust or seasonal allergies. Triggers are traced, then treated. Dr. Biswajyoti Das.",
    intro: [
      "Dust, damp weather, house mites and seasonal pollen can all trigger allergies of the nose. They cause sneezing, a runny or blocked nose and itchy eyes, and often get worse in certain months.",
      "The allergy clinic looks for what triggers your symptoms, then plans treatment and simple changes at home. Because allergy often goes with sinus trouble and a blocked nose, the nose is checked as a whole.",
    ],
    services: ["allergy"],
    covers: {
      title: "What the allergy clinic covers",
      items: [
        "Dust and house-mite allergy",
        "Seasonal and pollen allergy",
        "Allergic rhinitis (sneezing, runny or blocked nose)",
        "Allergy-related sinus problems and nasal blockage",
        "Allergy testing to find your triggers",
      ],
    },
    related: { title: "Often linked to allergy", services: ["sinus-surgery", "nasal-endoscopy", "snoring"] },
  },
};

/**
 * /conditions: A–Z by group, each linking to its service page. Names come from wording already used in the service copy.
 * TODO (not shown on the page): the doctor to glance at the list.
 */
export const conditionGroups = ["Ear", "Nose", "Throat & Neck", "Allergy"] as const;
export type Condition = { name: string; group: (typeof conditionGroups)[number]; service: string };

export const conditions: Condition[] = [
  { name: "Ear discharge", group: "Ear", service: "ear-diseases" },
  { name: "Ear infection", group: "Ear", service: "ear-diseases" },
  { name: "Ear pain", group: "Ear", service: "ear-diseases" },
  { name: "Ear wax", group: "Ear", service: "ear-diseases" },
  { name: "Blocked ear", group: "Ear", service: "ear-diseases" },
  { name: "Itchy or swollen ear canal", group: "Ear", service: "ear-diseases" },
  { name: "Ringing in the ears (tinnitus)", group: "Ear", service: "ear-diseases" },
  { name: "Hearing loss", group: "Ear", service: "hearing-loss" },
  { name: "Perforated eardrum", group: "Ear", service: "otoendoscopy" },
  { name: "Vertigo and dizziness", group: "Ear", service: "vertigo" },
  { name: "Blocked nose", group: "Nose", service: "sinus-surgery" },
  { name: "Deviated nasal septum", group: "Nose", service: "sinus-surgery" },
  { name: "Nasal polyps", group: "Nose", service: "sinus-surgery" },
  { name: "Sinusitis", group: "Nose", service: "sinus-surgery" },
  { name: "Nosebleeds that keep coming back", group: "Nose", service: "nasal-endoscopy" },
  { name: "Reduced sense of smell", group: "Nose", service: "nasal-endoscopy" },
  { name: "Snoring", group: "Nose", service: "snoring" },
  { name: "Mouth breathing in children", group: "Nose", service: "adenoids" },
  { name: "Enlarged adenoids", group: "Throat & Neck", service: "adenoids" },
  { name: "Tonsillitis", group: "Throat & Neck", service: "tonsil-surgery" },
  { name: "Sore throat that keeps coming back", group: "Throat & Neck", service: "tonsil-surgery" },
  { name: "Hoarse voice", group: "Throat & Neck", service: "laryngoscopy" },
  { name: "Difficulty swallowing", group: "Throat & Neck", service: "laryngoscopy" },
  { name: "Neck lump", group: "Throat & Neck", service: "head-neck-tumour-surgery" },
  { name: "Mouth ulcer that does not heal", group: "Throat & Neck", service: "head-neck-tumour-surgery" },
  { name: "Salivary gland swelling", group: "Throat & Neck", service: "head-neck-tumour-surgery" },
  { name: "Allergic rhinitis", group: "Allergy", service: "allergy" },
  { name: "Dust and mite allergy", group: "Allergy", service: "allergy" },
  { name: "Seasonal (pollen) allergy", group: "Allergy", service: "allergy" },
  { name: "Frequent sneezing", group: "Allergy", service: "allergy" },
  { name: "Itchy nose and eyes", group: "Allergy", service: "allergy" },
];

/**
 * Planned blog articles, listed on /blog as "Coming soon" until an article with the same slug is published
 * in the admin panel (see data/posts.ts).
 * TODO (not shown on the page): the doctor should review these topics; titles promise no results or cures.
 */
export type BlogTopic = "Ear" | "Nose" | "Throat" | "Allergy" | "Children";
export const upcomingPosts: { slug: string; topic: BlogTopic; title: string; excerpt: string }[] = [
  {
    slug: "blocked-ears",
    topic: "Ear",
    title: "Blocked ears: common causes and when to see an ENT doctor",
    excerpt: "Wax, colds, water and pressure changes can all make an ear feel blocked. What each one feels like, and when a check-up helps.",
  },
  {
    slug: "sinusitis-or-cold",
    topic: "Nose",
    title: "Sinusitis or a common cold? How to tell the difference",
    excerpt: "Both cause a blocked, runny nose. How long it lasts and where you feel the pressure are often the clues.",
  },
  {
    slug: "snoring-in-children",
    topic: "Children",
    title: "Snoring in children: why it's worth a check-up",
    excerpt: "Regular snoring or mouth breathing in children can be linked to tonsils or adenoids. What parents can look out for at night.",
  },
  {
    slug: "dust-allergy",
    topic: "Allergy",
    title: "Dust and seasonal allergies: understanding your triggers",
    excerpt: "Sneezing every morning or every season? How allergy triggers are found, and why knowing them makes treatment easier.",
  },
  {
    slug: "tonsillitis",
    topic: "Throat",
    title: "Tonsillitis in children and adults: what to expect at your visit",
    excerpt: "What the doctor checks during a sore-throat visit, and the questions it helps to have answers ready for.",
  },
  {
    slug: "hearing-loss-older-adults",
    topic: "Ear",
    title: "Hearing changes in older adults: signs families often miss",
    excerpt: "Turning the TV up or asking people to repeat themselves can be early signs. How a hearing check works.",
  },
];

/** Rows shown before "See All" */
export const servicesVisible = 4;

export const servicesIntro = "Treatment for common and long-standing ear, nose, throat and allergy problems, for all ages.";

/** Filter chips on /services (?type=ear …). A card shows under every chip listed in its `filters`. */
export const serviceFilters = [
  { key: "all", label: "All" },
  { key: "ear", label: "Ear" },
  { key: "nose", label: "Nose" },
  { key: "throat", label: "Throat" },
  { key: "allergy", label: "Allergy" },
  { key: "endoscopy", label: "Endoscopy" },
  { key: "surgery", label: "Surgery" },
] as const satisfies readonly { key: ServiceFilter | "all"; label: string }[];
export type ServiceFilterKey = (typeof serviceFilters)[number]["key"];


/** White FAQ band. Answers are built from the data above so facts stay in sync; also the source of the FAQPage JSON-LD. */
export type FaqItem = { id: string; q: string; a: string };

const closedDays = chamber.schedule.filter((d) => d.open === null).map((d) => d.day);
const sameDayCutoff = formatTime(`${String(booking.sameDayCutoffHour).padStart(2, "0")}:00`);
export const fullAddress = [
  site.address.hospital,
  site.address.street,
  site.address.area,
  site.address.locality,
  [site.address.region, site.address.postalCode].filter(Boolean).join(" "),
]
  .filter(Boolean)
  .join(", ");

export const faq = {
  eyebrow: "Good to know",
  titleLead: "Questions patients",
  titleAccent: "ask",
  intro: "Can't find your answer? Message us on WhatsApp and we'll help.",
  whatsappMessage: "Hello, I have a question about an appointment.",
  items: [
    {
      id: "timings",
      q: "What are the consultation timings?",
      a: `${site.name} sees patients ${allTimings || `${site.days}, ${site.hours}`}, at ${site.address.hospital}, ${site.address.area}, ${site.address.locality}.${
        closedDays.length ? ` The chamber is closed on ${closedDays.join(" and ")}s.` : ""
      }`,
    },
    {
      id: "fee",
      q: "What is the consultation fee?",
      a: chamber.feeNote
        ? `The consultation fee is ${site.fee}, ${chamber.feeNote.charAt(0).toLowerCase()}${chamber.feeNote.slice(1)}.`
        : `The consultation fee is ${site.fee}.`,
    },
    {
      id: "booking",
      q: "How do I book an appointment?",
      a: "Fill in the booking form at the top of this page and send it on WhatsApp, call us, or book online through Quickobook. Online booking has a small confirmation fee charged by the booking platform.",
    },
    {
      id: "same-day",
      q: "Can I book for the same day?",
      a: `Yes. For same-day online booking, please book before ${sameDayCutoff}. You can also call or message us on WhatsApp.`,
    },
    {
      id: "children",
      q: "Does the doctor see children?",
      a: "Yes. Dr. Das treats children, adults and senior citizens, including ear infections, tonsils, adenoids and blocked noses in children.",
    },
    {
      id: "bring",
      q: "What should I bring to my appointment?",
      a: "Please bring your old prescriptions, any test reports (hearing tests, X-ray or CT scans) and a list of the medicines you are taking now.",
    },
    {
      id: "location",
      q: "Where exactly is the chamber?",
      a: `At ${fullAddress}. Use the map above for directions.`,
    },
  ] as FaqItem[],
};

/** Directions from the visitor's location (Google Maps, new tab) */
export const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(chamber.mapsQuery)}`;

/** Accent CTA band + footer. Social links still starting with TODO are hidden (the whole "Follow" block if all are). */
export type SocialKey = "facebook" | "instagram" | "youtube" | "google";

export const footer = {
  ctaTitle: "Book your appointment today",
  ctaText: `${quickFacts.hours} · ${quickFacts.place}`,
  whatsappMessage: site.whatsappMessage,
  tagline: "ENT & Allergy Specialist in Silchar. Caring treatment for ear, nose, throat and allergy problems.",
  // edited in the admin; google = the Google Business Profile link
  social: {
    facebook: orTodo(settings.social.facebook),
    instagram: orTodo(settings.social.instagram),
    youtube: orTodo(settings.social.youtube),
    google: orTodo(settings.social.google),
  } as Record<SocialKey, string>,
  disclaimer: "Information on this website is for general awareness and is not a substitute for a medical consultation.",
  closedNote: closedDays.length ? `${closedDays.join(" & ")} closed` : "",
};

/** /privacy page. TODO (not shown on the page): review with the doctor before launch. */
export const privacy = {
  title: "Privacy Policy",
  lastUpdated: "14 November 2026", // change when the text below changes
  sections: [
    {
      heading: "What the booking form collects",
      body: [
        "The booking form on the home page asks for your name, phone number, the problem you want to see the doctor about, a preferred date and time, and an optional note.",
      ],
    },
    {
      heading: "How your details are used",
      body: [
        "Nothing you type into the form is stored on this website or sent to our server. When you tap “Book on WhatsApp”, WhatsApp opens with your details written into a message. The message is only sent if you choose to send it from WhatsApp.",
        "We use the details you send only to arrange your appointment.",
      ],
    },
    {
      heading: "Third-party services",
      body: [
        "This website links to or embeds services run by other companies: WhatsApp (messages), Google Maps (the map and directions) and Quickobook (online booking). When you use them, their own privacy policies apply.",
      ],
    },
    {
      heading: "Cookies and tracking",
      body: ["This website does not use analytics or tracking cookies."],
    },
  ],
  contactLead: "Questions about your information? Call",
};
