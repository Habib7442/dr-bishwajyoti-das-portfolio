# Hub pages: ENT Surgeries, Diagnostic Endoscopy, Allergy Clinic, Conditions Treated

## Goal

Add four pages from the doctor's own list of requirements:

| Page | URL | Shows |
|---|---|---|
| ENT Surgeries | `/surgeries` | intro + cards for Sinus, Tonsil, Head & Neck |
| Diagnostic Endoscopy | `/endoscopy` | intro + cards for Nasal Endoscopy, Laryngoscopy, Otoendoscopy |
| Allergy Clinic | `/allergy-clinic` | intro + what the clinic covers + related cards |
| Conditions Treated | `/conditions` | A–Z conditions grouped by Ear / Nose / Throat & Neck / Allergy, each linking to its service page |

Today, "Surgery" and "Endoscopy" exist only as filter chips on `/services`. A filter is not a page Google can rank. These pages target searches like "ENT surgery Silchar", "nasal endoscopy Silchar", "allergy clinic Silchar" and "ear discharge doctor Silchar". All of them reuse existing components and data.

## Scope change (flag)

AGENTS.md §1 lists the allowed pages, and these four are new. The doctor asked for them ("ENT Surgeries", "Diagnostic Endoscopy Services", "Allergy Clinic", "Conditions Treated"). AGENTS.md §1 item 15 and the "no extra pages" list get the four routes.

## Docs read

- `AGENTS.md`: §1, §3 (contrast), §4 (content), §10 (SEO)
- `DESIGN.md` §2 (navy + sky tokens, contrast)
- `prompts/service-pages.md` (the service data these pages reuse)
- Before coding: `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/01-metadata/sitemap.md` and `01-app/02-guides/json-ld.md`

## Existing code inspected

- `app/services/page.tsx`:
  - the page header pattern (eyebrow with a line, h1, intro)
  - `ServicesGrid` inside `Suspense` with `ServicesFilterable`
  - `WhoWeHelp` and `Cta` below
- `components/sections/ServicesExplorer.tsx`:
  - `ServicesGrid` always renders the filter chips, then the cards
  - a help card fills the last row
  - it is a client component
- `app/services/loading.tsx`: `ServicesSkeleton`
- `data/site.ts`:
  - `services` (12, with `filters`, `kind`, `signs`)
  - `pages`
  - `serviceFilters`
- `lib/seo.ts`: `pageMetadata`, and `buildServiceJsonLd` (BreadcrumbList + MedicalWebPage)
- `app/sitemap.ts`
- `components/sections/Footer.tsx`: the Quick links and Treatments columns

## Decisions and assumptions (correct me before approving)

1. **Data.** A new `hubs` object in `data/site.ts` holds one entry per hub page:
   - `slug`
   - `eyebrow`
   - `title` (the h1)
   - `metaTitle` (e.g. "ENT Surgery in Silchar")
   - `description` (at most 155 characters)
   - `intro` (2 short paragraphs)
   - `services` (an explicit list of service slugs, in display order)

   Using an explicit list instead of the filter tag lets the Allergy Clinic show related services too.
2. **Which services each hub shows:**
   - Surgeries: `sinus-surgery`, `tonsil-surgery`, `head-neck-tumour-surgery`
   - Endoscopy: `nasal-endoscopy`, `laryngoscopy`, `otoendoscopy`
   - Allergy Clinic: `allergy`, then `sinus-surgery`, `nasal-endoscopy` and `snoring`, under a smaller "Often linked to allergy" heading. Allergy commonly comes with sinus trouble and a blocked nose, and the intro says so plainly.
3. **Allergy Clinic: extra content.** A "What the allergy clinic covers" list: dust and mite allergy, seasonal and pollen allergy, allergic rhinitis, allergy-related sinus and nose blockage, and allergy testing to find triggers. Allergy testing is already on the site ("the cause is traced through testing"), so it adds no new claim.
4. **Cards.** `ServicesGrid` gets a `showFilters` prop (default `true`). Hub pages pass `false`, so they show cards plus the help card with no chips. The hub pages render the grid directly with no `Suspense` and no URL filter, which keeps them fully static.
5. **Conditions data.** A new `conditions` array in `data/site.ts` holds about 25 entries of `{ name, group, service }`. Every condition comes from wording already used in the service copy (for example "Ear discharge" → `ear-diseases`, "Nasal polyps" → `sinus-surgery`, "Hoarse voice" → `laryngoscopy`, "Neck lump" → `head-neck-tumour-surgery`), so nothing new is claimed.
   - The groups are Ear, Nose, Throat & Neck and Allergy, sorted A–Z inside each group.
   - The doctor should glance at the list before launch.
6. **Conditions page layout:**
   - the page header (same pattern as `/services`), then a short intro
   - a 4-column grid at `lg` (2 at `md`, 1 on mobile), one column per group
   - each column has an `h2` with the group name and a list of links ("Ear discharge →")
   - then `Cta`
7. **Linking:**
   - `/services` gets a row of 4 pill links under its intro: "ENT Surgeries · Diagnostic Endoscopy · Allergy Clinic · Conditions Treated".
   - Each hub page's breadcrumb trail is Home › Services › Hub.
   - The footer "Quick links" column gets "Conditions Treated".
   - Navbar: no change (no room).
