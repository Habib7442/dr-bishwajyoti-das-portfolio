# CMS phase 2: the website reads "My Profile & Chamber" from Sanity

Parent plan: `prompts/cms.md`. Phase 1 (the admin, the import and the Publish button) is done and working.

## Goal

When the doctor edits his profile, contacts, address, timings, fee or social links in the admin and presses **Publish website**, the live website shows the change. That includes the JSON-LD, the FAQ answers that mention the fee and timings, and the footer.

Only the `settings` document is in scope. Services, hubs, conditions, FAQs, reviews and gallery keep coming from `data/*.ts` until their phases (4–5).

## Approach: a build-time content snapshot (no component rewrites)

About 25 components and `lib/seo.ts` read `site`, `about`, `chamber`, `footer` and `quickFacts` from `data/site.ts` **synchronously**. Making all of them async would touch most of the site. Instead:

1. **`scripts/pull-content.ts`** (run with `tsx`) fetches the `settings` document from Sanity with a **read-only Viewer token**, validates it with zod, and writes **`data/generated/settings.json`**.
2. **`package.json`** gets `"prebuild": "tsx scripts/pull-content.ts"`. npm runs it automatically before `next build`, both locally and on Vercel.
3. **`data/site.ts`** imports that JSON and builds `site`, `about`, `chamber`, `footer.social` and `quickFacts` from it. **Every export keeps its current name and shape**, so components don't change.
4. **Empty field → `"TODO"`** in the adapter, so the existing `isTodo()` hiding logic keeps working exactly as today.

**Failure rules (the live site is never broken):**
- **On Vercel** (`VERCEL=1`): if Sanity can't be reached, the token is missing or the data fails validation, the script exits 1. The build fails, and Vercel keeps the previous version live.
- **Locally without a token:** it keeps the committed `settings.json` and prints a warning, so `npm run dev` works without keys.
- `settings.json` **is committed** as the last known snapshot. Vercel always overwrites it with fresh data before building.

## Derived values (so a timings change can't leave stale text)

Today `site.days` ("Monday – Saturday"), `site.hours` ("2:30 PM – 9:00 PM") and `quickFacts.hours` are **hand-typed**. They're now **computed from `schedule`**:
- Days with the same hours are grouped (for example Mon–Sat 14:30–21:00), using `formatTime` from `lib/chamber-hours.ts`.
- **If every open day has the same hours:** the result is the same strings as today, so the home page is unchanged.
- **If hours differ by day:** the summary shows the most common group ("Mon–Fri · 2:30–9 PM"). The Chamber section's per-day table (already driven by `schedule`) shows every day, and the JSON-LD `openingHoursSpecification` is already generated from `schedule`.
- The FAQ answers that quote the fee and timings are built from `site` / `chamber`, so they update automatically. (The FAQ documents in Sanity aren't used until phase 5.)

## Portrait image

- `about.portrait` becomes the Sanity CDN URL of the uploaded photo (`cdn.sanity.io/images/…`, `auto=format`, width 1200). `portraitAlt` comes from the photo's alt text.
- `next.config.ts` adds `https://cdn.sanity.io/images/**` to `images.remotePatterns`.
- If no photo is set, the current `/images/doctor/portrait.webp` stays as the fallback.

## Files likely to change

- new: `scripts/pull-content.ts`, `lib/content-schema.ts` (zod; the same rules as the admin's `settings-schema.ts`), `data/generated/settings.json`
- `data/site.ts` (the adapter; derived days/hours), `package.json` (`prebuild`, `tsx` dev dependency), `next.config.ts` (image host)
- `.env.example` (`SANITY_PROJECT_ID`, `SANITY_DATASET`, `SANITY_READ_TOKEN`)
- `AGENTS.md` (§4: profile content now lives in the admin; §6: the build-time read; §9: the new files)

## Environment (Vercel → website project → Settings → Environment Variables)

- `SANITY_PROJECT_ID`, `SANITY_DATASET=production`
- `SANITY_READ_TOKEN`: the **`website-read` Viewer** token. Read-only, build time only, never sent to the browser (it's only used by the script, not by Next).

## Acceptance criteria

- With the imported (unchanged) settings, `npm run build` produces **the same HTML** for `/`, `/about`, `/chamber` and `/faq` as before, apart from the portrait URL if a CDN image is used. I compare the built HTML before and after.
- Change the fee in the admin → Publish → after the Vercel build, the hero quick fact, the Chamber section, the FAQ answer and the JSON-LD `priceRange` all show the new fee.
- Mark Sunday open in the admin → Publish → the Chamber table and the JSON-LD hours include Sunday, and the hero quick fact shows the grouped summary.
- Clear "Qualifications" in the admin → Publish → it's hidden on the site (the same as a TODO today).
- A wrong `SANITY_READ_TOKEN` on Vercel → the build fails, and the previous deployment stays live.
- The token never appears in `.next/static`.

## Checks

- `npx tsc --noEmit`, `npm run lint`, `npm run build` (the prebuild runs), then an HTML diff against a pre-change build
- `node -e` check that no `"TODO…"` or token string leaks into `data/generated/settings.json`
- JSON-LD validator on `/`

## What you'll need to do

1. Put the **`website-read` (Viewer)** token in the website's `.env.local` as `SANITY_READ_TOKEN` (and `SANITY_PROJECT_ID`, `SANITY_DATASET`).
2. Add the same three variables in **Vercel → website project → Environment Variables**.
3. Create the **Deploy Hook** (SETUP.md §3) and put its URL in the admin's `.env.local`, so Publish works.
