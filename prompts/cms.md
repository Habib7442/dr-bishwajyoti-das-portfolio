# CMS: a custom admin panel (content stored in Sanity)

## Goal

The doctor asked for "an easy content management system" with "complete administrator access". Build a **separate Next.js project**: a **simple custom admin panel** he signs in to and uses. It has big clear forms, plain words, and no technical screens. With it he can edit:

- Blog / Patient Education articles (new: real article pages on the site)
- Doctor profile and chamber (bio, qualifications, experience, registration, phone, WhatsApp, timings, fee, social links, map)
- Services, hub pages and the conditions list
- FAQs, real patient reviews and gallery images

The content is **stored in Sanity** (its Content Lake: database, image CDN and API). **The doctor never sees Sanity Studio.** The panel is the only interface. The public website stays **static**: it reads the content from Sanity at build time, and the panel's **Publish** button rebuilds it.

## Decisions already made (by the owner)

- A separate Next.js project in `E:\Web Dev`, with a **custom admin UI** (Sanity's dashboard is too complicated for the doctor)
- **Sanity is the storage** (not Supabase, not Postgres)
- **Clerk is the login** (email + password, invite only, password reset by email). It was chosen over a self-built login for its managed security and self-service password reset.
- The panel manages all four content areas above

## Scope change (flag)

AGENTS.md says "no CMS, no admin panel, no database, no blog engine or article pages". The doctor's requirements override this:

- The **admin** lives in the **new project**, and the content in **Sanity**.
- **This repo** stays static with no API routes. Its only changes:
  - read content from Sanity **at build time** instead of `data/site.ts`
  - add `/blog/[slug]` article pages

AGENTS.md §1, §6 and §9 are updated when this ships.

## Docs read

- AGENTS.md (§1, §4 content rules, §6 boundaries, §10 SEO) and DESIGN.md §2 (the panel reuses the navy + sky tokens)
- `node_modules/next/dist/docs/01-app/` (Next 16.4.6), to read in full before coding:
  - `02-guides/authentication.md`, `02-guides/data-security.md`, `02-guides/forms.md`
  - `01-getting-started/07-mutating-data.md`, `16-proxy.md`, `03-api-reference/03-file-conventions/proxy.md` (Next 16: `middleware` is now `proxy`)
  - `01-getting-started/08-caching.md`, `03-api-reference/01-directives/use-cache.md` (build-time reads on the site with `cacheComponents`)
  - `02-guides/environment-variables.md`
- Sanity docs, before coding: `@sanity/client` (queries, mutations, `assets.upload`), GROQ, API tokens and dataset visibility, image URLs (`@sanity/image-url`)

## Existing code inspected

- `data/site.ts`: `site`, `quickFacts`, `about`, `chamber` (with `schedule`, which drives the JSON-LD opening hours), `intro`, `whoWeHelp`, `services` (12), `hubs` (3), `conditions` (31), `faq`, `footer` (social), `upcomingPosts` (6), `pages`, `privacy`
- `data/reviews.ts`: `reviews`, `reviewSummary`, `reviewsState()`
- `data/scopeViews.ts`: gallery posters (image, caption, linked services)
- `lib/seo.ts`: all JSON-LD is generated from the data, and TODO values are dropped
- The TODO rule (AGENTS §4): any value starting with `TODO` renders as a visible placeholder, or is hidden

## Decisions and assumptions (correct me before approving)

### Stack (new project `E:\Web Dev\dr-biswajyoti-das-admin`)

| Part | Choice | Why |
|---|---|---|
| Framework | Next.js 16 (same version as the site), TypeScript, App Router | same stack |
| UI | Tailwind v4 + shadcn (Base UI), navy + sky tokens from the site | the doctor sees a familiar look |
| Content storage | **Sanity** (a private dataset), read and written **only from the server** with `@sanity/client` | your choice: managed storage, image CDN, history, export |
| Images | uploaded through the panel to **Sanity assets**, served from `cdn.sanity.io` (resized and cropped by URL) | no separate storage service |
| Login | **Clerk**, email + password, with "forgot password" and optional OTP. **Sign-ups off, invite only.** | Sanity has no login for custom apps. Clerk is the easiest safe option: no password handling of our own, and a friendly reset flow for the doctor. *Alternative: Auth.js with email magic links (needs an email sender such as Resend).* |
| Rich text (blog) | **Tiptap** with a simple toolbar (bold, headings, lists, link, image), saved as **Portable Text** in Sanity | a Word-like editor; Portable Text renders safely on the site |
| Hosting | its own Vercel project (for example `admin.<domain>`) | separate from the public site |

**Ownership:** the Sanity project, the Clerk app, both Vercel projects and the domain are registered in the doctor's name (his requirement #7). You are added as a member. The Sanity dataset can be exported at any time (`sanity dataset export`).

### Security (content never leaves the server unprotected)

- The **dataset is private**.
  - The admin uses a **write token** (Editor role), held only in a server env var and never sent to the browser.
  - The site build uses a separate **read-only token**.
- **Every** Server Action and data function calls `requireAdmin()`. It checks the Clerk session **and** that the user's email is in the allow-list (`ADMIN_EMAILS` env, or `adminUser` documents with role `owner` / `editor`).
- `proxy.ts` redirects signed-out users to `/login`. It is only the first gate (as the Next data-security guide says): the real checks are on the server.
- Inputs are validated with **zod** on the server before any Sanity write.
- Every write records `updatedBy` and `updatedAt`, and Sanity keeps the document history, so mistakes can be undone.

### Content types (Sanity documents)

- `settings` (**singleton**): the doctor profile, chamber, contacts, fee, social links and map embed, plus a `schedule` array (7 days: open/close or closed)
- `service`: every field in the `Service` type. `intro`, `signs` and `visit` are ordered text lists. Plus `image` (asset + alt), `published` and `order`.
- `hub`: the same fields as `Hub`, with ordered **references** to services
- `condition`: name, group, a reference to a service, and order
- `faq`: question, answer, order, published
- `review`: name, text, rating, source, source URL, date, **`permissionConfirmed` (required to publish)**, published. Plus a `reviewSummary` singleton (listing URL, write-review URL, rating, count).
- `galleryItem`: the `scopeViews` fields + image + references to services
- `post`: title, slug, excerpt, topic, cover image + alt, body (Portable Text), `status` (draft / published), published date, `reviewedByDoctor`
- `redirect`: from, to (added automatically when a published slug changes)
- `adminUser`: email, name, role

Drafts use our own `status` / `published` fields (not Sanity's draft system), and the site queries only published items. This keeps the panel simple: "Save" and "Publish" are two clear buttons.

### Content rules built into the panel

- **TODO becomes "empty":** an empty field is hidden on the site, exactly like a TODO today. The dashboard lists the empty fields the site needs (qualifications, registration, bio and so on) as a "Still to fill in" checklist.
- **Reviews:**
  - Publish stays disabled until "Patient gave permission" is ticked and a source link is set.
  - With fewer than 2 published reviews, the site keeps today's `reviewsState()` logic.
- **Posts:**
  - Publish stays disabled until "Reviewed by Dr. Das" is ticked.
  - A yellow warning appears when the text contains "cure", "painless", "guarantee", "100%", "permanent" or "success rate" (a warning, not a block).
- **Images:** alt text is required. JPG, PNG or WebP only, max 5 MB.
- **Slugs:**
  - made from the title automatically, and editable under "Advanced"
  - changing a published slug asks to confirm and creates a `redirect` document, which the site's `next.config.ts` reads at build time

### Panel design (easy for a non-technical doctor)

- A **left sidebar** with big icons and plain names (a bottom bar on mobile):
  - **Home**
  - **My Profile & Chamber**
  - **Articles**
  - **Services**
  - **Conditions**
  - **FAQs**
  - **Reviews**
  - **Gallery**
  - **Settings** (owner only: users)
- **Home** has:
  - a big **"Publish website"** button showing "Last published 2 hours ago" and "3 changes waiting"
  - the "Still to fill in" checklist
  - shortcuts: "Write an article", "Change timings or fee"
- **Forms:**
  - one column, 16px+ text, labels above the fields, short help text under each field ("Shown on the home page and the About page")
  - a sticky **Save** bar at the bottom
  - an "Unsaved changes" warning when leaving the page
- **Lists:** cards with the title and status pill (Published / Draft), plus up/down buttons to reorder (no drag needed).
- Clear messages in place of technical errors ("Saved", "Couldn't save, please check the fee field").
- Mobile-friendly, since the doctor may edit from his phone.

### How the site gets the content

- The site gets `lib/content.ts`: typed, `'use cache'` GROQ queries (`getSettings()`, `getServices()`, `getPosts()` and so on) using the **read token** at build time.
  - They return the same shapes as today's `data/*.ts` exports, so components change as little as possible.
  - Pages keep `generateStaticParams`, so everything is prerendered.
- `data/site.ts` keeps **UI copy only** (button labels, section eyebrows). Content fields move to Sanity.
- **Publish:**
  - The panel's "Publish website" calls the **Vercel Deploy Hook** (its URL is a server-side env var in the admin project).
  - The site rebuilds in about 1–2 minutes, and the panel shows "Updating… / Live".
  - No API route is added to the public site.
- **Build safety:**
  - If Sanity can't be reached or the data fails the zod checks, the build **fails**, and Vercel keeps the previous version live.
  - A broken site is never published.
- **Blog on the site:**
  - `/blog` lists published posts, and the "Coming soon" list shows until the first post is published
  - `/blog/[slug]` renders Portable Text with `@portabletext/react`, with `Article` + BreadcrumbList JSON-LD (author = the physician)
  - posts are added to the sitemap
- `next.config.ts` allows `cdn.sanity.io` in `images.remotePatterns`.

### Migration

- A one-off script, `scripts/seed.ts` in the admin project, imports today's `data/site.ts`, `data/reviews.ts` and `data/scopeViews.ts` into Sanity (`createOrReplace`, so it can be re-run).
- Existing TODO values become empty.
- The images in the site's `public/images` are uploaded as Sanity assets with their current alt text.
- After seeding, the site build must produce **the same pages**. Compare the built HTML of `/`, `/services/ear-diseases`, `/conditions` and `/faq` before and after; only image URLs may differ.

### Phases (each phase is shippable)

1. **Foundation:**
   - admin project scaffold, Clerk login (invite only), `requireAdmin()`
   - Sanity schema docs + the seed script
   - the Home screen with the **Publish website** button
2. **My Profile & Chamber:** the screen, and the site reading `settings` (the highest-value edits: bio, registration, timings, fee).
3. **Articles:** the editor in the panel, and `/blog` + `/blog/[slug]` on the site.
4. **Services, hubs and conditions.**
5. **FAQs, reviews and gallery**, then removing the now-unused content from `data/*.ts`.

Each phase gets its own short prompt file before coding (`prompts/cms-phase-N.md`). This file is the overall plan.

## Files likely to change

**New project `E:\Web Dev\dr-biswajyoti-das-admin`:**
- `app/login/[[...rest]]` (Clerk sign-in)
- `app/(panel)/…` (one folder per sidebar item)
- `app/(panel)/layout.tsx` (sidebar and bottom bar)
- `proxy.ts` (Clerk + redirect to `/login`)
- `lib/sanity.ts` (server-only write client), `lib/auth.ts` (`requireAdmin()`), `lib/schemas.ts` (zod), `lib/publish.ts` (deploy hook)
- `sanity/types.ts` (document types; Studio isn't used)
- `scripts/seed.ts`
- `components/` (form fields, image upload with alt text, Tiptap editor, list with reorder buttons, status pill, save bar)
- `.env.example`

**This repo:**
- `lib/content.ts`, `lib/content-schemas.ts`, `lib/sanity-image.ts`
- `data/site.ts` (content moves out, UI copy stays)
- the components and pages that import content (about 25 files, changed import by import)
- `app/blog/page.tsx`, `app/blog/[slug]/page.tsx`
- `app/sitemap.ts`, `next.config.ts` (redirects from Sanity, plus the `cdn.sanity.io` image host)
- `lib/seo.ts` (Article JSON-LD)
- `AGENTS.md`
- `.env.example`

## Environment variables

- **Admin:**
  - `SANITY_PROJECT_ID`, `SANITY_DATASET`
  - `SANITY_WRITE_TOKEN` (server only)
  - `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`
  - `ADMIN_EMAILS`
  - `VERCEL_DEPLOY_HOOK_URL` (server only)
- **Site:** `SANITY_PROJECT_ID`, `SANITY_DATASET`, `SANITY_READ_TOKEN` (build time only)
- No secret is committed. `.env.local` is gitignored, and both projects get a `.env.example`.

## Accessibility requirements (panel)

- Every input has a visible `<label>`. Errors appear under the field and are announced (`aria-describedby`, plus `role="alert"` on the form summary).
- Reordering uses up/down buttons with `aria-label`s ("Move Ear Diseases up").
- Visible focus rings, 44px touch targets, 16px+ inputs (no iOS zoom), and the contrast rules from DESIGN.md §2.

## Acceptance criteria

- Only invited admins can sign in. Every panel page redirects signed-out users to `/login`, and a Server Action called without a valid admin session is rejected.
- The Sanity tokens never appear in the browser: the client JS bundle and the network tab contain no token.
- After the seed, the site's built pages match the current ones (the diff from the migration check above).
- Editing the fee in the panel and clicking **Publish website** changes the fee on the live site within about 3 minutes, including in the JSON-LD.
- A post can't be published without "Reviewed by Dr. Das", and a review can't be published without "Patient gave permission".
- Changing a published post's slug keeps the old URL working (308).
- A failed Sanity read fails the site build, and the old version stays live.

## Checks to run

- **Both projects:** `npx tsc --noEmit`, `npm run lint`, `npm run build`
- **Admin:**
  - sign-in and sign-out
  - a non-allow-listed account is refused
  - Server Actions called without a session are refused
  - a grep of `.next/static` for token values
- **Site:** the HTML diff before and after migration, the JSON-LD validator on `/` and one `/blog/[slug]`, and `/sitemap.xml`

## Manual test steps (per phase; full list in each phase prompt)

1. Sign in as the doctor and change the fee on **My Profile & Chamber**. Click **Publish website** and wait for "Live". Reload the site and check the fee on the hero, the Chamber section, the FAQ answer and the JSON-LD.
2. Write an article and save it as a draft: it isn't on the site. Tick "Reviewed by Dr. Das", publish, then **Publish website**: it appears on `/blog` and in the sitemap.
3. Try to publish a review without the permission tick: the button stays disabled, with a clear reason shown.
4. Sign out and open `/articles`: you are sent to `/login`.
5. Break the Sanity token in a preview build: the build fails, and production is unchanged.

## What I need from you before Phase 1

- A **Sanity** project (ideally created with the doctor's email) with a **private** dataset `production`: send me the project ID. Create two API tokens: **Editor** (for the admin) and **Viewer** (for the site). Put them in `.env.local` yourself rather than pasting them in chat.
- A **Clerk** application (email + password, sign-ups disabled) and the doctor's login email.
- A **Vercel Deploy Hook** for the main site (Vercel → project → Settings → Git → Deploy Hooks).
