# CMS phase 5: FAQs, reviews and gallery

Parent plan: `prompts/cms.md`. Phases 1 to 4 are live. This is the last content phase.

## Goal

The doctor can edit the questions and answers, add real patient reviews, and add or change gallery photos. He presses **Save**, then **Publish website**, as with Services.

## Docs read

- `AGENTS.md`, `prompts/cms.md`, `prompts/cms-phase-4.md`
- To read before coding: Next docs `generate-static-params.md`, `redirects.md`, `12-images.md`, `data-security.md`; Sanity docs on deleting documents and image files; `DESIGN.md` for any website markup that is touched

## Existing code inspected

- **Website:** `faq` in `data/site.ts`, `data/reviews.ts`, `data/scopeViews.ts`, `scripts/pull-content.ts`, `lib/content-schema.ts`, `lib/seo.ts`, `next.config.ts`, `app/sitemap.ts`, the gallery, reviews, FAQ and service pages, `Faq`, `FaqMotion`, `Reviews`, `ReviewsMotion`, `ScopePhoto`, `ScopeViewPoster`, `IntroMotion`
- **Admin:** `lib/catalog-guard.ts`, `lib/catalog-save.ts`, `lib/catalog-schema.ts`, `lib/actions/*`, `lib/queries.ts`, `lib/nav.ts`, `ConditionList`, `ServiceList`, `ImageField`, `use-save.ts`, `SETUP.md`

### What is in Sanity today (checked, read-only)

| | Stored | Edited since the import |
|---|---|---|
| FAQs | 7 | no |
| Reviews | none, only the review settings (Google link; no rating, no count) | no |
| Gallery | 8 photos | no |

Nothing needs importing. The 8 photos show no names, IDs or dates, and have no camera data such as location.

## Decisions (correct me before approving)

### 1. Three FAQ answers stay automatic

The answers about **timings**, **fee** and **address** are built from My Profile today. The copies in Sanity are plain text, so using them would leave the old fee in the FAQ after he changes it in My Profile.

- For these three he can change the question, the order and whether it is shown. The answer says "Comes from My Profile" with a link there.
- If he wants his own wording, he hides it and adds a new question.
- The other four answers are normal text. One of them contains the 9:00 AM same-day limit. The booking form has the same limit in code, so a note beside that answer says to tell you if it changes.

### 2. Reviews: only real ones

- A review can be shown only with a name, stars, text, a link to the original, and this box ticked: **"This is a real review, copied word for word, and the patient agreed to it being shown here."** The browser, the server and the website build all check it.
- Changing the name, stars, text or link removes the tick.
- The "cure / painless / 100%" warning shows here too. It says to leave the review out or shorten it with "…", never to reword it.
- With fewer than 2 shown reviews, the website keeps today's "Your feedback matters" band.
- The **Google link** comes from My Profile, where the same link already is, so it isn't stored twice.
- He can also fill in the "Write a review" link, and the star rating and number of reviews from Google. The last two are optional, go together, and don't update by themselves.

**For the doctor to check:** medical councils have rules on advertising and patient testimonials. I haven't checked the current ones. He should confirm before he shows reviews.

### 3. Gallery: private parts never leave his device

Every uploaded photo gets a public address straight away, even before it is shown, so the protection has to come before the upload.

- He picks a photo, then moves, zooms and turns it inside the circle.
- He ticks **"The patient can't be recognised, there is no name, ID or date in the circle, and the patient agreed."** Only then can he upload.
- Only a square cut around the circle is uploaded. The rest of the photo and its camera data (date, location) stay on his device. The corners outside the circle are filled with black, so nothing can hide there.
- The photo is never filtered or recoloured, and nothing is drawn on it: no labels or arrows.
- The 8 existing photos keep their current crop until he changes the photo.

### 4. Hide and delete

| | Add | Edit | Hide | Reorder | Delete |
|---|---|---|---|---|---|
| FAQs | yes | yes | yes | yes | yes, except the three automatic ones |
| Reviews | yes | yes | yes | yes | yes, for good |
| Gallery | yes | yes | yes | yes | yes, for good, with the photo file |

- **"For good"** is new. Deleted services stay in Sanity and can be recovered, but on the Free plan anyone can read what is stored. If a patient changes their mind, the review or photo must really go.
- A review or photo that is on the website is deleted in three steps: hide it, publish, then delete. Otherwise the live page would show a broken photo. The admin explains this.
- A hidden photo's address goes to `/gallery` (temporary). A deleted one shows the "page not found" page.
- At least one FAQ and one gallery photo must stay visible.

