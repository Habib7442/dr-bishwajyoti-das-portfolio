# DESIGN.md — Dr. Biswajyoti Das, ENT & Allergy Specialist

The design system for this site. Read it before you build or change any component. If a choice isn't covered here, follow `/reference/design.png`.

---

## 1. Design direction

**Mood:** warm, friendly, confident. It should feel like a modern boutique clinic, not a cold hospital.
**Feel:** big type, bold blocks of color, soft organic shapes, lots of breathing room.
**Key idea:** every section is a full-width **colored band**. The page reads as a stack of colored slabs, and the color changes from one section to the next.

Do:
- Very large headlines that are allowed to run off the edge
- Round blob, arch and circle image masks
- One accent word per heading
- Pill-shaped buttons only

Don't:
- No gradients on backgrounds (the only exception is the dark overlay on the hero photo)
- No drop shadows on cards; use flat color only
- No sharp-cornered images
- No colors outside the navy + sky tokens (no extra blues, no gradients)
- No more than 2 band colors in a row that look alike

---

## 2. Color tokens

The palette is **"Trust navy + sky"**, a clean white and navy-blue look the doctor asked for. It replaced the original rust/lime palette from the reference. Tokens live in `@theme inline` in `app/globals.css`, and that file is the source of truth. Never use raw hex values in components.

| Token | Hex | Use |
|---|---|---|
| `primary` | #13315C | brand navy: headings, buttons, dark bands (Intro, Chamber, Reviews, Footer) |
| `primary-dark` | #0D2340 | hover on navy buttons |
| `accent` | #4CB8E8 | sky: accent words and details **on navy**, the CTA band, the "See All" circle |
| `accent-light` / `accent-dark` | #9ED8F5 / #2A9BD0 | accent hover states |
| `base` | #F5F8FC | light page background (Hero, Services, pages) |
| `section` | #DCE8F7 | About band |
| `soft` | #EAF1FA | Who We Help band |
| `tint-1` / `tint-2` / `tint-3` | #E6F4FB / #FFF4E0 / #EDE9FE | card and icon-fallback tints |
| `ink` | #0D1B2E | body text on light backgrounds |

**Reading older sections of this file:** some later sections still use the original token names. Map them like this:

| Old name | Current token |
|---|---|
| rust | `primary` |
| rust-dark | `primary-dark` |
| lime | `accent` |
| cream | `base` |
| lavender | `section` |
| lilac | `soft` |
| peach / butter / sky blobs | `tint-*` |

