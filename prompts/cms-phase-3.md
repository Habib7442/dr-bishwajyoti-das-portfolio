# CMS phase 3: articles (write in the admin, read on /blog)

Parent plan: `prompts/cms.md`. Phases 1 and 2 are live (admin: biswajyotiadmin.vercel.app, website: www.biswajyotidasent.com).

## Goal

The doctor writes an article in the admin, in an editor that feels like Word, and presses **Publish article**. About 2 minutes later it has its own page at `/blog/<slug>`, appears on `/blog` and in the sitemap, and Google can read it as written by him.

## Docs read

- `AGENTS.md` (§1, §4, §6, §10), `DESIGN.md` §3–§5, §8–§9, `prompts/cms.md`
- Next docs: `generate-static-params.md` ("With Cache Components")
- npm: current versions and peer dependencies of the editor packages

## Existing code inspected

- **Website:** `app/blog/page.tsx`, `upcomingPosts` + `pages.blog` in `data/site.ts`, `app/services/[slug]/page.tsx` (layout pattern), `app/gallery/[slug]/page.tsx`, `lib/seo.ts`, `app/sitemap.ts`, `scripts/pull-content.ts`, `lib/content-schema.ts`, `next.config.ts`
- **Admin:** `lib/queries.ts`, `lib/nav.ts`, `lib/actions/{settings,assets,publish}.ts`, `lib/settings-schema.ts`, `components/profile/*`, `scripts/seed.ts`

## Decisions (correct me before approving)

### Changes from the parent plan

| Parent plan | Phase 3 | Why |
|---|---|---|
| "Publish" on the article, then "Publish website" | **One button, "Publish article"**: saves and starts the website update | Two publish steps are easy to forget |
| A changed slug creates a redirect | **The web address is fixed after the first publish** | Old links never break, and no redirect system is needed |
| Cover image | **Optional** | A missing photo shouldn't stop an article. Without one, the topic icon on a tint is used, as on today's cards |

### What an article contains

| Field | Rule |
|---|---|
| Title | required, max 90 characters |
| Web address (slug) | made from the title, editable until the first publish, unique, `a-z 0-9 -` only |
| Topic | Ear, Nose, Throat, Allergy or Children (the existing `BlogTopic`) |
| Short summary | required, max 160 characters: the card text and the Google description |
| Cover photo + description | optional; the description (alt text) is required if there is a photo |
| Article text | required to publish |
| Related service | optional: shows a link to that service's page |
| Sources | optional list of name + `https://` link |
| "I have read and approve this article" | required to publish (`reviewedByDoctor`) |

Set automatically: `status` (`draft` / `published` / `removed`), `publishedAt` (first publish, never changes), `contentUpdatedAt`, `updatedBy`.

### Editor

- **Tiptap 3** (`@tiptap/react`, `@tiptap/pm`, starter kit, image, markdown). `@portabletext/editor` needs React 19.3.1 or newer and the admin is on 19.3.0, so it's ruled out.
- **Toolbar:** Heading, Subheading, Bold, Italic, Bulleted list, Numbered list, Link, Photo, Undo, Redo. No colours, fonts, tables or raw HTML. Formatting pasted from Word that isn't on this list is dropped.
- **Two ways to write, same article:** a **Write | Markdown** switch above the text.
  - **Write** (the default, for the doctor) is the Word-like editor. Typing Markdown also works here: `## ` starts a heading, `- ` a bulleted list, `1. ` a numbered list and `**text**` makes bold.
  - **Markdown** shows the same article as plain Markdown text to type or paste into. Switching back converts it.
  - Only the formats in the toolbar are supported. Before anything else (tables, code blocks, raw HTML, `#` main titles) is changed or dropped, a message lists what is affected and lets the writer stay in Markdown.
  - Photos are uploaded with the Photo button. In Markdown they appear as `![description](…)` and can be moved or deleted. Photos from other websites are refused, because the website only loads images from our Sanity project.
  - Links follow the same rules in both modes (see Security).
  - Saving from either mode runs the same conversion and checks. The last mode used is remembered on that device.
  - Conversion uses `@tiptap/markdown` (the official package, same version as the editor).
- **Stored as Portable Text**, through a small converter of our own, `lib/article-body.ts`. It supports only the items above and works both ways.
- The website renders it with `@portabletext/react`, so no raw HTML from the editor ever reaches a page.

### Publishing and removing

- **Save draft** works with only a title. A draft never reaches the website.
- **Publish article / Update article** checks every rule, saves, then calls the Deploy Hook. The confirmation says that any other saved changes go live too, because the whole site is rebuilt.
- If the article saves but Vercel can't be reached, the message says exactly that: "Saved, but the website update didn't start. Press Publish website."
- **Saving an already published article** always goes through **Update article**, so there is never a half-live state.
- **Remove from website** turns it back into a draft and starts an update.
- **Delete** asks first, then sets `status: "removed"`: hidden in the admin, still recoverable in Sanity.
- The dashboard's "Waiting to publish" count must ignore drafts that were never published, but count a removed or unpublished article until the next update.
- **Two people editing:** a save is refused if the article changed since it was opened (Sanity revision check), and the typed text stays on screen.