### 5. Also in this phase

- **`SETUP.md`:** the ending that still says "Soon".
- **React error #418:** the likely cause is the counting number in the Intro band (`StatValue` in `IntroMotion.tsx`). The server sends "0+", but a browser with reduced motion starts with "15+". The fix starts both the same and then shows the final number at once. I will reproduce the error first and confirm it is gone after. It gets its own commit.

## Fields

**FAQ:** question (required, max 120), answer (required, max 600, plain text in one paragraph), Show on website.

**Review**

| Field | Rule |
|---|---|
| Name, as shown publicly | required, max 60 |
| Stars | 1 to 5 |
| Review text | required, max 1500 |
| Title | optional, max 80, only if the review has one |
| About | optional: Ear, Nose, Throat, Allergy or General |
| Where it was posted | Google, Justdial, Practo or Other |
| Link to it | required, `https://` |
| Month and year | optional |
| The confirmation tick, Show on website | see decision 2 |

**Review settings:** "Write a review" link, rating (1.0 to 5.0), number of reviews.

**Gallery photo**

| Field | Rule |
|---|---|
| Photo + description for blind visitors | required, max 160 |
| Title | required, max 60 |
| Short text | required, max 220 (also Google's description) |
| Caption under the photo | required, max 120 |
| Services whose page shows it | optional, up to 4 |
| Web address | made from the title on the first save, then fixed |
| Show on website | on or off |

A hidden item can be saved half-finished: an FAQ needs only its question, a review its name, a photo its title.

## Admin screens

- **FAQs** (`/faqs`): the list in website order with Shown / Hidden, up and down buttons. Add and edit open in a small window, as in Conditions.
- **Reviews** (`/reviews`, `/reviews/new`, `/reviews/[id]`): the review settings on top, then the list. It says how many more are needed, e.g. "1 more review and the website shows the review cards".
- **Gallery** (`/gallery`, `/gallery/new`, `/gallery/[id]`): the list with round photos, and a page with the circle tool.
- The Reviews and Gallery pages say: **"Don't type phone numbers, diagnoses or private notes here. Anything saved can be read by others, even while it is hidden."**
- Remove "Soon" from the menu. Update the dashboard counts (hidden photos are counted now), "waiting to publish", the help page, `README.md` and `SETUP.md`.

## Saving rules (admin)

The same as phase 4: `requireAdmin()` first, zod on the server, a revision check so two people can't overwrite each other, safe retry after a lost answer, and order saved in one go.

- **FAQs and gallery** have rules across several items (one must stay visible, no repeated address). They get the same protection as services: `lib/catalog-guard.ts` is made general and used with one guard document per list. Services and hub pages must behave exactly as before.
- **Reviews** need no such rule, so the revision check is enough.
- Items set `siteChangedAt` only when a change affects the website, so a hidden, half-finished one isn't counted as waiting.
- Deleting a photo that an article also uses keeps the file and says so.

## How the website gets the content

1. `scripts/pull-content.ts` also writes **`data/generated/extras.json`** (committed): shown FAQs, shown and confirmed reviews, review settings, shown photos, and the addresses of hidden photos.
2. New `data/faqs.ts` joins the stored questions with the three automatic answers. `data/reviews.ts` and `data/scopeViews.ts` read the snapshot and keep today's shapes, so components barely change. The FAQ heading and intro stay in `data/site.ts`.
3. Links to hidden services are left out. FAQ JSON-LD uses the same list as the page. There is still no review JSON-LD.
4. The failure rules are unchanged: one bad item stops the Vercel build, and the live site stays. No visible FAQ or photo, or a repeated address, also stops it.
5. `next.config.ts` adds the redirects for hidden photos.

**UI:** no visual change with today's content, and no new layout, colours, spacing or motion at 375, 768, 1280 or 1536. The review cards exist already but have never been live, so I will test them with temporary local data and show you screenshots.

## Files likely to change

**Website**
- new: `data/faqs.ts`, `data/generated/extras.json`
- changed: `data/site.ts`, `data/reviews.ts`, `data/scopeViews.ts`, `lib/content-schema.ts`, `lib/seo.ts`, `scripts/pull-content.ts`, `next.config.ts`, `components/sections/{Faq,FaqMotion,IntroMotion}.tsx`, `AGENTS.md` (§1, §4, §9)

**Admin**
- new: `app/(panel)/{faqs,reviews,gallery}/*`, `components/{faqs,reviews,gallery}/*`, `lib/extras-schema.ts`, `lib/actions/{faqs,reviews,gallery}.ts`, `scripts/check-extras.ts`
- changed: `lib/catalog-guard.ts`, `lib/actions/{services,hubs}.ts`, `lib/queries.ts`, `lib/nav.ts`, the dashboard and help pages, `package.json`, `README.md`, `SETUP.md`

No new packages or environment variables.

## Accessibility

- The circle tool works without dragging: buttons and arrow keys to move, a slider to zoom, a button to turn.
- Stars are a labelled group of choices. Up and down buttons are named and announce the new position.
- Errors sit under their fields, are announced, and are linked from the top. Touch targets are at least 44px.

## Acceptance criteria

1. With today's content, the HTML of `/`, `/faq`, `/reviews`, `/gallery`, all 8 photo pages, every service page and `/sitemap.xml` is the same before and after, except photo addresses.
2. Changing the fee in the settings snapshot changes the FAQ answer and its JSON-LD.
3. The browser, the server **and** the website build refuse a shown review without the tick or the link.
4. Two shown reviews turn on the review cards; one keeps the "Your feedback matters" band.
5. An uploaded photo is square, has black corners, and contains no camera data. Without the tick, nothing is uploaded.
6. A hidden photo disappears from the gallery, service pages and sitemap, and its address opens `/gallery`.
7. The last visible FAQ or photo can't be hidden or deleted, also when two people try at the same moment.
8. A deleted review or photo is gone from Sanity, and so is its file.
9. Saving from two tabs: the second one is refused and keeps its text.
10. Signed out, every new page goes to sign-in and every new action is refused.
11. No React error on `/` with reduced motion on.

## Checks to run

- **Both projects:** `npx tsc --noEmit`, `npm run lint`, `npm run build`
- The HTML comparison from criterion 1
- `scripts/check-extras.ts`: the admin's rules against valid and invalid examples. `check:catalog` must still pass.
- The save, conflict and delete logic against a fake Sanity client, including two saves at the same moment
- **Website builds** with temporary local data, never committed or written to Sanity: two reviews, a hidden photo, a missing tick, a broken item (the build must stop)
- JSON-LD syntax on `/`, and a search for tokens in both builds
- Browser check of both projects at 375, 768, 1280 and 1536, with screenshots for you
- I won't save test content to the real Sanity data. The signed-in test below is yours.

## Manual test steps (you, signed in)

1. Open **FAQs**: 7 questions in the same order as the website. The fee answer says it comes from My Profile.
2. Change one word in "What should I bring to my appointment?" and save. The dashboard shows 1 change waiting.
3. Open **Reviews** → **Add a review**, type only a name and save. It is saved as Hidden. Switch on **Show on website** and save: it lists what is missing. Delete it.
4. Open **Gallery** → **Add a photo**. Use a photo with no patient in it. Move, zoom and turn it. The upload button stays off until you tick the box.
5. Type a title, save it as Hidden, then delete it.
6. Undo your change from step 2.
7. When real reviews are ready, add two, press **Publish website** yourself, and check `/reviews` on your phone.

## Order of release

1. **Website first.** It looks the same as today.
2. **Then the admin**, once the website is live.

I'll ask before each commit and push, and use `git push` only.

After you have checked the live site, `public/images/practice` and `public/images/services` can be deleted. I'll ask first. Deleted photos stay in the website's git history.

## After the Sanity trial ends (around 13 January 2027)

Do one small test save in the admin, then press **Publish website**. If saving fails, `SETUP.md` step 1.7 says what to do.

## Known limits

- When he uses **Change photo**, the old file stays in Sanity. To remove a photo completely, he deletes the gallery item.
- A deleted photo can stay for a while in caches and in Google.
- The Google description of `/gallery` is still fixed text in `data/site.ts`.
- Two FAQ answers only fit the home page: "booking form at the top of this page" and "use the map above". On `/faq` there is no form or map above. He can change the first one himself. The second is automatic, so I can reword it if you want.

## Not in this phase

Importing reviews from Google automatically, review replies, videos, albums or categories in the gallery, and formatted text in FAQ answers.