### Section order
| # | Section | Background | Heading | Body | Accent |
|---|---|---|---|---|---|
| 1 | Hero | ear illustration on `base` | primary | ink/80 | accent highlighter behind text |
| 2 | Intro statement | primary | white | white/80 | accent word + rotating badge (outline) |
| 3 | Services | base | primary | ink | accent ✳ |
| 4 | About doctor | section | primary | ink/80 | accent highlighter, marquee ribbon |
| 5 | Chamber & timings | primary | white | white/80 | accent (fee, today's hours) |
| 6 | Who we help | soft | primary | ink | — |
| 7 | Reviews | primary | white | white/80 | accent word |
| 8 | FAQ | white | primary | ink/75 | — |
| 9 | CTA | accent | primary | primary | navy button |
| 10 | Footer | primary | white | white/60–80 | accent links |

### Contrast rules (WCAG AA, measured)
- **Sky (`accent`) text only on navy (`primary`)**, at 5.75:1. Never use sky text on white, `base`, `section` or `soft`: it is 2.1–2.25:1 there and fails. On light backgrounds sky is used only as a highlighter or decoration *behind* or *beside* navy text.
- **No white text on `accent` or `section`** (2.25:1 and 1.24:1). Text on the sky CTA band is navy (5.75:1).
- Navy on `base`, `section`, `soft`, white or `accent` passes, so use it freely.
- `accent-dark` on white is 3.14:1, so use it only for 24px+ text or icons.

---

## 3. Typography

| Role | Font | Weight | Desktop | Mobile | Tracking | Line-height |
|---|---|---|---|---|---|---|
| Display (hero h1) | Bricolage Grotesque | 500 | 96px | 48px | -0.04em | 0.95 |
| Mega title ("Our Services ✳") | Bricolage Grotesque | 600 | 128px | 56px | -0.04em | 0.9 |
| H2 | Bricolage Grotesque | 500 | 64px | 36px | -0.03em | 1.0 |
| H3 (service rows) | Bricolage Grotesque | 400 | 48px | 28px | -0.02em | 1.1 |
| H4 (card titles) | Bricolage Grotesque | 500 | 22px | 20px | -0.01em | 1.2 |
| Body | Inter | 400 | 15px | 14px | 0 | 1.6 |
| Small / meta | Inter | 400 | 12px | 12px | 0.01em | 1.5 |
| Nav links | Inter | 500 | 11px uppercase | — | 0.08em | 1 |
| Review quote | Instrument Serif | 400 | 17px | 16px | 0 | 1.5 |
| Review headline | Bricolage Grotesque | 500 | 18px | 17px | -0.01em | 1.25 |

- Load the fonts with `next/font/google` and expose them as CSS variables: `--font-display`, `--font-body`, `--font-serif`.
- Use `clamp()` for every display size, e.g. `font-size: clamp(3rem, 8vw, 6rem)`.
- Keep body text blocks narrow: `max-width: 34ch` for intro paragraphs (as in the reference), `60ch` elsewhere.
- Accent word pattern: `<span className="text-lime">Care</span>`. Use one accent per heading at most.

---

## 4. Layout & spacing

- **Container:** `max-width: 1200px`, side padding `24px` (mobile) / `64px` (desktop).
- **Section padding:** `py-24 md:py-36`.
- **Spacing scale:** 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64 / 96 / 144 px. Don't use other values.
- **Grid:** 12 columns, 24px gutter. Text usually sits on columns 1–7 and images on 8–12.
- Mega titles may break out of the container to the right (`mr-[-20vw]`, `whitespace-nowrap`, `overflow-hidden` on the section).
- **Breakpoints:** `sm 640` · `md 768` · `lg 1024` · `xl 1280` · `2xl 1536`.

---

## 5. Shapes & radii

| Element | Radius / shape |
|---|---|
| Buttons, tags, nav pill | `rounded-full` |
| Cards (who-we-help, reviews) | `24px` |
| Service large image | `24px` (20px on mobile), 16:10 |
| Service thumbnail | `12px` (`rounded-xl`), 140×72 |
| Doctor portrait (about) | full circle on a colored disc |
| Chamber photo | **arch**: `border-radius: 999px 999px 999px 999px / 50% 50% 50% 50%`, or a tall pill shape with a thin lime outline offset by 8px |
| Who-we-help images | one big soft corner per card (120px; others 22px): children top-right, adults top-left, seniors bottom-right. No blobs or circles (client request) |
| Services → About transition | full-width SVG ellipse; the cream band curves down into lavender |

Keep the reusable shapes in `components/shapes/`: `BlobMask.tsx`, `ArchFrame.tsx`, `CurveDivider.tsx`.

---

## 6. Components

### Buttons
```
Primary (on dark):  bg-lime text-rust  h-11 px-6 rounded-full text-[13px] font-medium
                    hover: bg-lime-dark, translate-y-[-1px]
Primary (on light): bg-rust text-white  same sizing   hover: bg-rust-dark
Outline (on dark):  border border-white/60 text-white   hover: bg-white/10
Icon circle:        size-10 rounded-full  (prev = outline, next = filled lime)
Big round CTA:      size-24 rounded-full bg-lime text-rust ring-8 ring-lime/30 ("See All")
```
Every button needs a visible focus ring: `focus-visible:ring-2 ring-offset-2 ring-rust` (or ring-lime on dark).

### Rotating badge
- An SVG circle with text along a path: "ENT • ALLERGY • SILCHAR • ENT • ALLERGY •"
- Size 112px (desktop) / 80px (mobile), lime fill, rust text, ear icon in the center.
- `animation: spin 20s linear infinite`; stop it when `prefers-reduced-motion` is on.

### Service row
- Thin `--line` borders top and bottom, row height 88px (mobile) / 104px (desktop).
- Title on the left (Bricolage 400, `clamp(1.6rem, 3.4vw, 2.75rem)`, rust), thumbnail on the right (140×72, 12px radius; a lime + toggle on mobile).
- **Open state** (click/tap): short description (Inter 15px, max 40ch) + "Book for this →" on the left, large 16:10 image (24px radius) on the right.
- Only one row is open at a time; the first one is open by default.

### Doctor highlight card (About carousel)
- 220px wide, white/15 bg on lavender, 24px radius, 24px padding.
- Icon in a lime circle on top, H4 title, then 1–2 lines of small text.
- Scroll-snap horizontal track, prev/next controls on the top right.

### Who-we-help card
- White bg, 28px radius, 16px padding (32px bottom), flat (no border, no shadow).
- Image panel on top (aspect 4/3; 16/10 on mobile) with a peach / butter / sky background and the one-big-corner shape from §5.
- Centered H4-style rust title (26px), 2 lines of small ink/75 text, condition tags in the card's colour tint, then a "Book for … →" link.

### Review card
- White bg, 24px radius, 24px padding.
- Tag pill on top: Ear = butter, Nose = lilac, Throat = sky, Allergy = peach; 11px text.
- Headline (Bricolage), quote (Instrument Serif), then a footer with the name on the left and ★★★★★ in rust on the right.

### Navbar
- Transparent over the (light) hero; rust wordmark and links (Inter 11px uppercase, 0.08em). Hover: `rust-dark` + 2px lime underline.
- After 80px of scroll: `bg-cream/85 backdrop-blur-md border-b border-rust/10`, text stays rust, height shrinks from 80px to 64px.
- Mobile: rust hamburger icon; full-screen rust overlay menu with white links in Bricolage 40px, staggered in.

### Hero booking card
- `components/sections/BookingCard.tsx`: white, 28px radius, `border-rust/10`, no shadow, max 440px, right-aligned in cols 8–12.
- Inputs `h-12 rounded-2xl bg-cream border-rust/15`, 16px text (no iOS zoom); labels Inter 12px/500 rust; errors 12px rust under the field.
- Problem chips are a radiogroup (arrow keys); submit is a full-width rust pill "Book on WhatsApp" that opens wa.me with a prefilled message.

### Floating WhatsApp button
- Mobile only, bottom-right, 56px lime circle, rust icon, hidden while the CTA band is in view.

---

## 7. Iconography
- Lucide React, stroke width 1.5, size 20 (24 inside lime circles).
- Custom ENT glyphs (ear, nose, throat, allergy leaf) go in `components/icons/` as simple single-stroke SVGs that match Lucide's style.
- Decorative ✳: the Unicode `✳` character in lime, set at the heading's font size.

---

## 8. Imagery
- **Tone:** warm, bright, natural light, real people smiling. Avoid cold blue hospital shots.
- **Subjects:** ENT exams (otoscope, endoscope), the doctor talking to patients, children with parents, older adults.
- Don't use photos with visible blood, needles or surgery.
- Hero: light pastel anatomical ear illustration (`public/images/hero-ear-cool.webp`, 2400×1350 recommended), `object-position: 55% 50%`, with a 4% grain overlay.
- Every image goes through `next/image` with `sizes` set; the hero uses `priority`.
- Swap in the doctor's real photos before launch (all image paths live in `data/site.ts`).

---

## 9. Motion

| Element | Animation | Duration | Easing |
|---|---|---|---|
| Hero background | fade + scale 1.06 → 1 | 1.6s | same |
| Hero headline | each word slides up 100% + fade in, 0.08s stagger | 0.8s | `[0.22, 1, 0.36, 1]` |
| Hero highlighter | lime bar scaleX 0 → 1 after the last word | 0.5s | same |
| Booking card | fade + rise 32px, delay 0.5s | 0.8s | same |
| Section content | fade + rise 32px on view (once, 20% visible) | 0.7s | same |
| Cards in a row | stagger 0.1s | 0.6s | same |
| Service row open | height auto + image scale 0.95 → 1 | 0.5s | same |
| Buttons hover | translateY -1px, bg shift | 0.2s | ease-out |
| Badge | rotate 360° | 20s | linear, infinite |
| Navbar shrink | height + bg | 0.3s | ease-out |

Put shared variants in `lib/motion.ts` (`fadeUp`, `stagger`, `wordReveal`).
When `prefers-reduced-motion: reduce` is on, turn off translate/rotate and keep only the opacity fades.

---

## 10. File structure
```
app/
  layout.tsx        fonts, metadata, JSON-LD
  page.tsx          assembles the sections
  globals.css       @theme tokens, base styles
  sitemap.ts  robots.ts  opengraph-image.tsx
components/
  sections/         Hero, Intro, Services, About, Chamber, WhoWeHelp, Reviews, Faq, Cta, Footer
  ui/               Button, Pill, RotatingBadge, IconButton, Carousel
  shapes/           BlobMask, ArchFrame, CurveDivider
  icons/            Ear, Nose, Throat, Allergy
data/
  site.ts           all content + image paths
lib/
  motion.ts
reference/
  design.png
```

---

## 11. Accessibility checklist
- One `h1` (in the hero); section titles are `h2`.
- All images have meaningful `alt` text; decorative shapes use `aria-hidden`.
- Carousels: buttons have `aria-label`s, the track can be scrolled with the keyboard, and nothing autoplays.
- The service accordion uses `button` + `aria-expanded` + `aria-controls`.
- Tap targets are at least 44×44px.
- Text never sits directly on a photo without the overlay.