### Medical content rules

- A yellow **warning, not a block**, appears for: cure, painless, guarantee, 100%, permanent, success rate, best doctor.
- Beside the photo field: "Use only photos you have the right to use. No patient's face or name without written permission."
- Every article page shows the existing `footer.disclaimer` text above the CTA.
- **I don't write or publish medical articles.** The six topics already on `/blog` become drafts with a title, topic and summary and an **empty body**, for the doctor to write.

### The six "Coming soon" topics

- A new one-off script, `scripts/seed-posts.ts`, creates them with `createIfNotExists`.
- On `/blog`, a "Coming soon" card disappears when an article with the same web address is published. Because of that, the web address of these six drafts is fixed from the start.

### Guard the old import script (a real risk)

`scripts/seed.ts` uses `createOrReplace` and describes itself as safe to re-run. That was true before the admin was in use. **Today it would overwrite the doctor's saved profile with old values.** It will refuse to run when the `settings` document was last saved by anyone other than "Import", unless `--force` is given.

## How the website gets the articles

1. `scripts/pull-content.ts` also fetches posts with `status == "published" && reviewedByDoctor == true`, newest first, and writes `data/generated/posts.json` (committed, starting as `[]`).
2. Both files are validated before either is written. The failure rules stay the same: on Vercel the build stops and the live site is untouched; locally the saved copy is used.
3. `data/posts.ts` exports `posts` and `comingSoon` (the topics not yet published).
4. Image URLs use the exact query already allowed in `next.config.ts` (`?w=1200&auto=format`), so the image rule doesn't change.

**Zero articles must not break the build.** With `cacheComponents`, `generateStaticParams` has to return at least one entry, and an empty list is a build error. That would happen on the first deploy, and again if the doctor ever removed his only article. When there are none, the page returns the placeholder the Next docs describe, and it answers with `notFound()`. The placeholder never appears in the sitemap or in a link.

## Files likely to change

**Website**
- new: `app/blog/[slug]/page.tsx`, `app/blog/[slug]/loading.tsx`, `components/ArticleBody.tsx`, `components/ArticleCard.tsx`, `data/posts.ts`, `data/generated/posts.json`
- changed: `app/blog/page.tsx`, `scripts/pull-content.ts`, `lib/content-schema.ts`, `lib/seo.ts`, `app/sitemap.ts`, `data/site.ts` (`pages.blog` copy), `package.json` (`@portabletext/react`), `AGENTS.md` (§1, §4, §9)

**Admin**
- new: `app/(panel)/articles/page.tsx`, `articles/new/page.tsx`, `articles/[id]/page.tsx`, `components/articles/{ArticleForm,Editor,MarkdownEditor,Toolbar,ArticleList,Preview}.tsx`, `lib/post-schema.ts`, `lib/article-body.ts`, `lib/actions/posts.ts`, `lib/trigger-deploy.ts`, `scripts/seed-posts.ts`, `scripts/check-article-body.ts`
- changed: `lib/queries.ts`, `lib/nav.ts` (remove "Soon"), `lib/actions/publish.ts` (shares `trigger-deploy.ts`), `scripts/seed.ts` (the guard), the dashboard and help pages, `package.json`

## Admin screens

- **Articles list:** cards with title, topic, status pill (Published / Draft) and "Edited 2 days ago by …". Filters: All, Published, Drafts. A "Write an article" button, and an empty state with one line of help.
- **Editor page:** one column, in this order: title, topic, summary with a character count, cover photo, text, related service, sources, approval tick. The save bar stays at the bottom, as on My Profile.
- If Publish is blocked, a short list says what is missing and links to each field.
- **Preview:** a panel showing roughly how the article will look on a phone and on a computer, clearly labelled "Preview". It isn't an exact copy of the website.
- Leaving with unsaved changes asks first. A failed save never clears the form.

## Website UI

**How I read the reference:** it has no article page. The layout therefore reuses `/services/[slug]` (same header, container and spacing) and the current `/blog` card, with no new visual ideas.

- **`/blog`:** published articles first, as linked cards in today's grid, then a "Coming soon" heading with the remaining topics. With no articles, the page looks exactly as it does now.
- **Article page layout:** container 1200px, text column `max-w-[65ch]`, `pt-36 pb-24` on `bg-base`. In order: back link, topic, `h1`, summary, "By Dr. Biswajyoti Das, MBBS, MS" with the date, cover, body, sources, related service, disclaimer, up to 3 more articles (same topic first), `<Cta />`.
- **Typography:**
  - `h1`: Bricolage Grotesque 500, `clamp(2.5rem,5.5vw,4.25rem)`, tracking -0.03em
  - article Heading: `h2`, Bricolage Grotesque 500, `clamp(1.5rem,2.6vw,2rem)`, line-height 1.15, tracking -0.01em
  - Subheading: `h3`, Bricolage Grotesque 500, 22px (20px on mobile), line-height 1.2
  - body: Inter 400, 16px, line-height 1.7, `text-ink/80`
  - byline and date: Inter 400, 12px
