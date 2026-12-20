# 0008 Landing motion engine

Status: Accepted
Date: 2026-12-20

## Context

The landing page is a static marketing surface inside the App Router. Its motion was a mix of hero CSS keyframes, four CSS animation utilities and one IntersectionObserver that toggled a class per section. That could not express child staggers, spring fills, scroll-linked nav/parallax or coordinated exits, and it made section markup depend on a DOM query contract (`data-landing-reveal` → `.is-visible`). `motion` v15 is installed and supports React 19 / Next.js 16.

## Decision

Adopt `motion/react` as the landing motion engine under a landing-only client provider. `LandingMotion` wraps the page in `LazyMotion features={domAnimation} strict`, `MotionConfig reducedMotion="user"` and the existing Lenis root. Page-local client primitives under `Landing/Parts/` handle reveals, capacity bars, route-path drawing, SVG pin entrances and hero parallax; sections remain Server Components. Hero copy and widget frames keep the paint-time CSS `.landing-rise` entrance because the hero image is the LCP and must not wait for hydration. Motion tokens mirror the CSS easings/durations in `src/styles/tokens/motion.ts`. Interactions that already work with CSS (nav underline, CTA press, industry hover) stay CSS.

## Why this over the others

| Option                               | Why not now                                                                                                            |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| CSS keyframes + IntersectionObserver | Cheap, but cannot orchestrate children, springs, scroll-linked values or exits, and requires the class-toggle contract |
| `motion.*` in every section          | Simpler locally, but turns all static sections into client components and pulls the full feature bundle                |
| GSAP / ScrollTrigger                 | Extra dependency, imperative lifecycle, no variants or RSC-friendly wrappers                                           |
| React Spring                         | Good springs, but another dependency and no built-in viewport/exit integration                                         |

## Consequences

| Good                                                                        | Cost                                                                        |
| --------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| One motion vocabulary with shared variants and tokens                       | Two entrance mechanisms (hero CSS + motion), explicitly documented          |
| Small client boundary; `domAnimation` only                                  | Lenis + `useScroll` behavior must be verified in a real browser             |
| Reduced motion and no-JS handled once in the provider and global CSS        | Motion's SSR initial styles require the `@media (scripting: none)` fallback |
| Behavior tests for the mobile menu; IntersectionObserver mock in test setup | Smooth-scroll and parallax cannot be meaningfully asserted in jsdom         |

## Revisit when

| Signal                                                   | Then                                                                                     |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| A second page needs the same primitives                  | Promote `LandingReveal`/`LandingBar` to molecules and move the provider to the app shell |
| Layout animations become necessary                       | Switch the feature bundle to `domMax` deliberately                                       |
| The hero can animate after hydration without hurting LCP | Unify the hero entrance on motion                                                        |
