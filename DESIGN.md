---
name: AgencyOS
description: Operators run an AI-powered agency; clients watch the work happen.
colors:
  indicator-pink: "#FF1493"
  indicator-pink-hover: "#E0117F"
  tower-black: "#0D0D0D"
  console-black: "#1A1A1A"
  console-highlight: "#252525"
  hairline: "#2A2A2A"
  operator-grey: "#888888"
  beacon-white: "#F4F4F5"
typography:
  display:
    fontFamily: "Sora, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "clamp(2.25rem, 5vw, 3.5rem)"
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Sora, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "clamp(1.5rem, 3vw, 2.25rem)"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.015em"
  title:
    fontFamily: "Sora, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Sora, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "normal"
  label:
    fontFamily: "Sora, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "0.6875rem"
    fontWeight: 500
    lineHeight: 1
    letterSpacing: "0.06em"
  mono:
    fontFamily: "DM Mono, Fira Code, monospace"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "normal"
rounded:
  none: "0px"
  sm: "4px"
  md: "8px"
  lg: "12px"
  pill: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  "2xl": "32px"
components:
  brand-mark:
    backgroundColor: "{colors.indicator-pink}"
    textColor: "{colors.beacon-white}"
    rounded: "{rounded.none}"
    size: "32px"
  button-primary:
    backgroundColor: "{colors.indicator-pink}"
    textColor: "{colors.beacon-white}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "10px 16px"
  button-primary-hover:
    backgroundColor: "{colors.indicator-pink-hover}"
    textColor: "{colors.beacon-white}"
    rounded: "{rounded.md}"
    padding: "10px 16px"
  button-ghost:
    backgroundColor: "{colors.console-black}"
    textColor: "{colors.beacon-white}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "10px 16px"
  input-field:
    backgroundColor: "{colors.console-black}"
    textColor: "{colors.beacon-white}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "10px 14px"
  card:
    backgroundColor: "{colors.console-black}"
    textColor: "{colors.beacon-white}"
    rounded: "{rounded.md}"
    padding: "24px"
  nav-item-active:
    backgroundColor: "{colors.console-highlight}"
    textColor: "{colors.beacon-white}"
    typography: "{typography.body}"
    rounded: "{rounded.none}"
    padding: "12px 16px"
---

# Design System: AgencyOS

## 1. Overview

**Creative North Star: "The Control Tower."**

AgencyOS is the room from which one operator watches a full team of AI agents
ship client work. The interface is the tower's instrument panel: quiet by
default, every surface in service of the work it describes. Pink is the
indicator light — used sparingly, used deliberately, never spread like
decoration. When pink appears, it means *pay attention here*.

The system is dark-first because the operator lives in it. The hue scale
starts at near-black (`#0D0D0D`) and steps up in tight increments of grey
(`#1A1A1A` → `#252525`) — depth comes from those tonal steps, not from
shadows or gradients. A single hairline (`#2A2A2A`) divides surfaces when
they need to be separated. The atmospheric pink glow that exists in code
today (`pulse-glow`, `glow-card`) is permitted, but never as structure —
it's ambient, it conveys aliveness, and reduced-motion users see nothing.

Two audiences share one brand. Operator surfaces (`/dashboard`, `/agents`,
`/workflows`) lean into density and engineering-native cues; client
surfaces (`/client/*`) keep the same color discipline and typography but
pace everything more slowly. Clients should never see a console; operators
should never see a marketing page.

This system explicitly rejects three lanes the category defaults to: the
generic AI-startup template (deep purple gradient, glassmorph cards, glow
on everything), crypto / Web3 maximalism (neon-on-black drenched
gradients), and Linear-clone SaaS cream (white background, identical card
grid, hero-metric template). If anything we ship reminds someone of those,
we built the wrong thing.

**Key Characteristics:**

- Dark-first, near-black canvas with grey tonal stacking
- Single accent (Indicator Pink) used like a warning light, never wallpaper
- Engineering-forward typography: `Sora` for hierarchy, `DM Mono` for IDs / state
- Square brand mark contrasted against `rounded-md` (8px) controls
- Flat by default; real elevation reserved for floating UI; pink glow is atmosphere only
- Subtle 40px grid texture at 2% opacity behind app surfaces — the tower's reticle

## 2. Colors

A two-pole palette: a single saturated indicator against a six-step
grayscale that never claims attention.

### Primary

- **Indicator Pink** / `brand-primary` (`#FF1493`): The one accent. Used on
  primary CTA backgrounds, focus rings, the brand mark, active-state
  highlights, and live-state indicators (an agent is working, a task just
  changed). Never as a background wash, never on body text, never as the
  fill of a passive element. Hover state shifts to **Indicator Pink Deep**
  (`#E0117F`) — same hue, lower lightness.