- **Spacing:** 16px between paragraphs, 48px above a Heading, 32px above a Subheading, 32px around photos, 96px between page blocks.
- **Colours:** tokens only. Links in the text are `text-primary` with an underline, never sky on a light background.
- **Shapes:** cover 16:10 with `rounded-[28px]` (as on service pages), photos in the text `rounded-3xl`, cards as today.
- **Motion:** only the existing route fade, with no new animation. Reduced motion is unchanged.
- **Widths:**
  - 375: one column, no sideways scroll, long words and links wrap
  - 768: two cards per row
  - 1280 and 1536: three cards per row, text column stays at 65ch

## SEO

- `pageMetadata` gains an optional share image (the cover, otherwise the default) and article type with published and modified dates.
- **JSON-LD:** `BlogPosting` (headline, description, image, dates, `author` and `publisher` = the existing `#physician`) plus `BreadcrumbList`, generated from the same data as the page. No `FAQPage` here.
- Published articles are added to the sitemap with `lastModified` taken from the stored date, so no `new Date()` without an argument is used.
- `/blog` is missing from the sitemap today. It's added once there is at least one article.
- Dates are shown in Indian format, using the `Asia/Kolkata` time zone.

## Security

- Every new action calls `requireAdmin()` first, then validates with zod on the server. The status, dates and editor name are set on the server and never taken from the browser.
- Links in articles must start with `https://`, or with `/` for our own pages. `javascript:`, `//` and other schemes are refused in the admin **and** again in the website's pull script.
- The website still uses the read-only token, and the Deploy Hook URL stays on the server.

## Accessibility

- The Write | Markdown switch works by keyboard and announces which mode is on. The Markdown box is a normal labelled text area.
- The editor has a visible label, the toolbar works by keyboard, and each button has a name and a pressed state.
- Headings in the text can only be Heading or Subheading, so there is always exactly one `h1`.
- Alt text is required for every photo, including photos in the text.
- Errors are linked to their fields and announced. Touch targets are at least 44px.

## Acceptance criteria

1. With `posts.json` empty, the build passes and the visible HTML of `/blog` is unchanged.
2. A draft never appears in `posts.json`, on `/blog` or in the sitemap.
3. "Publish article" is refused, both in the browser and on the server, without a summary, text or the approval tick.
4. A published article is live in about 2 minutes on `/blog`, at its own address and in the sitemap, with valid JSON-LD.
5. Removing the only article still builds, and its address returns a 404.
6. Headings, bold, italic, both list types, links and photos survive save, reopen and save again unchanged.
7. A `javascript:` link is refused by the admin and by the pull script, in both modes.
8. Signed out, every article page redirects to sign-in and every article action is refused.
9. Switching Write → Markdown → Write with every supported format changes nothing, and unsupported Markdown shows the message before anything is lost.
10. `seed.ts` refuses to run against edited settings without `--force`.

## Checks to run

- **Both projects:** `npx tsc --noEmit`, `npm run lint`, `npm run build`
- `scripts/check-article-body.ts`: converts every supported format there and back, through both Portable Text and Markdown
- **Website builds** with 0, 1 and 4 articles, using temporary local data that is never committed or written to Sanity
- An HTML comparison of `/`, `/about`, `/blog` and `/services` before and after, with no articles
- JSON-LD syntax on an article page, and a search for tokens in both builds
- Browser check at 375, 768, 1280 and 1536. Headless Chrome on this PC can't go below about 500px, so the 375 check needs DevTools.

## Manual test steps (you, signed in)

1. Open **Articles**: the six topics are there as drafts.
2. Press **Write an article**, add only a title and press **Save draft**. It saves, and the website doesn't change.
3. Press **Publish article**: it lists what is missing.
4. Fill in everything, using each toolbar button once, and open **Preview**.
5. Switch to **Markdown**, paste a short text with a heading, a list and a link, then switch back and check it. Tick the approval and publish. After about 2 minutes, check `/blog` and the article on your phone.
6. Change one sentence and press **Update article**: the web address stays the same.
7. Press **Remove from website**: after about 2 minutes the address shows the 404 page.

## Order of release

1. **Website first.** With no articles it looks the same as today, so it's safe to push.
2. **Then the admin**, followed by `seed-posts.ts` once.

This order means the admin can never publish an article the website can't show. No new environment variables are needed.

## Not in this phase

Comments, search, tags, scheduled publishing, newsletters, Bengali or Hindi versions, AI-written articles, a blog section on the home page, and a Blog link in the top menu (the footer link stays).
