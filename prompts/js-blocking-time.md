# Cut the main-thread blocking time on the home page

## Goal

Lower mobile Total Blocking Time (TBT) on `/`. The live site shows 1,440–2,030 ms in local mobile Lighthouse runs (19 Dec 2026), which keeps mobile performance around 68–73. Nothing visible changes once the page has loaded.

## What the measurements show

Sources: live Lighthouse JSON (mobile, simulated throttling) and a Chrome trace of the live home page at 4× CPU slowdown.

| Cost on the main thread | Where it comes from |
|---|---|
| **One large layout, 767 ms** (527 ms layout over about 1,100 elements) | `app/loading.tsx` wraps the home page in a Suspense boundary. React moves any *finished* boundary larger than 12,800 bytes out of line (`progressiveChunkSize` in `react-dom-server`): the HTML gets the loader first, then the footer, then the real page in `<div hidden id="S:0">`, which an inline script swaps in. The browser lays out the loader page, then the whole real page again. It is also why the page shows only the loader with JavaScript off. |
| React hydration, about 740 ms over 4 tasks | `react-dom` and the Next runtime (the 72 KB chunk), which hydrate all the client components. |
| About 290 ms of re-render and style recalculation at 2.5 s | `lib/use-reveal.ts`: the page-wide `REVEAL_FALLBACK_MS` (2.5 s) timer reveals every scroll reveal not yet shown, all at once. That means a React re-render of every `*Motion.tsx` section plus one big style recalculation, inside Lighthouse's TBT window. |
| Many small Motion frames after 3.5 s | Scroll-reveal animations (mostly under 50 ms each, so they barely count for TBT). |

**Experiment (not committed):** with `app/loading.tsx` moved aside, the built `index.html` has no hidden `S:0` block and no loader. Local mobile Lighthouse, alternating runs against live in the same session:

| | Without the home loader (local) | Live |
|---|---|---|
| Performance | 76 / 75 / 88 | 69 / 68 / 71 |
| TBT | 680 / 1,270 / 460 ms | 1,670 / 1,760 / 1,440 ms |
| Speed Index | 2.5 / 2.5 / 2.7 s | 3.7 / 3.9 / 3.2 s |
| CLS | 0 | 0 |

## Docs read

- AGENTS.md (§1 item 16 route loading states, §6, §8, §11, §12)
- `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/loading.md`: `loading.js` wraps `page.js`, nested layouts and `not-found.js` of its segment in `<Suspense>`, not the layout or template. Its fallback is prefetched.
- `prompts/route-loading.md` (why the loaders exist)
- React source in `node_modules/next/dist/compiled/react-dom/cjs/react-dom-server.node.production.js` (`isEligibleForOutlining`, `progressiveChunkSize` default 12,800)

## Existing code inspected

- `app/loading.tsx` (renders `PageLoader`). Every other route has its own `loading.tsx`.
- `app/layout.tsx`, `app/page.tsx` (nothing async: no data waits, so nothing really suspends)
- `app/template.tsx` (Motion fade-up on navigation; `initial={false}` on first load)
- `components/ui/route-progress.tsx` (top progress bar on navigation)
- `lib/use-reveal.ts`, `lib/motion.ts` (`REVEAL_FALLBACK_MS = 2500`, `VIEWPORT`), `components/ui/reveal.tsx`, the `*Motion.tsx` sections
- `app/globals.css` (`[data-reveal-instant]`)

## Decisions and assumptions

1. **Remove `app/loading.tsx` (home page only).** Navigating to `/` from another page then shows no full-screen loader: the current page stays visible with the sky top progress bar (`RouteProgress`) until the home page is ready, then the template fade-up plays. The home page is static and prefetched from the navbar link, so in practice it opens straight away. **Recommended.** The loaders on the other pages stay as they are (they have the same out-of-line effect, but they don't matter for the home page score; that can be a later plan).
2. **Make the 2.5 s reveal fallback lighter, not remove it.** It exists so content can't get stuck at opacity 0. New behaviour: when the timer fires, reveal only the elements that are on screen or above it (already scrolled past). Elements further down keep waiting for the normal scroll trigger (IntersectionObserver plus the "reached" check on scroll). The timer moves into an idle callback (`requestIdleCallback`, with `setTimeout` where that's missing) so it doesn't land in the middle of hydration.
   - Assumption: below-the-fold content isn't at risk of getting stuck, because the scroll check already reveals anything a fast scroll or anchor jump carries past.
   - Trade-off: a full-page screenshot tool that doesn't scroll will show lower sections still hidden (as on any scroll-reveal site). Google renders with a very tall viewport, where IntersectionObserver sees the sections, and the HTML always has the text.
