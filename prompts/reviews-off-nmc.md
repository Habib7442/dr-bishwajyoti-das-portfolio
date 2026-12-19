# Take reviews off the website (NMC advertising rules)

## Goal

Remove every patient review and every request for reviews from the website. The NMC's "Guidelines on Ethical Advertising and Public Communication" (public notice of 6 October 2026, in force immediately) say:

- Explanation V: a doctor "shall not request or share patient testimonials, recommendations, endorsements or reviews for professional promotion".
- Clause 8.1(ii): a doctor shall not permit the use of a "testimonial or endorsement for promotion of services".

The site owner decided to remove reviews to be safe (19 December 2026). The doctor can still be asked; the change is easy to undo.

## Docs read / code inspected

- `AGENTS.md`, and the NMC notice
- `data/reviews.ts` (`reviewsState()`), `components/sections/Reviews.tsx`, `app/page.tsx`, `app/reviews/page.tsx`, `app/layout.tsx`, `app/sitemap.ts`, `components/sections/Footer.tsx`, `data/site.ts` (`nav`, `pages.reviews`), `scripts/pull-content.ts`

## Already done (in the admin data, not code)

All 7 Google reviews were switched off in Sanity. They are kept, hidden, so nothing is lost.

## Decisions and assumptions

1. **Turn off the section, don't delete it.** `reviewsState()` gets a switch, `SHOW_REVIEWS = false`, and then always returns "hidden". The site already handles "hidden" everywhere:
   - The Reviews band disappears from the home page.
   - `/reviews` returns a 404.
   - Its links leave the navbar and footer.
   - The sitemap leaves it out.
   The review components stay, so turning reviews back on later is a one-line change.
2. **"Your feedback matters" disappears too.** It asks patients to write Google reviews, which counts as requesting them. So do the "Write a review" buttons and the rating.
3. **The neutral Google link stays.** The footer's Google icon (the doctor's Google profile, from My Profile) and the chamber's "Open in Maps" and "Directions" links show where the clinic is, not reviews.
4. **No redirect for `/reviews`.** A 404 tells Google to drop the page. A redirect to the home page would be a soft 404.
5. **The pull script is unchanged.** A review switched on in the admin would still be copied into the snapshot, but the site doesn't show it while `SHOW_REVIEWS` is false.
6. **Layout:** removing the navy Reviews band places the `soft` Who We Help band directly above the white FAQ band. Both already exist next to other bands, and neither has a curve divider tied to the Reviews band.

## Files likely to change

- `data/reviews.ts`: `SHOW_REVIEWS` and its explanation
- `AGENTS.md`: §1 item 8 and the `/reviews` line, §4 reviews rule, §8 band table note

## Implementation requirements

- `export const SHOW_REVIEWS = false;` in `data/reviews.ts`, above `reviewsState()`. Its comment names the NMC notice and says who decided and when.
- `reviewsState()` returns "hidden" first when `SHOW_REVIEWS` is false.
- No other component changes. Unused imports and code must not cause lint errors.

## Accessibility

Nothing new. The page order stays logical, with one `h1` and the `h2`s in order.

## Acceptance criteria

- `/` has no Reviews band and no "Your feedback matters" band, and none of the 7 names, the rating or "Write a review".
- `/reviews` returns 404.
- The navbar, the mobile menu and the footer have no "Reviews" link.
- `/sitemap.xml` has no `/reviews`.
- The footer's Google icon link still works.
- No other page changes.
- No horizontal scroll at 375px. Who We Help and FAQ look right next to each other at 375 / 768 / 1280 / 1536.

## Checks to run

`npx tsc --noEmit`, `npm run lint`, `npm run build` (prebuild pulls the snapshot, which now has 0 reviews), then the built site in a browser at the 4 widths.

## Manual test steps after release

1. Open https://www.biswajyotidasent.com: scroll from "Who We Help" to the FAQ, with no reviews in between.
2. Open /reviews: the "page not found" page shows.
3. Open the menu on a phone: there is no "Reviews" link.
4. Click the Google icon in the footer: the doctor's Google profile opens.

## Not part of this

- The admin's Reviews page still works. If the doctor switches a review on and publishes, the website still won't show it. A note on that admin page could be added later.
- The doctor's registration number (Explanation III) is filled in by the doctor in My Profile.
