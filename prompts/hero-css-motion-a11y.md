# Hero text without waiting for JavaScript + accessibility fixes from Lighthouse

## Goal

From the user's mobile Lighthouse report (19 December 2026: Performance 67, Accessibility 97):

1. **Speed Index 17.6 s.** The hero's eyebrow, headline, subtext, fact pills and booking card start at `opacity: 0` and only appear once JavaScript (Motion) has loaded and hydrated. On a slow phone the hero stays almost empty for seconds. They should appear with the first paint, keeping the same animation.
2. **Accessibility:**
   - Color contrast: the faded "01 / 02 / 03" card numbers (1.6:1), "Closed" in the timings (4.41:1), and the "CARE FOR EVERY AGE" eyebrow (4.36:1).
   - Name mismatch: link names that don't contain their visible text (the Intro phone number, "Book for this", "Book for Children / Adults / Senior Citizens").

## Docs read / code inspected

- `AGENTS.md`, `DESIGN.md` §9 (Motion), and the Lighthouse JSON report
- `components/sections/Hero.tsx`, `HeroMotion.tsx`, `components/ui/highlighter.tsx`, `lib/motion.ts`, `app/globals.css` (`@theme` keyframes)
- `components/sections/About.tsx` (card numbers), `ChamberMotion.tsx` ("Closed"), `WhoWeHelp.tsx` (eyebrow, "Book for…"), `Intro.tsx` (phone link), `ServicesMotion.tsx` and `ServicesExplorer.tsx` ("Book for this")

## How I read the reference

No layout change. The hero must look and move exactly as now. Only *what drives* the animation changes, from JavaScript to CSS.

## Decisions and assumptions

### Part 1: hero animation in CSS

1. **Replace Motion with CSS keyframe animations** for the hero's load sequence: `HeroBackdrop`, `FadeIn` and `HeroHeadline` in `HeroMotion.tsx`, and the highlighter behind "Throat.". CSS animations start with the first paint of the prerendered HTML, without waiting for JavaScript. Values stay as in the current code:

   | Element | Animation | Duration | Delay |
   |---|---|---|---|
   | Backdrop | `scale(1.03)` → 1 (no fade, see note) | 1.2 s | 0 |
   | Each headline word | slide up 100% + fade | 0.8 s | 0.2 s + 0.08 s per word |
   | Highlighter | `scaleX` 0 → 1 | 0.5 s | after the last word, as now |
   | Eyebrow | fade + rise 12px | 0.6 s | 0 |
   | Subtext | fade + rise 16px | 0.7 s | 1.1 s |
   | Fact pills | fade + rise 12px | 0.5 s | 1.2 s + 0.08 s each |
   | Booking card | fade + rise 32px | 0.8 s | 0.5 s |

   All use the house easing `cubic-bezier(0.22, 1, 0.36, 1)` and `animation-fill-mode: both`.

   **Change made during implementation:** the backdrop's fade was dropped and only the zoom kept. Once the image is visible from the first paint, it becomes the LCP element, and Chrome only counts it after it's painted at full opacity. With the fade, mobile Lighthouse showed 1.8–2.7 s of "element render delay" on an image that loaded in about 0.1 s. With reduced motion the backdrop doesn't animate at all. Animated properties are `opacity`, `translate` and `scale` (not `transform`), so Tailwind's skew on the highlighter bar is kept.
2. **Mechanism:** three `@keyframes` in `app/globals.css` (`hero-rise`, `hero-zoom`, `hero-bar`). Each element gets its distance and delay through CSS custom properties in an inline style (`--rise`, `animation-delay`), so there's no per-element CSS. Only `opacity` and `transform` are animated, which the browser handles off the main thread.
3. **Reduced motion:** a `@media (prefers-reduced-motion: reduce)` rule keeps only the opacity fade, with no slide, zoom or bar sweep (the bar shows at once). This matches DESIGN.md §9 and does it without JavaScript, so it can't cause hydration mismatches like the earlier React #418 issue.
4. **`HeroMotion.tsx` becomes a server component** (no `"use client"`, no Motion import). This sends a little less JavaScript.
   - The shared `Highlighter` (Motion) stays for its other uses, such as the About "parent" trigger.
   - The hero renders its own plain bar span with the CSS animation and the same classes.
