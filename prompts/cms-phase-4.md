# CMS phase 4: services, conditions and the hub pages

Parent plan: `prompts/cms.md`. Phases 1 to 3 are live (admin: admin.biswajyotidasent.com, website: www.biswajyotidasent.com).

## Goal

The doctor can change the text, photo and order of his services, hide one or add a new one, edit the list of conditions, and edit the three hub pages (ENT Surgeries, Diagnostic Endoscopy, Allergy Clinic). He presses **Save**, then **Publish website**, and the website shows it about 2 minutes later.

## Docs read

- `AGENTS.md` (§1, §3, §4, §6, §8, §10), `prompts/cms.md`, `prompts/cms-phase-3.md`
- To read before coding: Next docs `generate-static-params.md`, `redirects.md` and `12-images.md`; `DESIGN.md` for any website markup that is touched

## Existing code inspected

- **Website:** `services`, `hubs`, `conditions`, `serviceFilters`, `pages.services.hubLinks` in `data/site.ts`; `app/services/[slug]/page.tsx`, `app/conditions/page.tsx`, `app/blog/[slug]/page.tsx`, `app/sitemap.ts`; `Services`, `ServicesMotion`, `ServicesExplorer`, `ServiceHub`, `Footer`; `lib/seo.ts`, `data/posts.ts`, `data/scopeViews.ts`, `scripts/pull-content.ts`, `lib/content-schema.ts`, `next.config.ts`
- **Admin:** `lib/queries.ts`, `lib/nav.ts`, `lib/post-schema.ts`, `lib/actions/*`, `components/articles/*`, `components/profile/*`, the dashboard and help pages, `scripts/seed.ts`, `scripts/seed-guard.ts`

### What is in Sanity today (checked, read-only)

Phase 1 already imported 12 services (with photos), 3 hub pages and 31 conditions. Compared with `data/site.ts`:

- All the text, links and groups are **identical**, and so is the order of the services.
- Nobody has edited them.

So **nothing needs importing**, and the website can switch over without any visible change.

## Decisions (correct me before approving)

### 1. Save, then Publish website

It works like My Profile, not like Articles. He will often change several services in one sitting, and each "publish" is a full rebuild. After a save, the message says the change isn't live yet, and the Services and Conditions pages show a **Publish website** button while changes are waiting.

Anything saved on a visible service goes live at the next update, including one started by **Publish article**.

### 2. What can be changed

| | Edit | Add | Hide | Delete | Reorder |
|---|---|---|---|---|---|
| Services | yes | yes | yes | only if it was never shown | yes |
| Conditions | yes | yes | no | yes | not needed (the website sorts A–Z) |
| Hub pages | yes | no | no | no | only the services listed on them |

- The hub page addresses (`/surgeries`, `/endoscopy`, `/allergy-clinic`) are fixed.
- A service's address is fixed once it has been shown. All 12 current ones are fixed.
- The order matters in two places, and the list says so: the **first 4** services show on the home page before "See All", and the **first 5** are in the footer.

### 3. Hiding a service

Other things point to a service, so hiding needs clear rules:

| Where it is used | What happens |
|---|---|
| Home, `/services`, footer, sitemap, JSON-LD | it disappears |
| Hub pages and "Related services" | it's left out |
| Conditions that link to it | they are left out too |
| "Related service" on an article, links on gallery pages | the link is left out |
| Its own address, and old links to it | go to `/services` (temporary redirect, so it can come back) |

- Before hiding, the admin lists what is affected, e.g. "4 conditions will also be hidden: …".
- It refuses to hide the only visible service on a hub page. He changes the hub page first.

### 4. No approval tick

Articles need "I have read and approve this". I suggest leaving it out here: these are short descriptions that he edits himself. The yellow warning for words like "cure", "painless" and "100%" does appear (a warning, not a block).

### 5. Text stays plain

Paragraphs, lists and steps are plain text with no bold or links, as on the website today. The design has no place for more.

## Fields

**Service**

| Field | Rule |
|---|---|
| Name | required, max 60 |
| Short name (footer, booking button) | optional, max 20; the full name is used if empty |
| Web address | made from the name; fixed once shown; unique |
| Short description (cards and Google) | required, max 155 |
| Photo + description | optional; without a photo an icon is shown. The description is required if there is a photo |
| About this problem or check | required, 1–4 paragraphs, separated by an empty line |
| Signs / when it's needed | required, 1–10 lines |
| What happens at your visit | required, 1–8 steps |
| Type | "A health problem" or "A test or operation": decides the heading above the signs and the Google data |
| Show under (filters on `/services`) | at least one of Ear, Nose, Throat, Allergy, Endoscopy, Surgery |
| Booking form choice | Ear, Nose, Throat, Allergy or Other |
| Related services | up to 3 |
| Show on website | on or off |