3. **Not in this plan:** replacing Motion with CSS for the scroll reveals, removing the other loaders, or changing fonts. Each is bigger. Revisit after measuring this one live.

## Files likely to change

- `app/loading.tsx` (deleted)
- `lib/use-reveal.ts` (fallback reveals only reached elements; idle scheduling)
- `app/layout.tsx` (added during implementation: a `<noscript>` style that shows Motion's scroll reveals when JavaScript is off. With the page now in the HTML, they were still at their inline `opacity:0` / `scale(0)` start state. It has no effect when JavaScript runs.)
- `AGENTS.md` §1 item 16 (route loading: the home page has no `loading.tsx`, with the reason)
- `prompts/route-loading.md` (one note pointing here)

## Implementation requirements

1. Delete `app/loading.tsx`. Don't add any other Suspense boundary around the home page.
2. In `lib/use-reveal.ts`:
   - When the fallback fires, each listener checks its own element: reveal (instantly, as now) only if `getBoundingClientRect().top < window.innerHeight`. The rest stay registered with the scroll and IntersectionObserver checks.
   - Do the position reads in one `requestAnimationFrame` for all listeners (one layout read, no read/write interleaving).
   - Schedule the fallback with `requestIdleCallback(fire, { timeout })` once `REVEAL_FALLBACK_MS` has passed. Fall back to `setTimeout` where it's missing (Safari).
   - Keep `MotionGlobalConfig.instantAnimations` and `data-reveal-instant` only around the elements actually revealed by the fallback.
3. No visual change after load at any width. No change to section order, copy, colours or spacing.
4. Afterwards, check the build cache: confirm the built `index.html` has no `S:0` block, and the CSS and JS reflect the edit (see the stale-cache issue in `prompts/hero-css-motion-a11y.md`).

## Accessibility requirements

- Reduced motion behaves as today (fades only, the badge doesn't spin).
- With JavaScript off, the full home page is readable (today only the loader shows).
- Focus order and focus rings unchanged. Content that is still hidden can't take focus: as today, reveals change only opacity and transforms, not `visibility`.

## Acceptance criteria

- The built `.next/server/app/index.html` has no `<div hidden id="S:0">` and no loader markup.
- With JS off, `/` shows the whole page at 375 and 1280.
- Navigating from `/services` to `/` shows the top progress bar and the fade-up, with no blank screen and no error.
- No section stays invisible after scrolling slowly, scrolling fast, or jumping via a `/#faq`-style link, at 375 and 1280.
- Local mobile Lighthouse, 3 runs: median TBT clearly below live's median, and CLS ≤ 0.1. Accessibility stays 100.
- No hydration warnings in the console.

## Checks to run

- `npx tsc --noEmit`, `npm run lint`, `npm run build`
- Inspect the built `index.html` for `S:0`
- Local `next start` + Lighthouse: 3 mobile runs and 1 desktop, alternated with live in the same session
- A Chrome trace at 4× CPU slowdown: no long task at about 2.5 s from the reveal fallback
- Puppeteer: screenshots at 375 / 768 / 1280 / 1536, JS off at 375 and 1280, reduced motion, slow and fast scroll, and the `/#faq` jump
- After deploy: the same Lighthouse runs on the live site

## Manual test steps

1. `npm run build && npx next start`, open `http://localhost:3000/`.
2. Turn JavaScript off in DevTools (Settings → Debugger → Disable JavaScript) and reload: the whole home page shows, not the ear loader.
3. Turn JavaScript back on. Open `/services`, then click **Home** in the navbar: the top bar runs, then the home page fades up.
4. Reload `/` and wait 3 seconds without scrolling, then scroll down slowly: each section still animates in as you reach it.
5. Reload, then drag the scrollbar to the bottom in one go: everything you scrolled past is visible.
6. Open `http://localhost:3000/faq` and click a footer link to a home section (such as Chamber): it lands on the section, and nothing above it stays invisible.
7. DevTools → Rendering → emulate `prefers-reduced-motion: reduce`, reload: content fades only, the badge doesn't spin.
8. Lighthouse (Mobile) in an incognito window: compare TBT and performance with the live site.
