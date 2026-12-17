# 0001 Atomic layers with a one way import

Status: Accepted
Date: 2026-12-12

## Context

ColdChain Pro screens are composed from reusable parts. Without a rule, a `Button` atom ends up importing a page, an organism imports a template, and reuse stops. The operations console has several data-heavy screens (Dashboard, Trucks, Bookings, Emergencies, Rescue plans, Audit log) that must share visual primitives.

## Decision

Five UI layers, in this order only:

```
styles/tokens -> atoms -> molecules -> organisms -> templates -> pages
```

| Layer                    | May import                                                                  | Must not import                                  |
| ------------------------ | --------------------------------------------------------------------------- | ------------------------------------------------ |
| tokens (`styles/tokens`) | token files only                                                            | any component                                    |
| atoms                    | tokens/styles, hooks, types                                                 | molecules, organisms, templates, pages, services |
| molecules                | atoms, hooks, tokens, types                                                 | organisms, templates, pages, direct services     |
| organisms                | atoms, molecules, tokens, hooks, types; own `X.Service.ts` when truly local | templates, pages, direct HTTP                    |
| templates                | atoms, molecules, organisms                                                 | data fetching, services                          |
| pages                    | templates, organisms, hooks, own `X.Services.ts`, TanStack Query            | another page, `services/http` directly           |

Data access is one-way too: page → `X.Services.ts` → `services/<domain>` → `services/http`. No layer may import a layer above it, and pages never import pages. `frontend/skill-docs/13-review-checklist.md` lists folder/naming/registry rules; reviewers enforce import direction with this decision and `frontend/skill-docs/01-architecture.md`.

## Consequences

| Good                                         | Cost                                                  |
| -------------------------------------------- | ----------------------------------------------------- |
| a visual change touches one folder           | a section shared by two pages must become an organism |
| a component is testable alone                | a small barrel file per layer                         |
| an agent can place new code without guessing | the layer must be chosen before coding                |

## Alternatives rejected

| Option                                  | Why not                                                  |
| --------------------------------------- | -------------------------------------------------------- |
| one flat `components/` folder           | no reuse signal; duplicates appear                       |
| feature folders with all layers inside  | the same status badge/form control gets built per screen |
| allow any import and review by eye only | drift starts as soon as two people work                  |
