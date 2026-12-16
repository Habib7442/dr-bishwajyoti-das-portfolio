import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata, Viewport } from "next";
import { conditions, services, type Hub, type Service } from "@/data/services";
import { faqs } from "@/data/faqs";
import { chamber, footer, pages, quickFacts, quickFactsShort, site } from "@/data/site";
import { openingHoursSpec } from "@/lib/chamber-hours";
import type { Post } from "@/data/posts";
import { isTodo } from "@/lib/site-helpers";

/**
 * All SEO config in one place: page metadata, viewport and JSON-LD.
 * Values come from data/site.ts; TODO values are never emitted.
 *
 * Social share image: app/opengraph-image.jpg + app/twitter-image.jpg (1200×630, with .alt.txt).
 * Next.js adds those og:image / twitter:image tags automatically, so they are not repeated here.
 */

const title = `${site.name} | ${site.title} in ${site.city}`;

const description = `${site.name} is an ENT doctor in ${site.city} treating ear, nose, throat, sinus, allergy and hearing problems at ${quickFacts.place}. ${quickFactsShort.hours.replace(" · ", ", ")}. Book on WhatsApp.`;

const keywords = [
  "ENT doctor in Silchar",
  "ENT specialist Silchar",
  "allergy specialist Silchar",
  "ENT doctor Meherpur",
  "sinus doctor Silchar",
  "hearing loss treatment Silchar",
  "ear specialist Silchar",
  "throat specialist Silchar",
  "Nightingale Hospital Silchar",
  "Dr. Biswajyoti Das",
];

export const siteMetadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: title, template: `%s | ${site.name}` },
  description,
  keywords,
  applicationName: site.name,
  authors: [{ name: site.name }],
  creator: site.name,
  category: "health",
  alternates: { canonical: "/" },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: "/",
    siteName: site.name,
    title,
    description,
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
  // phone numbers are real links already; stop iOS from auto-linking other digits (fees, timings)
  formatDetection: { telephone: false, address: false, email: false },
};

// same image + alt the app/opengraph-image.jpg / twitter-image.jpg file convention serves
const shareAlt = readFileSync(join(process.cwd(), "app", "opengraph-image.alt.txt"), "utf8").trim();
const shareImage = (src: string) => ({ url: src, width: 1200, height: 630, type: "image/jpeg", alt: shareAlt });

/**
 * Metadata for a page other than home. A page that sets openGraph/twitter replaces the layout's
 * objects AND drops the file-convention share image, so both are set again here.
 */
export function pageMetadata({
  title,
  description,
  path,
  image,
  article,
}: {
  title: string;
  description: string;
  path: string;
  /** replaces the site's share image (an article's cover) */
  image?: { url: string; alt: string };
  article?: { publishedTime: string; modifiedTime: string };
}): Metadata {
  const full = `${title} | ${site.name}`;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      ...(article ? { type: "article" as const, ...article, authors: [`${site.url}/about`] } : { type: "website" as const }),
      locale: "en_IN",
      siteName: site.name,
      url: path,
      title: full,
      description,
      images: [image ?? shareImage("/opengraph-image.jpg")],
    },
    twitter: { card: "summary_large_image", title: full, description, images: [image ?? shareImage("/twitter-image.jpg")] },
  };
}

export const siteViewport: Viewport = {
  themeColor: "#13315C", // primary (navy), same as the manifest theme_color
  colorScheme: "light",
};

/* ---------------- JSON-LD (local SEO) ---------------- */

const clean = <T extends Record<string, unknown>>(o: T) =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && !(typeof v === "string" && isTodo(v)))) as T;

const telephone = isTodo(site.phone) ? undefined : site.phone.replace(/\s/g, "");

const address = {
  "@type": "PostalAddress",
  streetAddress: [site.address.hospital, site.address.street, site.address.area].filter(Boolean).join(", "),
  addressLocality: site.address.locality,
  addressRegion: site.address.region || undefined,
  postalCode: site.address.postalCode || undefined,
  addressCountry: site.address.country,
};

// generated from the chamber schedule (grouped days, closed days omitted)
const openingHoursSpecification = openingHoursSpec(chamber.schedule);

const ids = {
  physician: `${site.url}/#physician`,
  clinic: `${site.url}/#clinic`,
  website: `${site.url}/#website`,
  faq: `${site.url}/#faq`,
};

// same strings the FAQ section shows, so markup always matches visible content; TODO answers are skipped
const faqEntities = faqs
  .filter((f) => !/TODO/i.test(f.q) && !/TODO/i.test(f.a))
  .map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } }));

