# Service pages: the client's 11 services

## Goal

Give each service the client listed its own SEO-friendly page under `/services/<slug>`:

1. Nasal Endoscopy
2. Laryngoscopy
3. Otoendoscopy
4. Sinus Surgery
5. Tonsil Surgery
6. Adenoid Treatment
7. Ear Diseases
8. Allergy and Allergic Rhinitis
9. Vertigo
10. Hearing Problems
11. Head and Neck Tumour Surgery

**The list comes from the doctor himself, so all 11 services are confirmed.** Today there are 7 services, and some of them are combined. This change splits and renames them so the client's 11 exist, and keeps Snoring as a 12th. Each detail page gets enough real content to rank, instead of one sentence. The home accordion, the `/services` grid, the footer and the gallery all keep working from the same data.

## Docs read

- `AGENTS.md`: §1 (scope: `/services/[slug]` is already allowed), §4 (content rules), §10 (SEO)
- `node_modules/next/dist/docs/`: to read before coding:
  - `01-app/03-api-reference/05-config/01-next-config-js/redirects.md`
  - `01-app/03-api-reference/03-file-conventions/01-metadata/sitemap.md`
  - `01-app/02-guides/json-ld.md`
  - `01-app/03-api-reference/04-functions/generate-static-params.md`

## Existing code inspected

- `data/site.ts`:
  - `services` (7 entries: slug, title, shortTitle, short, image, imageAlt, icon, problem)
  - `ServiceIcon`
  - `serviceFilters` (matched by `problem`; "Procedures" = `Other`)
  - `servicesVisible = 4`
  - `pages.services.description`
- `app/services/[slug]/page.tsx`:
  - a placeholder detail page (h1, short text, book button, image or icon fallback)
  - a special case for `endoscopy` that shows every camera view
  - all other slugs show matching posters through `scopeViewsFor`
- `app/services/page.tsx` + `components/sections/ServicesExplorer.tsx`: card grid with filter chips (`?type=`)
- `components/sections/Services.tsx` / `ServicesMotion.tsx`: home accordion, the `icons` map and `Fallback`
- `components/sections/Footer.tsx`: the Treatments column is `services.slice(0, 5)`
- `data/scopeViews.ts`: each poster lists `services: [slug]`, using the old slugs `throat`, `ear`, `sinus`, `snoring`
- `app/gallery/[slug]/page.tsx`: "related services" includes `s.slug === "endoscopy"`
- `app/sitemap.ts`: **the `/services/<slug>` pages are not in the sitemap** (a bug, fixed here)
- `lib/seo.ts`: `knowsAbout` is a hand-typed list
- `public/images/services/`: ear, sinus, allergy, throat, vertigo, snoring, endoscopy (.webp)

## Decisions and assumptions (correct me before approving)

1. **Slugs and old URLs.** Keyword-rich slugs. The four old slugs that change get permanent redirects in `next.config.ts`.

   | # | Title | Slug | Was | `problem` | Filters | Image (reused until real ones arrive) |
   |---|---|---|---|---|---|---|
   | 1 | Ear Diseases & Ear Infections | `ear-diseases` | `ear` → 308 | Ear | ear | ear.webp |
   | 2 | Sinusitis & Sinus Surgery | `sinus-surgery` | `sinus` → 308 | Nose | nose, surgery | sinus.webp |
   | 3 | Allergy & Allergic Rhinitis | `allergy` | (kept) | Allergy | allergy | allergy.webp |
   | 4 | Tonsillitis & Tonsil Surgery | `tonsil-surgery` | `throat` → 308 | Throat | throat, surgery | throat.webp |
   | 5 | Hearing Problems & Hearing Loss | `hearing-loss` | new | Ear | ear | ear.webp |
   | 6 | Vertigo & Dizziness | `vertigo` | (kept) | Ear | ear | vertigo.webp |
   | 7 | Adenoid Treatment | `adenoids` | new | Throat | throat, nose | throat.webp |
   | 8 | Snoring & Sleep Problems | `snoring` | (kept) | Nose | nose | snoring.webp |
   | 9 | Nasal Endoscopy | `nasal-endoscopy` | new | Nose | nose, endoscopy | endoscopy.webp |
   | 10 | Laryngoscopy | `laryngoscopy` | new | Throat | throat, endoscopy | endoscopy.webp |
   | 11 | Otoendoscopy | `otoendoscopy` | new | Ear | ear, endoscopy | endoscopy.webp |
   | 12 | Head & Neck Tumour Surgery | `head-neck-tumour-surgery` | new | Other | throat, surgery | none (icon fallback) |

   `endoscopy` → 308 to `/services?type=endoscopy`.

   The order above is the order everywhere:
   - The home accordion shows the first 4 (`servicesVisible` stays 4) and "See All" reveals the rest.
   - The footer Treatments column shows the first 5.

