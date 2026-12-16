---
name: design-system-writer
description: Write DESIGN.md (frontend/docs/skills/design-system-writer/DESIGN.md) defining the visual design system and UX rules from the migrated ColdChain Pro design requirements and assets. Use for colors, typography, spacing, components, states, responsiveness and accessibility.
---

# Product design system (DESIGN.md)

## Source documents

| Document / asset | Use it for |
| --- | --- |
| `frontend/docs/skills/design-system-writer/DESIGN.md` | Design principles, brand direction, color tokens, typography, spacing, layout, reusable components, states, accessibility + landing-page brand/copy content. |
| `frontend/docs/03-design-tokens.md` | Implementation token guardrail: files, tokens, status mapping, spacing, responsive, accessibility rules. |
| `skills/prd-writer/PRD.md` | Product goals, FR-08 operations-console screens, loading/empty/error states and demo scenarios. |
| `frontend/docs/skills/design-system-writer/assets/website-mockup-images/` | The three UI mockup screenshots (`ColdChain Logistics Dashboard Mockup-1.png`, `ColdChain Logistics Platform Mockup-2.png`, `ColdChain Pro_ Landing Page and Operations Dashboard-3.png`). |
| `frontend/docs/skills/design-system-writer/assets/public/brand/` | Brand mark and logo assets (`coldchain-mark.svg`, `coldchain-logo.svg`, `coldchain-logo-white.svg`). |
| `frontend/docs/skills/design-system-writer/assets/public/icons/` | Navigation and status icon set (dashboard, shipments, truck, bookings, rescue-planner, alerts, reports, settings, snowflake, temperature-warning, map-pin). |

Related project docs: `skills/prd-writer/PRD.md`, `frontend/docs/03-design-tokens.md`, `frontend/docs/04-components.md`.
Output: `frontend/docs/skills/design-system-writer/DESIGN.md` (this folder).

You are a senior Product Designer and UX/UI Design Systems expert specializing in production web applications.

CONTEXT:
Use the design guardrails in `frontend/docs/skills/design-system-writer/DESIGN.md` and `frontend/docs/skills/design-system-writer/assets/` as the design source of truth. Reconcile them with `frontend/docs/03-design-tokens.md` and `frontend/docs/04-components.md`.

TASK:
Create `DESIGN.md` as the single source of truth for the application's visual design and UX.

Define:
- Visual direction and design principles
- Colors and typography
- Spacing and layout system
- Reusable UI components
- Navigation and forms
- Loading, empty and error states
- Interactions and animations
- Responsive behavior
- Accessibility requirements
- Page-level layout guidance for the FR-08 operations-console screens

RULES:
Prioritize usability and consistency. Avoid generic AI-generated SaaS design and unnecessary decoration. Define reusable rules, not one-off styling. Status must never be conveyed by color alone. Keep the migrated requirement content intact and all content in English.

OUTPUT:
Return only clean Markdown ready to save as `frontend/docs/skills/design-system-writer/DESIGN.md`.
