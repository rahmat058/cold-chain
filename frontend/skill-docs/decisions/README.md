# Decisions

One file per decision that is expensive to reverse. Short, dated, with the rejected options written down.

| File                                                           | Decision                                                                                        | Status   |
| -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | -------- |
| [0001-atomic-layers.md](./0001-atomic-layers.md)               | five layers, one way imports; pages never import pages                                          | Accepted |
| [0002-pages-stay-isolated.md](./0002-pages-stay-isolated.md)   | a page never imports a page                                                                     | Accepted |
| [0003-service-boundary.md](./0003-service-boundary.md)         | only `services/http` calls the network                                                          | Accepted |
| [0004-styling-engine.md](./0004-styling-engine.md)             | Tailwind CSS v4 utilities, `@theme` tokens, `cn()` merging                                      | Accepted |
| [0005-mocks-first.md](./0005-mocks-first.md)                   | mocks are only a temporary service-layer seam; real backend is final                            | Accepted |
| [0006-nextjs-app-router.md](./0006-nextjs-app-router.md)       | Next.js latest App Router + React 19 foundation                                                 | Accepted |
| [0007-design-tokens-source.md](./0007-design-tokens-source.md) | assignment design style guide drives tokens                                                     | Accepted |
| [0008-landing-motion.md](./0008-landing-motion.md)             | motion/react marketing motion system, shared MarketingLayout, LazyMotion and CSS hero exception | Accepted |

Add a file when a choice affects more than one folder. Do not add one for a local detail.