### Neutral

- **Tower Black** / `background` (`#0D0D0D`): The canvas. Page background
  for every operator surface. Pure-black is forbidden (it crushes against
  high-DPI screens); Tower Black is the floor.
- **Console Black** / `surface` (`#1A1A1A`): Containing surfaces — cards,
  panels, input fields, nav items at rest. One tonal step above the
  background.
- **Console Highlight** / `surface-highlight` (`#252525`): Raised states
  inside surfaces — active nav items, hover backgrounds on rows, the
  expanded portion of a disclosure. The "this is selected" tonal cue.
- **Hairline** / `border` (`#2A2A2A`): Default 1px border. Divides
  surfaces, frames inputs and cards. Never thicker than 1px as a colored
  border. If you need separation past a hairline, change the surface tone
  instead.
- **Operator Grey** / `text-muted` (`#888888`): Secondary text, helper
  copy, label text, inactive icons. *Refinement target*: per the project's
  design laws, neutrals should be tinted toward the brand hue. The
  canonical OKLCH expression is `oklch(60% 0.008 350)` — currently rendered
  as pure grey; tint when next refreshed.
- **Beacon White** / `foreground` (`#F4F4F5`): Primary text on every dark
  surface. Pure white is forbidden — Beacon White preserves contrast
  without burning at high DPI.

### Named Rules

**The Indicator Rule.** Indicator Pink (`#FF1493`) covers at most **10%
of any rendered viewport**. Its rarity is what makes it function as an
indicator. If a surface feels too pink, the surface is wrong — not the
pink.

**The No-Black Rule.** `#000` and `#FFF` are forbidden. Every neutral has
a tonal step away from the absolute. Tower Black is the floor; Beacon
White is the ceiling. (When DPI-tinting the operator grey in a future
pass, lean toward the indicator hue at chroma ~0.008.)

**The Hairline Rule.** Borders are 1px or they're invisible. A 2px or
3px colored stripe is forbidden — see Don'ts.

## 3. Typography

**Display Font:** `Sora` (300, 400, 500, 600, 700, 800) with
`-apple-system, BlinkMacSystemFont, sans-serif` fallback.
**Mono Font:** `DM Mono` (300, 400, 500) with `Fira Code, monospace`
fallback.

**Character:** Sora is a geometric sans with confident vertical strokes
and tight tracking at heavy weights — well-suited to dark surfaces where
its rounded counters keep extra-bold weights from feeling brutal. DM
Mono is a humanist monospace used exclusively for engineering-native
signals (IDs, hashes, code, status codes), never for body or display
type.

### Hierarchy

- **Display** (Sora 800, `clamp(2.25rem, 5vw, 3.5rem)`, line-height
  1.05, letter-spacing -0.02em): Auth page titles, marketing-grade
  headlines on the eventual brand surface. Used sparingly inside the app.
- **Headline** (Sora 700, `clamp(1.5rem, 3vw, 2.25rem)`, line-height
  1.1, letter-spacing -0.015em): Page titles (`Good morning, Paul`).
  Once per page, no exceptions.
- **Title** (Sora 600, `1.125rem`, line-height 1.25, letter-spacing
  -0.01em): Section labels, card headings, modal titles.
- **Body** (Sora 400, `0.875rem` (14px), line-height 1.5): Default text
  size for the app. Cap line length at 65–75ch in any long-form region.
- **Label** (Sora 500, `0.6875rem` (11px), line-height 1, letter-spacing
  0.06em, **UPPERCASE**): Metadata, feature pills, badge text. The only
  place in the system uppercase is permitted.
- **Mono** (DM Mono 400, `0.8125rem` (13px), line-height 1.5): IDs,
  hashes, file paths, status codes, code snippets. The presence of
  monospace text *means something* — it signals machine-generated or
  engineering-native data.

### Named Rules

**The Heavy-Weight Rule.** Sora 800 is reserved for Display only. Use 700
for Headlines, 600 for Titles. Avoid 900 — the font is loaded only up to
800; 900 falls back and breaks the rhythm.

**The Mono-As-Signal Rule.** DM Mono never appears as decoration. Every
monospace string in the UI is engineering-native data the operator may
need to copy, paste, or reference exactly. Decorative monospace headings
("/// FEATURES ///") are forbidden — they fake terminal energy without
serving the user.

## 4. Elevation

