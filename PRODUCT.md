# Product

## Register

product

> Note: a brand surface (marketing landing, pricing, etc.) is expected later.
> When that work lands, override the register per task. `product` is the default
> because every shipped surface today (`/dashboard`, `/agents`, `/projects`,
> `/workflows`, `/clients`, `/settings`, `/auth/*`) is app UI.

## Users

**Primary**: the operators of a single agency — me and my team — running our
own client work through AgencyOS. This is an internal tool first.

**Secondary**: agency clients who land on `/client/*` to watch the agents work
on their project. They are not power users. They do not know what a tenant is.
They want to see proof that work is happening and that their project is moving.

Operators live inside the tool all day. Clients drop in to check on a project,
maybe leave feedback, then leave. The two contexts share a brand language but
have different attention budgets — operators tolerate density, clients need
clarity.

## Product Purpose

AgencyOS turns one or two operators into a full agency by running specialized
AI agents (PM, frontend, backend, designer, QA, research, social, coordinator)
against client projects, and exposing the work transparently to both sides.

**The single most important outcome**: when a client opens their portal, they
see agents *doing the work* — not a status badge that says "in progress."
Tasks updating, outputs landing, conversations happening, files appearing.
The transparency *is* the value prop. If it feels like a black box with a
dashboard layer on top, we have built the wrong product.

For operators, the win is fewer meetings, faster turnarounds, and visibility
into what every agent is doing without asking. "Your next project deserves 8
agents, not 8 meetings" is the canonical promise.

## Brand Personality

Three words: **engineering-forward, confident, fast.**

- **Engineering-forward**: built by builders for builders. Monospace where it
  carries meaning (IDs, hashes, code, command surfaces). No decorative
  gradients. No emoji as visual flourish. The product looks like the kind of
  thing the people who made it would actually use.
- **Confident**: we don't apologize for the product, we don't soften the copy,
  we don't pad with "AI-powered" or "next-generation." The accent color is
  DeepPink — a commitment, not a safe choice. Copy is dry, direct, a little
  wry. The existing line *"Your next project deserves 8 agents, not 8 meetings"*
  is the voice.
- **Fast**: speed is the product, so the UI should never out-pace the work it
  describes. No loading spinners pretending to think. No animations that slow
  the user down. Latency-to-next-action beats visual flourish, always.

## Anti-references

What AgencyOS must explicitly NOT look like:

- **The generic "AI startup" template.** Deep purple + cyan gradient + glow +
  chatbot bubble UI + "✨ AI-powered" copy. This is the dominant lane right
  now and it's where unmodified taste defaults. Refuse it.
- **Crypto / Web3 maximalism.** Glassmorphism cards, neon-on-black gradient
  walls, hero pages drenched in radial gradients. The leftover `Rango Design
  System` JSON at the repo root is exactly this aesthetic — ignore or delete
  it. (Leftover scaffold, not the actual brand.)
- **Generic SaaS cream + card grids.** White / cream background, identical
  rounded cards in a 3-column grid, the hero-metric template ("12.4M ↑ 23%
  vs last month"), every feature page wrapped in `max-w-7xl`. Linear-clone
  reflex. Refuse it.

Things that *are* on-brand for reference, not as targets to copy:
the bold-typographic confidence of Vercel and Linear marketing, the
engineering-native density of Raycast and a good terminal, the editorial
restraint of Stripe Docs.

## Design Principles

1. **Show the work, don't summarize it.** Surfaces should expose what agents
   are doing in real time — tasks updating, files appearing, conversations
   logging — not just render a "Status: In Progress" badge. If a panel can
   be replaced with a static placeholder without losing the value, we built
   the wrong panel.
2. **Speed is the product.** Latency-to-next-action beats visual flourish.
   Avoid skeleton loaders that take longer than the data does. Avoid
   transitions that the user can outrun.
3. **Built by builders.** Lean into engineering-native cues — monospace IDs,
   visible state, command-palette ergonomics, keyboard-first paths — where
   it serves a real operator. Don't fake terminal energy on client surfaces;
   that's where calm and clarity matter more.
4. **Two audiences, one brand.** Operator surfaces (`/dashboard`, `/agents`,
   `/workflows`) and client surfaces (`/client/*`) must feel like the same
   product — same color discipline, same typography, same logo — but pace
   their density differently. Operators forgive complexity; clients punish it.
5. **DeepPink is a commitment, not a wash.** `#FF1493` is the one accent.
   Used on primary CTAs, focus rings, and the brand mark. Never on every
   element. Never replaced with a softer pink "for balance." If the brand
   color feels too loud somewhere, the surface around it is too loud, not
   the brand color.

## Accessibility & Inclusion

Floor: **WCAG 2.2 AA** across operator and client surfaces.

Concrete commitments that follow from AA + the dark-first theme:

- **Contrast.** Body text on every background hits ≥4.5:1 contrast; large
  text and UI components ≥3:1. The default `#888888` muted-text on `#0D0D0D`
  background passes; verify any color tweaks before shipping.
- **Focus.** Visible keyboard focus on every interactive element. The
  current `focus:ring-1 focus:ring-[#FF1493]/30` pattern in forms is on
  brand; extend it to every clickable surface.
- **Motion.** Respect `prefers-reduced-motion`. The `pulse-glow` and
  `fade-in` animations defined in `tailwind.config.ts` should be disabled
  when reduced motion is requested.
- **Color is never the only signal.** Status indicators (busy / error /
  offline) must pair color with a label, icon, or text — not just a tinted
  dot.
- **Forms.** Every input has a visible label (no placeholder-only labels)
  and an associated error message tied via `aria-describedby`.

Client-surface specifics: clients may not be technical, may be on slower
connections, and may be on mobile. Their surfaces must be readable without
the operator's context — no unexplained IDs, no expand-only-to-find-info
patterns.