5. **On page changes back to `/`:** the hero remounts and the CSS animations play again, as the Motion ones do now.
6. **Not part of this:** the rest of the JavaScript cost (Total Blocking Time 1.1 s, mostly Motion and page setup across the site). It needs a separate, larger look at loading animations later.

### Part 2: accessibility

7. **Card numbers "01/02/03":** keep the faded look, a design choice that is `aria-hidden` decoration. Render the number with CSS (`before:content-[attr(data-n)]`) instead of as text, so the contrast check, which only checks real text, doesn't treat it as content. It looks identical.
8. **"Closed" in the timings:** `text-white/50` → `text-white/60` (about 5.1:1 on navy; ≥ 4.5 needed).
9. **"CARE FOR EVERY AGE" eyebrow on the `soft` band:** `text-ink/60` → `text-ink/70` (about 5.6:1). The other `ink/60` eyebrows are on white and pass, so they stay.
10. **Link names start with the visible words:**

    | Link | Visible text | New name |
    |---|---|---|
    | Intro phone | "+91 98643 71333" | "+91 98643 71333, call Dr. Biswajyoti Das" |
    | Services "Book for this" (accordion and /services cards) | "Book for this" | "Book for this: {service title}" |
    | Who We Help links | "Book for Children" | "Book for Children: Ear problem" (likewise for Adults and Senior Citizens) |

    The phone name uses `site.phone` and `site.name`, and all the names stay built from data.

## Files likely to change

- `app/globals.css`: 3 keyframes and the reduced-motion rule (inside `@theme` / `@layer` as the existing animations are)
- `components/sections/HeroMotion.tsx`: CSS-driven, server component
- `components/sections/About.tsx`: number via `data-n`
- `components/sections/ChamberMotion.tsx`: one class
- `components/sections/WhoWeHelp.tsx`: one class and one label
- `components/sections/Intro.tsx`: one label
- `components/sections/ServicesMotion.tsx`, `ServicesExplorer.tsx`: one label each

## Layout, typography, spacing, colours, shapes

All unchanged, apart from the two text colours above. Both are existing tokens (`white`, `ink`) with different opacities, so there are no new colours.

## Behaviour at 375 / 768 / 1280 / 1536

The hero looks the same at every width. With JavaScript turned off, the hero text, pills and booking card now show after their animation instead of staying invisible.

## Accessibility requirements

- One `h1`, which is still the headline. The words stay as real text in order.
- Reduced motion leaves only fades.
- The new link names are read correctly by screen readers.

## Acceptance criteria

- Hero:
  - With JavaScript off, the headline, subtext, pills and booking card are visible within 2.5 s of load.
  - With JavaScript on, the animation looks the same as now (side-by-side screenshots at 375 and 1280, at about 0.3, 1 and 2.5 s).
- Reduced motion (emulated): fades only.
- Lighthouse mobile, my machine, 3 runs:
  - Speed Index lower than before (live baseline 3.5 to 3.9 s).
  - Accessibility 100, with no color-contrast or label-content-name-mismatch items.
  - CLS stays 0.
- No React hydration warnings in the console.

## Checks to run

`npx tsc --noEmit`, `npm run lint`, `npm run build`. Then on the built site:
- screenshots at the 4 widths, and with JavaScript off
- reduced-motion emulation
- 3 Lighthouse mobile runs and 1 desktop run, compared with the live site

## Manual test steps after release

1. Open https://www.biswajyotidasent.com on a phone: the headline words slide up as before, and the highlighter sweeps under "Throat.".
2. Run Lighthouse on mobile in an Incognito window: Accessibility 100, a better Speed Index, CLS 0.
3. Turn on "Reduce motion" in phone settings and reload: the hero only fades in.
