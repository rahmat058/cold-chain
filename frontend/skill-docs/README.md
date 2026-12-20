# Docs

Reading order for anyone joining this app, human or agent.

> Stack: Next.js latest (16.5.2) App Router + React 19 + TypeScript. Route entries live in `src/app/` (`layout.tsx`, `providers.tsx`, `page.tsx`). Design assignment guardrails live in `design-system-writer/` inside this skill-docs folder (`DESIGN.md` + assets), with implementation token rules in `03-design-tokens.md`.

| Doc                                                                | Read it when                                                                                                                                            |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [01-architecture.md](./01-architecture.md)                         | first. layers, data flow, screens, env and error handling                                                                                               |
| [02-folder-structure.md](./02-folder-structure.md)                 | before creating a file                                                                                                                                  |
| [03-design-tokens.md](./03-design-tokens.md)                       | before styling anything. assignment tokens, status mapping, layout, typography, accessibility                                                           |
| [04-components.md](./04-components.md)                             | before making a component. check existing and planned ColdChain components                                                                              |
| [05-naming-conventions.md](./05-naming-conventions.md)             | before naming a file                                                                                                                                    |
| [06-services.md](./06-services.md)                                 | before calling an API                                                                                                                                   |
| [07-state-management.md](./07-state-management.md)                 | before adding state/query/mutation                                                                                                                      |
| [08-routing.md](./08-routing.md)                                   | before adding a route                                                                                                                                   |
| [09-testing.md](./09-testing.md)                                   | before writing a test                                                                                                                                   |
| [10-mocks.md](./10-mocks.md)                                       | before using a temporary mock; real backend is the final source                                                                                         |
| [11-roadmap.md](./11-roadmap.md)                                   | to see current build state and remaining screens                                                                                                        |
| [12-contributing.md](./12-contributing.md)                         | before a feature. the step list + worked Trucks example                                                                                                 |
| [13-review-checklist.md](./13-review-checklist.md)                 | before saying done                                                                                                                                      |
| [14-agent-setup.md](./14-agent-setup.md)                           | to see which AI editor reads which rule file                                                                                                            |
| [design-system-writer/DESIGN.md](./design-system-writer/DESIGN.md) | before visual/UX work. full assignment design style guide + landing content + asset notes                                                               |
| [design-system-writer/assets/](./design-system-writer/assets)      | brand logos, icons and UI mockup references                                                                                                             |
| [skills/README.md](../../skills/README.md)                         | all skill sources (`.commandcode/skills/<name>/SKILL.md`), writer output docs under `skills/<name>/`, assignment content mapping and adapter sync rules |
| [templates/](./templates)                                          | copy-paste file sets: atom, molecule, organism, page, service, query-state, form, test                                                                  |
| [decisions/](./decisions)                                          | why the shape is what it is                                                                                                                             |

## The sources of truth

| Question                  | File                                                                                            |
| ------------------------- | ----------------------------------------------------------------------------------------------- |
| What may import what      | `rules/scoped/frontend.md` at the repo root                                                     |
| How do I add a feature    | `frontend/skill-docs/12-contributing.md`                                                        |
| What exists already       | `frontend/skill-docs/04-components.md`, `frontend/skill-docs/06-services.md`                    |
| What should it look like  | `frontend/skill-docs/03-design-tokens.md`, `frontend/skill-docs/design-system-writer/DESIGN.md` |
| What data/contracts exist | `skills/api-spec-writer/API.md`, `skills/prd-writer/PRD.md`                                     |

Nothing else is authoritative. If a doc and the rule disagree, the rule wins, and the doc gets fixed in the same change.