2. **Filters.** A new `filters` array on each service replaces matching by `problem`. That way a service can sit under several chips, and two new chips act as the client's "ENT Surgeries" and "Diagnostic Endoscopy" lists:
   - Chips: All · Ear · Nose · Throat · Allergy · Endoscopy · Surgery
   - "Procedures" is removed; old `?type=procedures` links fall back to "All".
   - `problem` stays, but only for pre-selecting the booking form.
   - Filtered views are not separate indexable pages. Dedicated `/surgeries` and `/endoscopy` hub pages can come later if the client wants them.

3. **Richer detail pages.** Each service gets three new data fields, shown below the existing hero of the detail page:
   - `intro`: 2 short paragraphs on what the condition or procedure is and who it's for
   - `signs`: 4–6 bullets under "When to see an ENT doctor" (for diagnostic and surgery pages: "When it's needed")
   - `visit`: 3–4 steps under "What happens at your visit"

   The copy follows AGENTS.md §4:
   - plain language
   - no "cure", "painless", "permanent" or success rates
   - no diagnosis advice
   - surgery pages say the doctor "will explain whether surgery is right for you and what it involves"

   I draft it, and every service carries a `// TODO (not shown): doctor to review the wording` comment (the services are confirmed; only my drafted wording needs his check). **None of it states where surgery is done** (Nightingale or elsewhere), or anything else about the doctor that we don't know.

4. **Related services.** Each detail page ends with 3 related service links, chosen by a `related: slug[]` field set in data. These provide internal linking, followed by the existing `<Cta />`.

5. **Gallery posters.** `data/scopeViews.ts` is remapped to the new slugs:
   - laryngoscopy → `laryngoscopy`
   - otoendoscopy → `otoendoscopy`, `ear-diseases`
   - normal-eardrum → `otoendoscopy`, `hearing-loss`
   - nasal-endoscopy → `nasal-endoscopy`, `sinus-surgery`
   - adenoids → `adenoids`, `snoring`

   The `endoscopy` special case on the detail page is removed, so each endoscopy page shows its own poster. In `gallery/[slug]`, the related list uses "has the `endoscopy` filter" instead of `slug === "endoscopy"`. The oral-cavity-tumour poster stays unlinked from services (no change from today).

6. **Icons.**
   - New `ServiceIcon` values: `Ear` for hearing and otoendoscopy, `ScanEye` for nasal endoscopy and laryngoscopy, `Mic` for adenoids. All of these already exist.
   - `Stethoscope` (Lucide) is added for head and neck tumour surgery.
   - No new custom glyphs.

7. **SEO.**
   - `generateMetadata` keeps `"<title> in Silchar"`. The description becomes `short`, plus `"Dr. Biswajyoti Das, ENT specialist in Silchar."` when it fits within about 155 characters.
   - Each detail page gets JSON-LD (escaped as in the Next guide):
     - `BreadcrumbList` (Home › Services › title)
     - `MedicalWebPage` with `about` set to a `MedicalProcedure` for endoscopy and surgery pages, or a `MedicalCondition` for the others, plus `author: { "@id": physician }`
   - `knowsAbout` in `lib/seo.ts` is built from `services.map(s => s.shortTitle ?? s.title)` instead of the hand-typed list.
   - **Sitemap:** add `/services/<slug>` for every service (priority 0.7).
   - `pages.services.description` is rewritten to mention endoscopy and surgery.