8. **SEO:**
   - `pageMetadata` for each page.
   - JSON-LD: BreadcrumbList + `MedicalWebPage`. Hub pages add `about` set to the listed services as `MedicalProcedure` / `MedicalCondition`, and `/conditions` lists the conditions as `MedicalCondition`. `buildServiceJsonLd` is generalized into a small `buildPageJsonLd` helper, and the service pages keep the same output.
   - The sitemap gets the 4 URLs at priority 0.7.
9. **Loading states:** each new route gets a `loading.tsx`. The hub pages use `ServicesSkeleton` (it is a card grid), and `/conditions` uses `PageLoader`.
10. **Not in this task:** navbar changes, new images, pre-op and post-op instructions, and patient education.

## Files likely to change

- new: `app/surgeries/page.tsx`, `app/endoscopy/page.tsx`, `app/allergy-clinic/page.tsx`, `app/conditions/page.tsx`, plus a `loading.tsx` for each
- new: `components/sections/ServiceHub.tsx` (a server component shared by the 3 hub pages: header, intro, grid, optional "covers" list and secondary grid)
- `data/site.ts`: `hubs`, `conditions`, `pages.conditions`, and footer quick links
- `components/sections/ServicesExplorer.tsx`: `showFilters` prop
- `app/services/page.tsx`: the hub links row
- `components/sections/Footer.tsx`: the Conditions link (only if quick links are not already data-driven)
- `lib/seo.ts`: `buildPageJsonLd`
- `app/sitemap.ts`
- `AGENTS.md` §1: the new routes

## Implementation requirements

- All copy lives in `data/site.ts`. No claims ("cure", "painless", "guarantee", "100%", "permanent", "success rate"), and no statement of where surgery is performed.
- Page header: copied from `/services` (`bg-base pt-36`, eyebrow with a 24px line, h1 `font-heading text-[clamp(2.5rem,6vw,4.5rem)]`, intro `max-w-[46ch] text-[15px] leading-[1.65] text-ink/75`). Intro paragraphs `mt-4`.
- Hub link pills on `/services`: `h-11 rounded-full border border-primary/20 px-6 text-[13px] font-medium text-primary`, hover `bg-primary/5`, `gap-3`, `mt-8`. They are links, not buttons.
- "What the allergy clinic covers": the same sky-dot list as the service pages (the dot is decorative on a light background, never text), `mt-16`.
- "Often linked to allergy": an `h2` at `text-[clamp(1.75rem,3.5vw,2.5rem)]`, `mt-24`, then the grid without the help card (only one help card per page).
- Conditions columns: `h2` `font-heading text-2xl text-primary`, link list `mt-4 grid gap-3 text-[15px] text-ink/80 hover:text-primary`, each with a 44px tap height.
- Colors only from tokens. Spacing only from the scale. Server components only; the only client code is the existing `ServicesGrid`.
- JSON-LD is generated from data, with `<` escaped.

## Accessibility requirements

- One h1 per page. Group and section headings are h2, and card titles keep their current level (they are h2 in `ServicesGrid`; on hub pages they become h3 through a `cardHeading` prop, so the outline stays correct under the hub's h2s).
- The hub links row is a `nav` with `aria-label="Service categories"`.
- Every link has visible text and a visible focus ring. Tab order follows the visual order.
- No sky-coloured text on light backgrounds (DESIGN.md §2).

## Acceptance criteria

- `/surgeries` shows 3 cards, `/endoscopy` shows 3, and `/allergy-clinic` shows Allergy, the "covers" list, then 3 related cards. Each page has one help card.
- `/conditions` lists every condition under its group, A–Z, and each link opens the right service page.
- `/services` shows the 4 hub links, and the footer shows "Conditions Treated".
- Every new page has its own title, description, canonical URL and BreadcrumbList + MedicalWebPage JSON-LD.
- `/sitemap.xml` includes the 4 new URLs.
- The service pages' JSON-LD is unchanged in content after the helper refactor.
- No horizontal scroll at 375px, and the layout holds at 768 / 1280 / 1536.

## Checks to run

- `npx tsc --noEmit`
- `npm run lint`
- `npm run build`: the route list shows `/surgeries`, `/endoscopy`, `/allergy-clinic`, `/conditions` as static (○)
- Banned-words grep on the new copy in `data/site.ts`
- `npm run dev`, then check the manual steps

## Manual test steps

1. On `/services`, click each of the 4 hub links.
2. On `/surgeries` and `/endoscopy`, count 3 cards each. Confirm there are no filter chips and that the help card is last.
3. On `/allergy-clinic`, check the intro, the "covers" list, the Allergy card, the "Often linked to allergy" heading and its 3 cards.
4. On `/conditions`, click 5 random conditions and confirm each opens the right service page.
5. Tab through each page: the focus ring is visible and the order is logical.
6. View Source on `/surgeries` and paste the JSON-LD into validator.schema.org: it shows no errors.
7. Open `/sitemap.xml` and find the 4 new URLs.
8. In DevTools device mode at 375px, confirm there is no sideways scroll. Check 768 and 1280.