export function buildJsonLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      clean({
        "@type": "Physician",
        "@id": ids.physician,
        name: site.name,
        description,
        url: site.url,
        image: `${site.url}/opengraph-image.jpg`,
        logo: `${site.url}/icons/android-chrome-512x512.png`,
        medicalSpecialty: "Otolaryngologic",
        knowsAbout: services.map((s) => s.title),
        telephone,
        priceRange: site.fee,
        currenciesAccepted: "INR",
        address,
        openingHoursSpecification,
        areaServed: { "@type": "City", name: "Silchar" },
        location: { "@id": ids.clinic },
        sameAs: [site.onlineBooking, ...Object.values(footer.social).filter((v) => !isTodo(v))],
      }),
      clean({
        "@type": "MedicalClinic",
        "@id": ids.clinic,
        name: `${site.name}, ENT & Allergy Chamber (${site.address.hospital})`,
        url: site.url,
        image: `${site.url}/opengraph-image.jpg`,
        telephone,
        priceRange: site.fee,
        address,
        openingHoursSpecification,
        hasMap: site.mapLink,
        medicalSpecialty: "Otolaryngologic",
        employee: { "@id": ids.physician },
      }),
      {
        "@type": "WebSite",
        "@id": ids.website,
        url: site.url,
        name: site.name,
        inLanguage: "en-IN",
        publisher: { "@id": ids.physician },
      },
    ],
  };
}

/** FAQPage: only on the home page, the one page that shows the FAQ (markup must match visible content) */
export function buildFaqJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "@id": ids.faq,
    inLanguage: "en-IN",
    about: { "@id": ids.physician },
    mainEntity: faqEntities,
  };
}

/** Serialize for <script type="application/ld+json">, escaping "<" as the Next.js JSON-LD guide recommends */
export const jsonLdString = (data: object = buildJsonLd()) => JSON.stringify(data).replace(/</g, "\\u003c");

type Crumb = { name: string; path: string };
type About = { "@type": "MedicalCondition" | "MedicalProcedure"; name: string };

const breadcrumbs = (crumbs: Crumb[]) => ({
  "@type": "BreadcrumbList",
  itemListElement: [{ name: "Home", path: "" }, ...crumbs].map((c, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: c.name,
    item: `${site.url}${c.path}`,
  })),
});

/** BreadcrumbList (Home › …crumbs) + MedicalWebPage authored by the physician. Paths start with "/". */
function buildPageJsonLd({ crumbs, name, description, about }: { crumbs: Crumb[]; name: string; description: string; about: About | About[] }) {
  const url = `${site.url}${crumbs[crumbs.length - 1].path}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      breadcrumbs(crumbs),
      {
        "@type": "MedicalWebPage",
        "@id": `${url}#webpage`,
        url,
        name,
        description,
        inLanguage: "en-IN",
        isPartOf: { "@id": ids.website },
        author: { "@id": ids.physician },
        about,
      },
    ],
  };
}

const aboutService = (s: Service): About => ({ "@type": s.kind === "procedure" ? "MedicalProcedure" : "MedicalCondition", name: s.title });

/** /services/<slug> */
export function buildServiceJsonLd(s: Service) {
  return buildPageJsonLd({
    crumbs: [
      { name: "Services", path: "/services" },
      { name: s.title, path: `/services/${s.slug}` },
    ],
    name: `${s.title} in ${site.city}`,
    description: s.short,
    about: aboutService(s),
  });
}

/** /surgeries, /endoscopy, /allergy-clinic: about = the services the page lists */
export function buildHubJsonLd(hub: Hub) {
  const slugs = [...hub.services, ...(hub.related?.services ?? [])];
  return buildPageJsonLd({
    crumbs: [
      { name: "Services", path: "/services" },
      { name: hub.title, path: `/${hub.slug}` },
    ],
    name: hub.metaTitle,
    description: hub.description,
    about: services.filter((s) => slugs.includes(s.slug)).map(aboutService),
  });
}

/** /blog/<slug>: written by the physician, who approves every article in the admin before it can be published */
export function buildPostJsonLd(p: Post) {
  const url = `${site.url}/blog/${p.slug}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      breadcrumbs([
        { name: pages.blog.heading, path: "/blog" },
        { name: p.title, path: `/blog/${p.slug}` },
      ]),
      {
        "@type": "BlogPosting",
        "@id": `${url}#article`,
        url,
        mainEntityOfPage: url,
        headline: p.title,
        description: p.excerpt,
        image: p.cover?.url ?? `${site.url}/opengraph-image.jpg`,
        datePublished: p.publishedAt,
        dateModified: p.contentUpdatedAt,
        articleSection: p.topic,
        inLanguage: "en-IN",
        isPartOf: { "@id": ids.website },
        author: { "@type": "Person", "@id": `${site.url}/about#person`, name: site.name, jobTitle: site.title, url: `${site.url}/about` },
        publisher: { "@id": ids.physician },
      },
    ],
  };
}

/** /conditions: about = every condition listed */
export function buildConditionsJsonLd() {
  return buildPageJsonLd({
    crumbs: [
      { name: "Services", path: "/services" },
      { name: pages.conditions.heading, path: "/conditions" },
    ],
    name: pages.conditions.title,
    description: pages.conditions.description,
    about: conditions.map((c) => ({ "@type": "MedicalCondition", name: c.name })),
  });
}