Flat by default. The system layers depth through six tonal steps
(`#0D0D0D` → `#1A1A1A` → `#252525`) and a single hairline — not through
shadows. Shadows appear only for **floating UI** that escapes its parent
container's tonal context (popovers, dropdowns, modals). The atmospheric
pink glow is a separate concept — it is not elevation, it is *aliveness*,
and it never indicates depth.

### Shadow Vocabulary

- **Elevation 0** (`box-shadow: none`): All surfaces at rest. Cards,
  panels, sidebar, dashboard tiles.
- **Elevation 1** (`box-shadow: 0 1px 2px rgba(0, 0, 0, 0.4), 0 0 0 1px
  rgba(255, 255, 255, 0.02)`): Hover state on raised surfaces. The
  hairline-equivalent ring inside the shadow keeps the edge visible
  against the dark canvas.
- **Elevation 2** (`box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5), 0 0 0 1px
  rgba(255, 255, 255, 0.04)`): Dropdowns, popovers, tooltips. Surfaces
  that escape their parent's tonal context.
- **Elevation 3** (`box-shadow: 0 24px 64px rgba(0, 0, 0, 0.7), 0 0 0 1px
  rgba(255, 255, 255, 0.06)`): Modals, dialogs, full-screen overlays.
  The strongest shadow in the system; appears at most once per visible
  state.

### Atmospheric Glow

- **Accent Glow** (`box-shadow: 0 0 30px rgba(255, 20, 147, 0.15), 0 0
  60px rgba(255, 20, 147, 0.05)`): Used on the live-state pulse animation
  for cards representing in-flight agent work. Disabled when
  `prefers-reduced-motion` is set. **Glow is not elevation.** It conveys
  that something is alive; it does not convey that it is on top.

### Named Rules

**The Flat-By-Default Rule.** No shadow on resting surfaces. If a card
needs to feel "raised" without floating, change its tonal step (Console
Black → Console Highlight), don't add a shadow.

**The Glow-Is-Atmosphere Rule.** Pink glow is never structural — it
indicates state (working, active, live), not depth. If something needs
to feel elevated, use the shadow vocabulary; if it needs to feel alive,
use the glow.

## 5. Components

Tactile and confident: every interactive surface has weight and clear
state. Resting state is calm; hover and focus respond immediately;
active states commit.

### Brand Mark

- **Shape:** Square, `rounded.none` (0px). The mark's hard edges are the
  identity — it deliberately fights against the soft-rounded controls
  elsewhere in the system. **Never round the mark.**
- **Color:** Indicator Pink (`#FF1493`) background, Beacon White (`#F4F4F5`)
  letterform.
- **Letterform:** "A" (full), "AO" (compact) — Sora at the heaviest weight
  available (800), with tight tracking. Inline SVG or as a CSS-only block
  for the favicon route at `src/app/icon.tsx`.

### Buttons

- **Shape:** `rounded.md` (8px) — the system's universal control radius.
- **Primary:** Indicator Pink background, Beacon White text, padding
  `10px 16px`, Body typography, font-weight 600. Hover: shift background
  to Indicator Pink Deep (`#E0117F`); never animate scale or translate.
- **Ghost:** Transparent background with Hairline border (1px), Beacon
  White text. Hover: Console Highlight (`#252525`) fill, border stays.
- **Destructive:** Reserved for irreversible actions. Use a desaturated
  red (`#dc2626`) as background; same shape and typography as Primary.
- **Focus state (all variants):** `box-shadow: 0 0 0 2px rgba(255, 20,
  147, 0.4)` ring around the button. Keyboard-visible only
  (`:focus-visible`); does not appear on mouse interaction.

### Inputs / Fields

- **Shape:** `rounded.md` (8px).
- **Resting:** Console Black background, Hairline border (1px), Beacon
  White text. Placeholder uses Operator Grey at 60% opacity.
- **Focus:** Border shifts to Indicator Pink at 60% opacity; a 1px ring
  in Indicator Pink at 30% opacity surrounds it (the existing
  `focus:border-[#FF1493]/60 focus:ring-1 focus:ring-[#FF1493]/30`
  pattern). No scale change, no glow.
- **Error:** Border shifts to `#dc2626` at 60% opacity, error label
  appears below the field with `aria-describedby` linkage.
- **Disabled:** Console Black background remains, text drops to Operator
  Grey, cursor `not-allowed`. Never grey-out by reducing opacity — that
  fails contrast.

### Cards / Containers

- **Shape:** `rounded.md` (8px).
- **Background:** Console Black (`#1A1A1A`).
- **Border:** Hairline (`#2A2A2A`), 1px.
- **Padding:** `24px` (`spacing.xl`) default; tighten to `16px` for dense
  data lists.
