# Fix the layout shift (CLS 0.3) caused by the page loader

## Goal

Lighthouse (desktop, 19 December 2026) reports Cumulative Layout Shift 0.3 on the home page. The only moving element is `footer#site-footer`. A local desktop Lighthouse run reproduced it (0.3 on the footer in 1 of 2 runs). Google rates CLS of 0.1 or less as good, above 0.1 up to 0.25 as needing improvement, and above 0.25 as poor, so 0.3 is poor. CLS is part of the Performance and "Agentic Browsing" scores.

## Cause

Every route has a `loading.tsx`, so the page content sits in a Suspense boundary. The prerendered HTML sends:

1. the loading fallback (`PageLoader` or a skeleton) in the content's place
2. the footer
3. the real content, after the footer, which inline JS then swaps in

Until the swap, the fallback is only `min-h-[70svh]` tall, so the footer's top is visible on screen. When the content swaps in, the footer jumps down several thousand pixels while visible: CLS 0.3. Whether Lighthouse catches it depends on timing, which is why it comes and goes.

## Docs read / code inspected

`AGENTS.md`; `app/layout.tsx`, `app/template.tsx`, `app/loading.tsx` and every `app/*/loading.tsx`; `components/ui/page-loader.tsx`, `components/ui/page-skeletons.tsx`; the live home page HTML (one `<template id="B:1">` hole before the footer, its content in `<div hidden id="S:0">` after it); the user's Lighthouse JSON report.

## Decisions

1. **Make every loading fallback at least one full screen tall:** `min-h-lvh` instead of `min-h-[70svh]`, in `PageLoader` and in the shared `Skeleton` wrapper used by `ServicesSkeleton` and `ReviewsSkeleton`. The footer then starts below the screen while the fallback is shown. A shift of something off screen doesn't count toward CLS.
   - `lvh` is the tallest viewport height (phone address bar hidden), so the footer stays off screen on phones too.
2. **Keep the loaders.** They still show on slow page changes, and the spinner stays centred in the taller box. Nothing else changes.
3. **Don't touch streaming or Suspense.** Removing `loading.tsx` would also fix it, but would lose the loaders the client wanted. Changing how Next streams the page is a bigger, riskier change.

## Files likely to change

- `components/ui/page-loader.tsx`: one class
- `components/ui/page-skeletons.tsx`: one class

## UI notes

- Layout: the fallback box grows from 70% to 100% of the screen height. The spinner or skeleton keeps its position rules (centred, or top-aligned for skeletons).
- Colours, type, spacing and motion are unchanged. The 250 ms fade-in (`animate-loader-in`) stays.
- At 375 / 768 / 1280 / 1536 the loader fills the screen and the footer is below the fold. The finished pages are unchanged.

## Accessibility

Unchanged: `role="status"`, `aria-live="polite"`, the "Loading…" text, and reduced motion.

## Acceptance criteria

- Desktop and mobile Lighthouse on the built site: CLS below 0.1 in 5 runs out of 5, with no layout-shift item for the footer.
- In the live HTML the fallback has `min-h-lvh`.
- Slow page changes still show the loader, which fills the screen.
- No other visual change on any page.

## Checks to run

`npx tsc --noEmit`, `npm run lint`, `npm run build`. Then Lighthouse with `--preset=desktop` 5 times and mobile 5 times against the built site, plus a screenshot of the loader with network throttling.

## Manual test steps after release

1. Run Lighthouse on https://www.biswajyotidasent.com, desktop and then mobile, in an Incognito window: CLS is 0 or close to it.
2. Switch the Network tab to "Slow 4G" and click "Services" in the menu: the loader fills the screen, then the page appears.