- "Required" applies when **Show on website** is on. A hidden service can be saved half-finished with only a name.
- The fallback icon isn't asked for. New services get one from the booking form choice, and existing ones keep theirs.

**Condition:** name (max 60, no duplicates), area (Ear, Nose, Throat & Neck, Allergy), and the service it opens. Only visible services can be chosen.

**Hub page:** small heading, title, Google title, Google description (max 160), intro paragraphs, services in order (at least 1 visible), an optional "What it covers" list with a title, and an optional second group of services with a title.

## Admin screens

- **Services** (`/services`): all services in website order, with photo, name, Shown / Hidden pill and up/down buttons. A line marks "Shown on the home page before See All" after the 4th visible one. Below it are three cards for the hub pages. "Add a service" button.
- **Edit service** (`/services/[id]`, `/services/new`): one column in the order of the table above, with the sticky save bar from My Profile. Includes "Open on website" when it is live.
- **Edit hub page** (`/services/hub/[slug]`, so Services stays marked in the menu): the same layout.
- **Conditions** (`/conditions`): grouped by area, with a search box. Add and edit open in a small window; delete asks first.
- **Lists of lines** (signs, steps, covers): one box per line, with add, remove, up and down.
- **Preview** isn't included. The text is plain, and it can be checked on the website after publishing.
- Remove "Soon" from Services and Conditions in the menu. Update the dashboard and help page.

## Saving rules (admin)

- Every action calls `requireAdmin()` first, then validates with zod. The browser never sets `updatedBy`, dates or the fixed-address flag.
- **Two people editing:** a save is refused if the item changed since it was opened (Sanity revision check), and the typed text stays on screen. If an answer gets lost on a bad connection, pressing Save again continues instead of showing a false "someone else changed this".
- **Reordering** is saved in one transaction when "Save order" is pressed. If the list changed meanwhile, it is refused and reloaded.
- **Deleting** sets `status: "removed"`, as with articles, so it can be recovered in Sanity.
- **"Waiting to publish"** uses `siteChangedAt` for these items, so an unfinished hidden service isn't counted. Moving one service past another counts as two changes.

## How the website gets the content

1. `scripts/pull-content.ts` also fetches services, hubs and conditions, and writes **one** file, `data/generated/catalog.json` (committed): visible services, hub pages, conditions, and the addresses of hidden services that were once live.
2. The pull script leaves out links to hidden services, so components never meet a missing one.
3. New `data/services.ts` exports `services`, `hubs`, `conditions` and their types in today's shapes. These leave `data/site.ts`. It's a separate file because four browser components import `data/site.ts`, and the service text shouldn't be added to their download.
4. Filter chips, page headings and the "Not sure?" card stay in `data/site.ts`.
5. The validation and failure rules are unchanged: all files are checked before any is written, a bad pull stops the Vercel build, and the live site stays. No visible services, a missing hub page or a repeated address also stops it.

Small website changes that follow from this:

- **Photos** come from Sanity at the size already allowed in `next.config.ts` (`?w=1200&auto=format`). They are the same files as in `public/images/services`. `hasImage` becomes "has a photo".
- **Hub buttons** on `/services` take their label from the hub page title. Today the two are identical, but written twice.
- **Redirects** in `next.config.ts`: hidden services go to `/services` (temporary). The four old addresses there stay.
- **List keys** in React use the position, not the text, so two equal lines can't cause an error.
- **"Not sure?" card:** its example chat is left out when the card is only one column wide beside service cards. With 11 services (one hidden) it made the last row very tall. With 12 nothing changes on `/services`.
- **UI:** no other visual change. No new layout, colours, spacing or motion at 375, 768, 1280 or 1536. A longer name must wrap without sideways scroll.

## Files likely to change

**Website**
- new: `data/services.ts`, `data/generated/catalog.json`
- changed: `data/site.ts`, `data/posts.ts`, `lib/content-schema.ts`, `lib/seo.ts`, `scripts/pull-content.ts`, `next.config.ts`, `app/sitemap.ts`, `app/services/[slug]/page.tsx`, `app/conditions/page.tsx`, `app/gallery/[slug]/page.tsx`, the three hub pages, `components/sections/{Services,ServicesMotion,ServicesExplorer,ServiceHub,Footer}.tsx`, `AGENTS.md` (§4, §9)