- **Shadow:** None at rest (see Flat-By-Default Rule). Hover may step the
  background to Console Highlight; floating cards use Elevation 2.
- **Nesting:** Cards inside cards are forbidden. Use a divider hairline
  to subdivide a card's interior instead.

### Navigation

- **Sidebar shell:** `w-64` (256px) on the left, `border-r` (Hairline),
  Tower Black background.
- **Resting item:** Body typography, Operator Grey text, 12px vertical
  padding, 16px horizontal padding. No border, no background.
- **Hover:** Background steps to Console Highlight at 50% opacity, text
  shifts to Beacon White. Icon stays Operator Grey.
- **Active:** Background is solid Console Highlight, text is Beacon
  White, icon is Indicator Pink. **No side-stripe border.** The active
  state's tonal lift + the pink icon is the signal. (See Don'ts: the
  existing `border-l-2 border-[#FF1493]` pattern is the violation to
  remove.)
- **Mobile:** Sidebar collapses behind a hamburger; the trigger lives in
  the top-left and uses Ghost button styling.

### Status Pills / Badges

- **Shape:** `rounded.pill` (9999px) for status; `rounded.sm` (4px) for
  feature tags.
- **Style:** Label typography (uppercase, 11px, tracked 0.06em).
- **State colors:** Working / Active → Indicator Pink at 15% background
  with full-color text. Idle / Ready → Operator Grey at 15% background.
  Error → `#dc2626` at 15%. Offline → Hairline background, Operator Grey
  text.
- **Never:** A status pill that uses color as its only signal — every
  pill must carry text *or* an icon alongside its tint.

## 6. Do's and Don'ts

### Do:

- **Do** use Indicator Pink (`#FF1493`) as a single, deliberate accent —
  primary CTA, focus ring, brand mark, live-state indicator. Treat its
  appearance like an indicator light: rare, meaningful, attention-grabbing.
- **Do** lean into engineering-native cues — DM Mono for IDs, visible
  state, monospace status codes — on operator surfaces. They earn the
  builder's trust.
- **Do** pace client surfaces (`/client/*`) more slowly than operator
  surfaces: lower information density, larger touch targets, fewer
  unexplained IDs. Same brand, different attention budget.
- **Do** layer depth through tonal steps (`#0D0D0D` → `#1A1A1A` →
  `#252525`) and a single 1px hairline. Reserve shadows for floating UI
  that escapes its parent's surface context.
- **Do** keep the brand mark square (`rounded.none`). The hard edges
  against `rounded.md` (8px) controls is the system's signature
  contrast.
- **Do** respect `prefers-reduced-motion` — disable the `pulse-glow`,
  `fade-in`, and `slide-up` animations entirely when set.
- **Do** label every status by pairing color with text or icon. Color is
  never the sole signal.

### Don't:

- **Don't** use a deep-purple-to-cyan gradient, glow-on-everything, or
  chatbot-bubble UI. That's the generic AI-startup template and AgencyOS
  refuses it by name.
- **Don't** use glassmorphism (`backdrop-filter: blur(...)`) on cards,
  panels, or modals. The crypto / Web3 maximalism lane is closed.
- **Don't** use `background-clip: text` with a gradient. The existing
  `.gradient-text` class in `src/app/globals.css` is a violation of the
  impeccable absolute bans; it should be removed when next touched.
- **Don't** use side-stripe borders thicker than 1px as accents (`border-left:
  3px`, `border-left-2`). The existing `border-l-2 border-[#FF1493]`
  active-nav pattern in `Sidebar.tsx` and the `.pink-bar::before` rule in
  `globals.css` are violations — migrate to a tonal-fill active state.
- **Don't** wrap everything in `max-w-7xl mx-auto` containers. Most app
  pages should bleed to the sidebar; only long-form content benefits from
  a constrained column.
- **Don't** ship cream-and-cards. White / cream backgrounds, identical
  rounded card grids, the hero-metric template (big number + small label
  + supporting stats) are the Linear-clone reflex. Refuse them.
- **Don't** introduce `#000` or `#FFF`. Tower Black and Beacon White are
  the absolutes.
- **Don't** spread Indicator Pink past ~10% of any rendered viewport. If
  the surface feels too pink, the surface is wrong, not the pink.
- **Don't** use em dashes in body copy. Commas, colons, semicolons,
  periods, or parentheses do the job without the typographic punch.
- **Don't** fake terminal energy on client surfaces. Decorative monospace
  ("/// PROJECT ///") is forbidden everywhere; on `/client/*` it's
  especially wrong because the audience reads it as noise.