8. **Not in this task:** multilingual, pre-op and post-op instructions (they need the doctor's text), new photos, and `/surgeries` / `/endoscopy` hub pages.

## Files likely to change

- `data/site.ts`:
  - `Service` type: `filters`, `intro`, `signs`, `visit`, `related`, `kind: "condition" | "procedure"`
  - `services` (12)
  - `ServiceIcon`, `serviceFilters`, `pages.services.description`
- `data/scopeViews.ts`: remapped slugs
- `app/services/[slug]/page.tsx`: new content sections, related links, per-page JSON-LD, endoscopy special case removed
- `components/sections/ServicesExplorer.tsx`: match chips by `filters`
- `components/sections/ServicesMotion.tsx`: icon map (+ `Stethoscope`)
- `app/gallery/[slug]/page.tsx`: related-services rule
- `app/sitemap.ts`: service pages
- `lib/seo.ts`: `knowsAbout` from data, and a helper for the service page JSON-LD
- `next.config.ts`: `redirects()` for `ear`, `sinus`, `throat`, `endoscopy`

## Implementation requirements

- All copy lives in `data/site.ts`. Components never hard-code service text.
- Detail page layout, below the existing hero (unchanged), inside the same `max-w-[1200px] px-6 lg:px-16` container on `bg-base`:
  - `intro`: a `max-w-[65ch]` text column, `text-base leading-[1.7] text-ink/80`, paragraphs `mt-4`. Section `mt-24`.
  - A two-column grid at `lg` (`grid-cols-12`, `gap-12`), one column below:
    - **When to see an ENT doctor** (`lg:col-span-6`): `h2` in the existing detail-page `h2` style (`font-heading text-[clamp(2rem,4vw,3rem)] leading-none font-medium tracking-[-0.03em] text-primary`), and a list with a lime-dot bullet (`bg-accent` 8px circle), `gap-3`, text 15px.
    - **What happens at your visit** (`lg:col-span-6`): an `h2`, and an `ol` with round numbered markers (`size-8 rounded-full bg-primary text-white text-[13px]`), `gap-4`.
  - Scope posters (existing `scopeViewsFor`, compact), `mt-24`.
  - **Related services**: an `h2` "Related services", then 3 pill links (`rounded-full border border-primary/20 h-11 px-6`, hover `bg-primary/5`) with an arrow icon, `mt-24`.
  - Then `<Cta />` (already there).
- Colors only from tokens. Spacing only from the scale. No new components unless the same markup repeats 3+ times (then a small server component in `components/sections/`).
- Server components only. No new client code.
- Redirects are `permanent: true`, and the `/services?type=endoscopy` destination keeps its query.
- `generateStaticParams` still comes from `services`.
- JSON-LD is generated from data, with `<` escaped, and leaves out any TODO field.

## Accessibility requirements

- One `h1` per page (the service title). The new sections are `h2`. Poster titles stay as they are.
- Lists use real `ul` / `ol` elements. The numbered markers are `aria-hidden` (the `ol` already gives the order).
- Related links have visible text (no icon-only links), a 44px tap height, and visible focus rings (`focus-visible:ring-2 ring-primary`).
- Lime is used only as a dot on cream (decorative, `aria-hidden`), never as text.

## Acceptance criteria

- `/services/<slug>` exists for all 12 slugs in the table, and each has its own title, description, canonical URL and JSON-LD.
- `/services/ear`, `/sinus` and `/throat` redirect (308) to the new slugs, and `/services/endoscopy` redirects to `/services?type=endoscopy`.
- `/services` shows 12 cards. The Endoscopy chip shows exactly 3 cards, and the Surgery chip shows Sinus, Tonsil and Head & Neck.
- The home accordion shows 4 rows, and "See All" reveals the other 8.
- The footer Treatments column lists the first 5 services, and every link resolves without a redirect.
- Each gallery poster's related-service links point to existing slugs.
- `/sitemap.xml` lists all 12 service URLs.
- No copy contains "cure", "painless", "guarantee", "100%", "permanent" or "success rate".
- No horizontal scroll at 375px on any service page.

## Checks to run

- `npx tsc --noEmit`
- `npm run lint`
- `npm run build`: the route list shows 12 `/services/[slug]` paths
- `grep -riE "cure|painless|guarantee|100%|permanent|success rate" data/site.ts`: no hits in service copy
- `npm run dev`, then check the manual steps below at 375 / 768 / 1280 / 1536

## Manual test steps

1. Open `/services`. Count 12 cards. Click each chip: Endoscopy shows 3 and Surgery shows 3. Open `/services?type=procedures` and confirm it falls back to All.
2. Open each of the 12 detail pages. Check the h1, the intro, both lists, the related links and the CTA. Tab through the page: focus rings are visible and the order is logical.
3. Visit `/services/ear`, `/services/sinus`, `/services/throat` and `/services/endoscopy`, and confirm each redirect lands correctly.
4. On the home page, open the Services accordion and click "See All": the 8 extra rows appear.
5. In the footer, click each Treatments link.
6. Open a gallery poster page (for example `/gallery/laryngoscopy`) and click its related services.
7. Open `/sitemap.xml` and confirm the 12 service URLs. On one service page, View Source and paste the JSON-LD into validator.schema.org: it shows no errors.
8. At 375px, check that no service page scrolls sideways.
9. Turn on reduced motion in the OS and reload a detail page: nothing moves.

## Before launch (doctor)

- The 11 services are confirmed (the doctor's own list). Snoring was not on his list: confirm whether to keep it.
- Review the drafted `intro`, `signs` and `visit` text on every page.
- Send real photos for each service (they replace the reused illustrations).