**Admin**
- new: `app/(panel)/services/{page,new/page,[id]/page}.tsx`, `app/(panel)/services/hub/[slug]/page.tsx`, `app/(panel)/conditions/page.tsx`, `components/services/*`, `components/conditions/*`, `components/ui/LinesField.tsx`, `lib/catalog-schema.ts`, `lib/actions/{services,hubs,conditions}.ts`, `scripts/check-catalog.ts`
- changed: `lib/queries.ts`, `lib/nav.ts`, `components/articles/use-unsaved-guard.ts` (its question says "article"), the dashboard and help pages, `package.json`, `README.md`, `SETUP.md`
- **deleted: `scripts/seed.ts` and `scripts/seed-guard.ts`.** The first import is finished, including the FAQs, reviews and gallery for phase 5. The script reads the services from `data/site.ts`, so it would stop working, and with `--force` it could overwrite the doctor's edits. It stays in git history.

## Accessibility

- Up, down and remove buttons are named, e.g. "Move Vertigo & Dizziness up". After a move, focus stays on the moved item and the new position is announced.
- The filter choices are a group of checkboxes with a visible label.
- Errors sit under their fields, are announced, and are linked from a summary at the top. Touch targets are at least 44px.
- The website keeps one `h1` per page, and every photo has a description.

## Acceptance criteria

1. With today's content, the HTML of `/`, `/services`, all 12 service pages, the 3 hub pages, `/conditions`, `/sitemap.xml` and one article is the same before and after, except photo addresses.
2. A changed description appears on the card, the service page, in Google's description and in the JSON-LD after publishing.
3. A hidden service disappears from every place in the table above, the build passes, and its old address opens `/services`.
4. A new service gets its own page, card and sitemap entry. Without a photo it shows the icon.
5. The browser **and** the server refuse: showing an incomplete service, a repeated address, changing a fixed address, hiding the only service on a hub page, and a condition without a service.
6. Saving from two tabs: the second one is refused and keeps its text.
7. Signed out, every new page goes to sign-in and every new action is refused.
8. The service text isn't in the website's JavaScript files that didn't have it before.

## Checks to run

- **Both projects:** `npx tsc --noEmit`, `npm run lint`, `npm run build`
- The HTML comparison from criterion 1
- `scripts/check-catalog.ts`: the admin's rules against valid and invalid examples
- **Website builds** with temporary local data, never committed or written to Sanity: one service hidden, one added without a photo, a hub page with a hidden service, a broken item (the build must stop)
- JSON-LD syntax on a service page, a hub page and `/conditions`; a search for tokens in both builds
- Browser check of the website and the admin at 375, 768, 1280 and 1536
- I won't save test content to the real Sanity data. The signed-in test below is yours.

## Manual test steps (you, signed in)

1. Open **Services**: 12 services in the same order as the website, and three hub page cards.
2. Open **Vertigo & Dizziness**, change one word in the short description and save. The dashboard shows 1 change waiting.
3. Move a service up, press **Save order** and reload: the order is kept.
4. Press **Add a service**, type only a name and save. It is saved as Hidden. Switch on **Show on website** and save: it lists what is missing.
5. Open **Vertigo & Dizziness**, untick **Show on website** and save: it names the condition that will also be hidden. Cancel.
6. Open **Conditions**, add one, change its area, then delete it.
7. Open **Allergy Clinic**, change a line under "What it covers" and save.
8. Undo your test changes. When you are ready, press **Publish website** yourself and check `/services` on your phone.

## Order of release

1. **Website first.** It looks the same as today, so it's safe to push.
2. **Then the admin**, once the website is live. If the admin went first, the doctor could save changes that the website doesn't read yet.

I'll ask before each commit and push, and use `git push` only. No new environment variables are needed. `public/images/services` stays until you have checked the live site, then it can be deleted.

## Known limits

- The Google descriptions of `/services` and `/conditions`, and the "Who We Help" cards, are still fixed text in `data/site.ts`. They name some services, so hiding one (e.g. Vertigo) leaves its name there.
- FAQs, reviews and gallery come in phase 5.

## Not in this phase

New hub pages, new filters or areas, formatted text or links inside services, prices per service, and translations.
