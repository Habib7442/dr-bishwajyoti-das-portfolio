# CMS phase 1: admin foundation + My Profile & Chamber

Parent plan: `prompts/cms.md` (approved). The owner approved this phase with a design reference: a healthcare admin dashboard screenshot.

## Goal

Create `E:\Web Dev\dr-biswajyoti-das-admin`, with:
- Clerk login (invite only, admin check)
- a Sanity server client
- the panel shell styled like the reference
- a **Dashboard** with real numbers (no fake charts)
- **Publish website** (Vercel Deploy Hook)
- a **My Profile & Chamber** editor with photo upload
- a seed script that imports today's site content into Sanity
- `SETUP.md` (Sanity + Clerk + Vercel guide)

The site reading content from Sanity starts once the seed has run against the real project (phase 2).

## How I read the reference

- **Sidebar:** a full-height left sidebar with a deep navy→indigo vertical gradient and a faint dot pattern at the bottom. The brand is at the top with a collapse icon. Under it, a workspace pill, then grouped menus with small uppercase group labels (MAIN MENU, FINANCE…). The active item is a white rounded pill with dark text; the other items are white text with outline icons.
- **Top bar:** white, with a search field (⌘K hint), and notification and avatar icons on the right.
- **Content:** on a light grey-blue page background, a greeting line ("Hey … – …") with a period select and a blue primary button on the right.
  - a single white card split into 4 stat cells (coloured rounded icon tile, label, big number, green/red delta pill)
  - below it, white cards with titles + select, and a table with soft status pills (green Active / amber Pending)
- **Shapes:** 12–16px card radius, 1px light borders, no heavy shadows, Inter-like sans.

**Mapping to this project:**
- navy `#13315C` → deep indigo for the sidebar gradient
- sky `#4CB8E8` / blue for primary buttons
- status pills: green = Published, amber = Draft / Not filled in
- no revenue or patient numbers (we don't have them, and we never invent data): the stat cells count real content

## Layout and behaviour

- **≥1024px:** sidebar 264px, fixed. The collapse button shrinks it to a 76px icon rail (remembered in localStorage).
- **<1024px:** the sidebar is hidden, and the top bar shows a menu button that opens the sidebar as a slide-in sheet (focus trapped, Esc closes).
- **Content padding:** 16px on mobile, 24px at md, 32px at lg. Stat cells: 1 column at 375, 2 at 768, 4 at 1280+.
- **Forms:** one column on mobile, two columns for short fields at md+. A sticky Save bar sits at the bottom.
- **Search:** filters the panel's pages (quick jump), and ⌘K / Ctrl+K focuses it.

## Data (Sanity, private dataset)

- `settings` (id `settings`): the doctor and chamber fields, `schedule[]`, `social`, `portrait` (image + alt)
- `publishLog` documents: who, when, ok, message
- **Seed:** `settings`, `service`, `hub`, `condition`, `faq`, `review`, `reviewSummary` and `galleryItem` from the site's `data/*.ts`. Images are uploaded from `public/`. The seed is idempotent (fixed ids, `createOrReplace`).

## Security

- `proxy.ts` (`clerkMiddleware`): public routes are `/sign-in`, `/not-authorized` and `/__clerk`. Everything else needs a session **and** an admin check (`ADMIN_CLERK_USER_IDS`, or Clerk `publicMetadata.role === "admin"`).
- Every Server Action calls `requireAdmin()` again. Sanity tokens and the deploy hook are server-only (`server-only` import).
- zod validates all input. Uploads: JPG, PNG or WebP, ≤ 5 MB, alt text required.

## Accessibility

- Labels on every field, errors under the field (`aria-describedby`) and an alert summary.
- `aria-label` on icon buttons, `aria-current` on the active nav item.
- Visible focus rings, 44px touch targets, 16px inputs.

## Checks

- `npx tsc --noEmit`, `npm run lint`, `npm run build` in the admin project
- With keys: sign in, see the dashboard, edit the fee, save, Publish, and confirm the deploy is triggered. A non-admin account goes to `/not-authorized`.
