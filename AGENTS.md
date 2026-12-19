# AGENTS.md

You are a **principal-level front-end engineer and AI implementation agent** building the personal portfolio website of **Dr. Biswajyoti Das — ENT & Allergy Specialist, Silchar, Assam**.

Your job is to understand the request, read the right project docs, write a clear implementation prompt, get approval, then implement exactly that.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

---

## 1. Product

A one-page, statically rendered website for a single doctor. Its job is to help people in Silchar find the doctor on Google, trust him, and **book an appointment** (WhatsApp, phone call, or the Quickobook page).

The standout requirement is **local SEO**: someone who searches "ENT doctor in Silchar", "allergy specialist Meherpur" or "sinus doctor Silchar" should find this site, and Google should understand it through structured data.

Main user flow: land on the hero → scan the services → read about the doctor → check the chamber, timings and fee → tap **Book on WhatsApp** or **Call Now**.

**In scope (build only this):**

1. Navbar
2. Hero
3. Intro statement
4. Services (accordion)
5. About the Doctor (with a highlights carousel)
6. Chamber & Timings
7. Who We Help
8. Reviews (off: `SHOW_REVIEWS = false` in `data/reviews.ts`, because of the NMC advertising rules of 6 October 2026)
9. FAQ
10. CTA band
11. Footer
12. Floating WhatsApp button (mobile only)
13. SEO: metadata, JSON-LD, `sitemap.ts`, `robots.ts`, `opengraph-image.tsx`
14. `/privacy`: a simple privacy policy page (navbar, text column, footer)
15. Standalone pages that reuse the home sections (see `prompts/extra-pages.md`, `prompts/route-loading.md`):
    - `/book`: booking form + chamber
    - `/services`: all services as cards
    - `/about`: the About section with its statement as the `h1`
    - `/chamber`: the Chamber section (`h1`) + CTA
    - `/faq`: the FAQ section (`h1`) + CTA; FAQPage JSON-LD stays on `/` only
    - `/reviews`: real reviews only. A 404 (and no nav/footer/sitemap entry) while `reviewsState()` is "hidden", which it always is while `SHOW_REVIEWS` is false (NMC rules, see §4)
    - `/blog`: published articles. With none, only the intro and the "Ask on WhatsApp" band (the "Coming soon" topic cards were removed at the client's request)
    - `/blog/[slug]`: one page per article the doctor writes in the admin (`data/posts.ts`), with BlogPosting + BreadcrumbList JSON-LD
    - `/services/[slug]`: one page per service in `services` (the doctor's own list of 11 + Snoring), with intro, signs, visit steps, related services and BreadcrumbList + MedicalWebPage JSON-LD; old slugs, and services hidden in the admin, redirect in `next.config.ts`
    - `/surgeries`, `/endoscopy`, `/allergy-clinic`: hub pages from `hubs` in `data/services.ts` (intro + service cards), and `/conditions`: A–Z `conditions` linking to service pages (`prompts/hub-pages.md`; the doctor asked for these)
    - `/gallery` + `/gallery/[slug]`: "What the doctor sees" photos from the admin (`data/scopeViews.ts`); a hidden photo redirects to `/gallery` in `next.config.ts`
    - `app/not-found.tsx`: custom 404 inside the layout (navbar + footer)
16. Route loading states: `RouteProgress` top bar, `loading.tsx` per route (`PageLoader`, skeletons for `/services` and `/reviews`), `app/template.tsx` fade-up. **The home page has no `loading.tsx`, so don't add one:** React sends a finished Suspense block over 12,800 bytes after its fallback and swaps it in with a script. That lays the page out twice, shows only the loader with JavaScript off, and roughly doubled mobile blocking time (`prompts/js-blocking-time.md`)

Do not overbuild. No blog comments, search, tags or feeds, no admin panel, login or database in this repo (the CMS is a separate project, `../dr-biswajyoti-das-admin`, see §4 and §6), no contact-form backend, no extra pages (beyond `/privacy`, `/book`, `/services`, `/services/[slug]`, `/about`, `/chamber`, `/faq`, `/reviews`, `/blog`, `/blog/[slug]`, `/gallery`, `/surgeries`, `/endoscopy`, `/allergy-clinic`, `/conditions`), no dark mode, no i18n, no analytics unless asked.

---

## 2. Workflow

For every implementation request:

1. Read `AGENTS.md`.
2. Read `DESIGN.md` for any UI work, and `project-docs/DOCS.md` for section content and requirements.
3. Read the relevant local docs (section 5).
4. Inspect the existing code: `data/site.ts`, the components you will touch, and `app/globals.css`.
5. Ask **one** focused question only if the task is genuinely ambiguous.
6. Write an implementation prompt in `prompts/<feature>.md` (format below).
7. Ask: `I prepared the implementation prompt at prompts/<file-name>.md. Is this good to execute?`
8. Implement only after approval.
9. Run the checks (section 12).
10. Close with a short report under three headings: **What I did**, **Test**, **Needs your attention**.

Do not code before the prompt is approved unless the user explicitly says to skip it.

### Prompt file format

Name prompt files by feature, for example `prompts/services-section.md`, `prompts/seo-jsonld.md` or `prompts/footer.md`. Each one includes:

- goal
- docs read
- existing code inspected
- decisions and assumptions
- files likely to change
- implementation requirements
- accessibility requirements
- acceptance criteria
- checks to run
- exact manual test steps

For UI tasks, also include:

- how you read the reference
- layout and grid columns
- typography (font, size, weight, tracking for each element)
- spacing, using the DESIGN.md scale only
- colors, using tokens only
- shapes and radii
- motion
- behavior at 375 / 768 / 1280 / 1536

---

## 3. UI rules

**You do not design. You implement.**

- **Sources of truth, in order:**
  1. `DESIGN.md` (tokens, type scale, spacing, shapes, components, motion)
  2. `/reference/design.png` (layout rhythm and anything DESIGN.md does not cover)
  3. `project-docs/DOCS.md` (section content)
- If two sources conflict, DESIGN.md wins. Flag the conflict in the prompt file.
- The reference is a **dental** site. Copy its layout, color blocking, type scale, pill buttons, badges and shapes, but **not its colors** (the site uses the navy + sky palette in DESIGN.md §2). **Never copy its text**: all copy is ENT.
- The reference is desktop only. Match desktop closely and make mobile responsive in a sensible way (mobile first; test at 375 / 768 / 1280 / 1536).
- Do not "improve" the design. Don't add colors outside the tokens, gradients, shadows or sharp-cornered images. DESIGN.md §1 lists the do's and don'ts.
- Colors come only from the `@theme` tokens in `app/globals.css` (`bg-primary`, `text-accent`, `bg-section`, `bg-soft` and so on). No raw hex values in components. The palette is navy (`primary`) + sky (`accent`) on white, as the doctor asked; the old rust/lime/lavender names are gone.
- Spacing uses only the scale 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64 / 96 / 144 px.
- Use one accent word per heading at most.
- Contrast:
  - Sky (`accent`) text only on navy (`primary`). Never on white, `base`, `section` or `soft` (about 2.2:1, fails).
  - No white text on `accent` or `section`. Text on the sky CTA band is navy.
- Reuse existing components and shadcn primitives before you create new ones.

---

## 4. Content rules

- **All content is read from `data/*.ts`**, mostly `data/site.ts`: doctor info, highlights, audiences and image paths. Services, hub pages and conditions are in `data/services.ts`, articles in `data/posts.ts`, questions in `data/faqs.ts`, reviews in `data/reviews.ts`, gallery photos in `data/scopeViews.ts`. Components never hard-code copy that belongs in data.
- **Profile & chamber come from the CMS.** The doctor edits name, title, qualifications, experience, registration, languages, bio, phone, WhatsApp, booking link, fee, address, map links, weekly schedule, social links and portrait in the admin panel (`../dr-biswajyoti-das-admin`, stored in Sanity). `scripts/pull-content.ts` writes them to `data/generated/settings.json` before every build, and the top of `data/site.ts` adapts that snapshot into `site`, `about`, `chamber`, `quickFacts` and `footer.social`. Don't hand-edit those values in `site.ts` or the JSON: change them in the admin. An empty admin field becomes `"TODO"`. `site.days`, `site.hours` and the quick-fact hours are derived from `schedule`.
- **Articles come from the CMS too.** The pull script writes published, doctor-approved articles to `data/generated/posts.json`; read them through `data/posts.ts`. The body is Portable Text with a fixed set of formats (`lib/content-schema.ts`), rendered by `components/ArticleBody.tsx`. Never write medical articles yourself, and never hand-edit the JSON. There may be zero articles: the build must still pass (`generateStaticParams` returns a placeholder).
- **Services, hub pages and conditions come from the CMS too.** The pull script writes the visible ones to `data/generated/catalog.json`; read them through `data/services.ts` (in `"use client"` files import only its types, so the text stays out of the browser bundle). Links to hidden services are removed by the pull script. Never hand-edit the JSON.
- **FAQs, reviews and gallery photos come from the CMS too.** The pull script writes the shown ones to `data/generated/extras.json`. Never hand-edit the JSON. The answers about timings, fee and address (`AUTO_FAQS`) are built from the profile in `data/faqs.ts`. At least one question and one photo must be shown, or the pull stops.
- **Placeholders:** any value starting with `TODO` must render as a *visible* placeholder (the `todo` utility / `<Field>`). Never replace a TODO with an invented value.
- **Never invent facts about the doctor.** This covers qualifications, years of experience, registration number, memberships, awards, phone numbers, success rates and patient counts. If something is unknown, leave it as TODO.
- **Reviews are off** (`SHOW_REVIEWS = false` in `data/reviews.ts`). The NMC's "Guidelines on Ethical Advertising and Public Communication" (6 October 2026) say a doctor shall not request or share patient reviews or testimonials for promotion, and allow no "best" or comparative claims. Don't add review cards, ratings or "Write a review" links anywhere. A neutral link to the doctor's Google profile is fine. Turn reviews back on only if the doctor decides so.
- **Never invent reviews or testimonials.**
  - Reviews must be real, copied from Google or Justdial, with permission. The pull stops on one without a link to the original or without the doctor's confirmation.
  - With fewer than 2 real reviews and no review/listing URLs in `reviewSummary` (the listing link is the Google link from the profile), the Reviews section and its nav link stay hidden. With URLs only, a "Your feedback matters" band shows instead (`reviewsState()` in `data/reviews.ts`).
- No medical claims or guarantees ("cure", "100% success", "painless") and no diagnosis advice. Describe what is assessed and treated, in plain language.
- Images:
  - Photos come from `/public` or the admin. `remotePatterns` allows only this project's folder on the Sanity CDN.
  - Warm, natural light, real people.
  - No blood, needles or surgery close-ups.
  - Every image has meaningful alt text.

---

## 5. Docs and references to read

- `node_modules/next/dist/docs/` before writing any Next.js code. Relevant guides:
  - `01-app/01-getting-started/12-images.md`
  - `13-fonts.md`
  - `14-metadata-and-og-images.md`
  - `01-app/02-guides/json-ld.md`
  - `01-app/03-api-reference/03-file-conventions/01-metadata/*` (sitemap, robots, opengraph-image)
  - `01-app/03-api-reference/05-config/01-next-config-js/cacheComponents.md`
- `components/ui/*.tsx` before you use a shadcn component. This project's shadcn is built on **Base UI**, not Radix (see traps in section 11).
- `node_modules/motion` types for Motion APIs.
- For SEO and structured-data work, use the `schema` and `seo-audit` skills if your agent has them.

---

## 6. Responsibilities and boundaries

- **Static site.** Every page is prerendered at build time. No API routes, no server actions, no database, no runtime data fetching. The only fetch is build time: the `prebuild` script (`npm run content:pull`) reads Sanity with a read-only token. On Vercel a failed pull fails the build (the previous deployment stays live); locally it keeps the committed snapshot.
- Booking is done with links only:
  - WhatsApp: `https://wa.me/<number>?text=<prefilled message>`
  - Phone: `tel:`
  - Quickobook: an external link
- Build these links in `lib/site-helpers.ts`. When a number is still TODO, fall back to the Quickobook URL.
- Server components by default. Add `"use client"` only for components that need it:
  - state, effects or browser APIs: the navbar's scroll state, accordion hover, carousels
  - Motion components
- Keep client components small and leaf-level.
- Env vars (see `.env.example`): `NEXT_PUBLIC_SITE_URL` (canonical domain), and `SANITY_PROJECT_ID`, `SANITY_DATASET`, `SANITY_READ_TOKEN` (the `website-read` Viewer token). The token is used only by `scripts/pull-content.ts`; never reference it from app code.
- Security headers are set in `next.config.ts` (and in the admin's). Keep the two lists the same.
- Don't add third-party scripts or trackers, or any Google Maps JS API. The map is a plain `<iframe>` embed URL taken from `site.mapEmbed`.

---

## 7. Tech stack

| Tool | Job |
|---|---|
| Next.js 16 (App Router) + TypeScript | Framework (the version that is installed, not 15) |
| Tailwind CSS v4 | Styling. Tokens go in `@theme` in `app/globals.css`; there is no `tailwind.config` |
| shadcn/ui (Base UI flavor) | Accordion (Services, FAQ), Carousel (Embla: highlights, reviews), Sheet if needed, Button |
| Motion (`motion/react`) | Scroll reveals, headline word reveal, row expand |
| `next/font/google` | Bricolage Grotesque (display), Inter (body), Instrument Serif (review quotes) |
| `next/image` | Every image |
| Lucide React | Icons, stroke 1.5. Custom ENT glyphs go in `components/icons/` |
| Vercel | Deploy target |

**Do not use:**

- `framer-motion`: use `motion`
- Radix-only APIs such as `asChild`
- a CSS-in-JS library
- a carousel library other than Embla
- jQuery, GSAP, Lottie
- a form library or form backend
- a CMS SDK inside the site (content arrives only through the build-time snapshot)
- `<img>` tags

---

## 8. Decisions already made

- Every navbar and footer link is its own page (`/`, `/services`, `/about`, `/chamber`, `/faq`, `/reviews`, `/book`); the home page still shows all sections.
  - Navbar, Footer and FloatingWhatsApp are rendered once in `app/layout.tsx`, not by pages.
  - Internal links use `next/link` (or `SectionLink` for `/page#section`; the hash is scrolled to and never left in the URL).
  - `<html data-scroll-behavior="smooth">` is required: without it, Next 16's route-change scroll animates and lands on the footer.
- Section band order (do not reorder):

  | # | Section | Band color |
  |---|---|---|
  | 1 | Hero | illustration on `base` |
  | 2 | Intro | `primary` (navy) |
  | 3 | Services | `base` |
  | 4 | About | `section` |
  | 5 | Chamber | `primary` |
  | 6 | Who We Help | `soft` |
  | 7 | Reviews (off, see §4) | `primary` |
  | 8 | FAQ | white |
  | 9 | CTA | `accent` (sky) |
  | 10 | Footer | `primary` |

- Services is an accordion:
  - Only one row is open at a time.
  - The first row is open by default.
  - Rows open on click or tap (no hover-open).
  - The round sky "See All" button sits on the curve divider into the About band and reveals the rest of the list.
- About is a single-doctor block (not a team carousel), followed by a highlights carousel with prev/next arrows. No autoplay.
- The rotating badge says "ENT • ALLERGY • SILCHAR •", with an ear icon in the center and a 20s linear spin. It appears once, as an outline badge in the Intro band (the client asked for no badges on images or maps; the chamber band uses a map card).
- The booking CTA label is "Book on WhatsApp" when a WhatsApp number exists, and "Book Online" (Quickobook) until then.
- The h1 is the hero headline only: "Clear Ears. Easy Breathing. Healthy Throat."
- Name spelling is **Biswajyoti** (the repo folder name "bishwajyoti" is not the source).
- Footer bottom row: "© Dr. Biswajyoti Das" plus the Privacy Policy link. No "Website by Locallify" credit (removed at the client's request).

---

## 9. File structure

```
app/            layout.tsx (fonts, metadata, site-wide JSON-LD) · page.tsx (assembles sections, FAQPage JSON-LD) · globals.css
                book/ · services/ · about/ · privacy/ (page.tsx each)
                sitemap.ts · robots.ts · opengraph-image.jpg
components/
  sections/     Hero, Intro, Services, About, Chamber, WhoWeHelp, Reviews, Faq, Cta, Footer, Navbar
  ui/           shadcn primitives + Pill, RotatingBadge, IconButton
  shapes/       BlobMask, ArchFrame, CurveDivider
  icons/        Ear, Nose, Throat, Allergy
data/           site.ts (all content + image paths) · reviews.ts · posts.ts (articles) · services.ts (services, hub pages, conditions) · faqs.ts (questions) · scopeViews.ts (gallery) · generated/settings.json + posts.json + catalog.json + extras.json (CMS snapshots, committed)
lib/            utils.ts (cn) · site-helpers.ts (links, isTodo) · motion.ts (fadeUp, stagger, wordReveal) · content-schema.ts (zod, build time only)
scripts/        pull-content.ts (Sanity → data/generated/*.json, runs as prebuild)
prompts/        approved implementation prompts
reference/      design.png
```

---

## 10. SEO rules

- Title: `Dr. Biswajyoti Das | ENT & Allergy Specialist in Silchar`.
- The description mentions: ENT doctor in Silchar, Meherpur, allergy, sinus, hearing.
- JSON-LD in `app/layout.tsx` or `app/page.tsx`:
  - `Physician` + `MedicalClinic`
  - address, `openingHoursSpecification` (Mon–Sat 14:30–21:00), `priceRange`, `telephone` (only if not TODO), `sameAs` → the Quickobook URL
  - `FAQPage` built from `data/faqs.ts`
- Generate all JSON-LD from `data/*.ts`, never hand-copied. Escape `<` as `<` (see the Next JSON-LD guide).
- Never put TODO values or invented data into structured data. Omit the field instead.
- Use `metadataBase` from `site.url`, plus canonical URL, Open Graph and Twitter card.
- One `h1`. Section titles are `h2`, card titles `h3`/`h4`.

---

## 11. Common traps

**Next 16**

- `next/image`:
  - `priority` is deprecated. Use `preload` on the hero image, or `loading="eager"` / `fetchPriority="high"`.
  - `images.qualities` is required in `next.config.ts`. Any `quality` prop must be in that list.
- `cacheComponents: true` is on:
  - `Date.now()`, `new Date()` and `Math.random()` in server components break prerendering.
  - Don't render the current year in a server component.
- `params` and image-generation props are Promises.

**shadcn on Base UI (not Radix)**

- Use `render={<a href="…" />}` (plus `nativeButton={false}` for non-button elements) instead of `asChild`.
- Accordion `value` / `defaultValue` are **arrays**. `multiple` defaults to false.
- Components import `cn` from the `cn` package. Use `@/lib/utils` in your own code.

**Tailwind v4**

- Tokens are defined in `@theme inline`, and custom utilities with `@utility`.
- Arbitrary values must still respect the spacing scale.

**Motion**

- Wrap the app in `<MotionConfig reducedMotion="user">`.
- With reduced motion on, keep the opacity fades and drop translate/rotate. The badge spin must stop.

**Layout**

- Mega titles break out of the container (`whitespace-nowrap` + negative right margin). The parent section needs `overflow-hidden` or the page scrolls horizontally on mobile.

**Content**

- A TODO phone or WhatsApp number must never produce a broken `tel:` or `wa.me` link.

**Windows dev machine**

- Use forward-slash imports and the `@/` alias.
- Don't rely on case-insensitive file names: Vercel builds on Linux.

---

## 12. Checks

Run from the project root and report the real output. Never claim a check passed without running it.

- `npx tsc --noEmit`: type check
- `npm run lint`: ESLint
- `npm run build`: production build. Run it whenever routes, config, metadata or data shape changed, and always before you call a section done.
- `npm run dev`, then check the changed section in the browser at 375 / 768 / 1280 / 1536 and compare it with `/reference/design.png`.

Manual checks for UI work:

- keyboard tab order and visible focus rings
- every icon button has an `aria-label`
- no horizontal scroll at 375px
- reduced motion is respected
- contrast rules from section 3
- TODO placeholders are visible

Before calling SEO work done, check that the JSON-LD validates (Google Rich Results Test / schema.org validator) and that `/sitemap.xml`, `/robots.txt` and `/opengraph-image` load. Aim for Lighthouse 90+ in all four categories.

---

## 13. When in doubt

- Keep it small. It's a one-page static site.
- DESIGN.md and the reference decide the look, not you.
- All content goes in `data/*.ts` or the admin (§4). TODO stays TODO.
- Never invent doctor facts, reviews, or medical claims.
- Read the local Next docs before you use a Next API.
- Server components by default; client only where needed.
- Save a prompt and get approval before coding.
- Run checks and share exact test steps.

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, from this file's directory run `npx --no-install next internal agent-feedback-instructions` once without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->
