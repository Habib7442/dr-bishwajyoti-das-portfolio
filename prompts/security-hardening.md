# Security hardening (website + admin)

## Goal

Close the code gaps found in the security check of 17 December 2026:

1. Both sites lack browser protection headers.
2. Profile, service and article photos keep hidden data such as the location.
3. The website has 11 npm audit warnings.
4. The website's image resizer accepts other people's photos.

Nothing changes in how either site looks, except the photo hint text in the admin.

## Docs read / code inspected

- `AGENTS.md`, and `content-security-policy.md` in the local Next docs
- Website: `next.config.ts`, `data/site.ts`, `components/sections/Chamber.tsx`, `ChamberMotion.tsx`, `scripts/pull-content.ts`, `lib/seo.ts`
- Admin: `next.config.ts`, `proxy.ts`, `lib/actions/assets.ts`, `lib/actions/gallery.ts`, `lib/jpeg.ts`, `lib/circle-crop.ts`, `components/profile/ImageField.tsx` and the forms that use it

What the inspection showed:

- The 24 admin-uploaded photos used on the website today have no EXIF or XMP data. No photo has to be replaced.
- The only Unsplash photo left (`site.images.chamber`) isn't used by any component.
- All photos in the snapshots come from one Sanity project and the `production` dataset.

## Decisions and assumptions

1. **Small Content-Security-Policy, no script rules.** A strict script policy needs a nonce per request, which would end static rendering on the website (`cacheComponents`). With `'unsafe-inline'` it would protect little and could break Clerk. The policy stops framing, plugins, changed base addresses and forms sent elsewhere.
2. **No `frame-src` on the website.** The map link can be changed in the admin, and a rule here could leave an empty map.
3. **Photos are redrawn in the browser as JPEG**, then cleaned again on the server with the existing `cleanJpeg`. Redrawing keeps the photo upright, because the rotation is part of the hidden data that gets removed. No new package.
4. **Smaller uploads.** The long side becomes at most 2400 px, so the file stays under Vercel's 4.5 MB request limit. The doctor can then choose photos up to 15 MB, straight from a phone.
5. Transparent areas of a PNG or WebP become white.
6. **Only audit fixes.** No Next, React or Clerk upgrade: the admin has no warnings, and none of the website's are in those packages.
7. The Sanity project id is written in the website's config. It isn't secret: it is already in every photo address.

## Files likely to change

Website:

- `next.config.ts`: headers, image sources
- `data/site.ts`: remove the unused Unsplash helper and `images.chamber`
- `package-lock.json` (and `package.json` only if `npm audit fix` changes it)
- `AGENTS.md` §4 and §6: one line each about image sources and headers

Admin:

- `next.config.ts`: headers, `poweredByHeader: false`, body limit
- `lib/photo-jpeg.ts` (new): redraws a photo as JPEG in the browser
- `components/profile/ImageField.tsx`: uses it, new limit and messages
- `lib/actions/assets.ts`: accepts only a JPEG that `cleanJpeg` can read
- `components/articles/PhotoModal.tsx`, `components/services/ServiceForm.tsx`: hint text says 15 MB

## Implementation requirements

### Headers, both sites, on every address (`source: "/:path*"`)

| Header | Value |
|---|---|
| `Content-Security-Policy` | `frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'` |
| `X-Frame-Options` | `DENY` |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=()` |

Set `poweredByHeader: false` on both. Vercel already sends `Strict-Transport-Security`.

### Website image sources

- Remove `images.unsplash.com`.
- Limit `cdn.sanity.io` to `/images/<project id>/production/**`, with the same `search` as now.

### Photo upload (admin)

- Browser:
  - Accept JPG, PNG and WebP up to 15 MB.
  - Draw on a white canvas, long side at most 2400 px, never enlarged, JPEG quality 0.9.
  - If the result is over 4 MB, try once more at a lower quality. If it is still too big, show an error.
  - Release the temporary photo address afterwards.
- Server:
  - Check the admin first, as now.
  - Refuse files over 4 MB and anything `cleanJpeg` returns null for. The file type the browser reports is no longer trusted.
  - Store only the cleaned bytes, named `photo.jpg`, so the original file name isn't kept.
- The gallery upload already cleans its photos and stays as it is. `bodySizeLimit` goes from `6mb` to `5mb`, but only if the gallery's largest circle photo fits. Otherwise leave it.
- A photo the browser can't open gets a clear message: "This photo couldn't be opened. Please choose another one."

### Packages

- Run `npm audit fix` in the website, without `--force`. Report anything that remains.

## Accessibility

Errors keep `role="alert"`. The button still shows "Uploading…" while the photo is prepared and sent.

## Acceptance criteria

- All five headers are present on `/`, `/book`, a 404 and a redirect of the website, and on `/sign-in` and a signed-out `/faqs` of the admin.
- `X-Powered-By` is gone.
- A page on another address can't show either site in a frame.
- The Google map, all photos, the WhatsApp booking button and Clerk sign-in still work.
- The image resizer refuses an Unsplash address and another Sanity project's address.
- A test photo with a location and a rotation comes out upright and without EXIF or XMP.
- The server refuses a PNG renamed to `.jpg`.
- `npm audit` shows 0 warnings on the website, or the rest is explained.

## Checks to run

- Website: `npx tsc --noEmit`, `npm run lint`, `npm run build`, `npm audit`
- Admin: `npm run typecheck`, `npm run lint`, `npm run check:articles`, `npm run check:catalog`, `npm run check:extras`, `npm run build`
- Browser check at 375 / 768 / 1280 / 1536 of the home page, `/book`, `/chamber` and `/gallery`, with no new console errors
- Photo tests run locally with Sanity replaced by a stand-in. Nothing is written to the real Sanity data.

## Manual test steps after release

1. Open the website: the photos and the map on `/chamber` show.
2. On `/book`, fill in the form and press the button: WhatsApp opens with the message.
3. Sign out of the admin and sign in again.
4. In the admin, open an article draft and upload a phone photo: it shows upright. Leave without saving. The unused file stays in Sanity, so use a photo that isn't private.

## Release

Commit and push only when told: the website first, then the admin, with git push.

## Not part of this (done by the owner in the dashboards)

- 2-step verification on every email account that can open the admin, and on Vercel, GitHub, Sanity and Clerk.
- Nothing private in the admin, not even in drafts: on Sanity's Free plan, from about 13 January 2027, anyone can read the dataset.
