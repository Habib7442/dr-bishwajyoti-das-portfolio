/**
 * Site content.
 *
 * The doctor's profile, contacts, address, timings, fee, social links and portrait are edited in the
 * admin panel ("My Profile & Chamber") and stored in Sanity. `scripts/pull-content.ts` copies them into
 * data/generated/settings.json before every build; this file turns that snapshot into `site`, `about`,
 * `chamber`, `quickFacts` and `footer.social` (same shapes as before, so components don't change).
 * An empty field becomes "TODO", which the site hides or shows as a placeholder.
 *
 * Services, hub pages and conditions are in data/services.ts, articles in data/posts.ts (both from the admin).
 * Everything else below (FAQs, page headings…) is still edited here.
 */

import { formatTime } from "@/lib/chamber-hours";
import type { ContentSettings } from "@/lib/content-schema";
import type { ServiceFilter } from "./services";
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
    // article page
    backLabel: "All articles",
    updatedLabel: "Updated",
    sourcesTitle: "Sources",
    serviceLabel: "Read about",
    moreTitle: "More articles",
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

/* Services, hub pages and conditions are in data/services.ts (edited in the admin). */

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
