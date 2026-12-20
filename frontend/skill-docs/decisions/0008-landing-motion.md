# 0008 Landing motion engine

Status: Accepted
Date: 2026-12-20

## Context

The landing page is a static marketing surface inside the App Router. Its motion was a mix of hero CSS keyframes, four CSS animation utilities and one IntersectionObserver that toggled a class per section. That could not express child staggers, spring fills, scroll-linked nav/parallax or coordinated exits, and it made section markup depend on a DOM query contract (`data-landing-reveal` → `.is-visible`). `motion` v15 is installed and supports React 19 / Next.js 16.

## Decision

Adopt `motion/react` as the marketing motion engine under a marketing-scoped client provider. `MarketingLayout` wraps marketing pages in `LazyMotion features={domAnimation} strict`, `MotionConfig reducedMotion="user"` and a Lenis root. Shared `Reveal`/`RevealItem` molecules under `components/molecules/Reveal/` handle scroll reveals; page-local client primitives under `Landing/Parts/` handle capacity bars, route-path drawing, SVG pin entrances and hero parallax; sections remain Server Components. Hero copy and widget frames keep the paint-time CSS `.landing-rise` entrance because the hero image is the LCP and must not wait for hydration. Motion tokens mirror the CSS easings/durations in `src/styles/tokens/motion.ts`. Interactions that already work with CSS (nav underline, CTA press, industry hover) stay CSS. The hero Watch Demo player uses the shared Base UI `Dialog` template with `tw-animate-css` enter/exit classes, a full-frame 16:9 YouTube iframe with sound-on autoplay and a danger close button straddling the top-right corner rather than a new motion wrapper.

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

## Update — 2026-12-20: shared marketing shell

The revisit trigger fired when `/privacy`, `/terms` and `/contact` were added. `LandingReveal`/`LandingRevealItem` became the shared `Reveal`/`RevealItem` molecules; the floating navbar, navy footer, root wrapper, Lenis and `LazyMotion`/`MotionConfig` provider moved into `components/templates/MarketingLayout`, and Landing now renders inside `<MarketingLayout isLanding>`. The provider remains marketing-scoped instead of moving to `app/providers.tsx` so the operations console's own scroll contract is unchanged. `LandingBar`, `LandingRoutePath`, `LandingMapMarker`, `LandingParallax` remain Landing page-local parts. The Landing hero Watch Demo button opens a full-frame 16:9 Base UI `Dialog` YouTube player with overlay/panel fade/zoom/rise transitions, sound-on autoplay on open, a circular danger close button overlapping the top-right corner, and graceful fallback for an invalid URL.

## Revisit when

| Signal                                                      | Then                                                                                              |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Another non-marketing surface needs Lenis or shared reveals | Promote the provider to the app shell deliberately and keep the operations scroll contract intact |
| Layout animations become necessary                          | Switch the feature bundle to `domMax` deliberately                                                |
| The hero can animate after hydration without hurting LCP    | Unify the hero entrance on motion                                                                 |
