# Fix the ARIA role on the About approach cards

## Goal

Lighthouse reports "ARIA role should be appropriate for the element" for the "How Dr. Das treats patients" cards ("01 Listens first", and the others). Each card is an `<article>` with `role="listitem"`. ARIA doesn't allow `listitem` on `<article>`, so the accessibility tree is not well-formed.

## Docs read / code inspected

`AGENTS.md`; `components/sections/About.tsx` (`ApproachCards`); `components/sections/AboutMotion.tsx` (`RevealItem`, which renders `motion.div` or `motion.article`).

## Decisions

- Render each card as a `<div role="listitem">` (`as` left at its default, `"div"`) inside the existing `role="list"` group. A `div` can take any role. Screen readers still announce "list, 3 items", and each card keeps its `h3`/`h4` title.
- Nothing visual changes: same classes, same animation.
- If no other `RevealItem` uses `as="article"`, `RevealItem` keeps its `article` option anyway, because it's harmless.

## Files likely to change

`components/sections/About.tsx` (one line).

## Accessibility / acceptance criteria

- No `article[role=listitem]` on `/` or `/about`.
- The list still has 3 `listitem`s, each with its heading.
- The look and the scroll-snap on phones are unchanged.

## Checks to run

`npx tsc --noEmit`, `npm run lint`, `npm run build`, then the built home page and `/about`: check the cards' roles in the browser and take a screenshot at 375 and 1280.

## Manual test steps after release

Run Lighthouse on https://www.biswajyotidasent.com again: the "ARIA role should be appropriate for the element" item is gone.
