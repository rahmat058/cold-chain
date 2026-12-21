---
name: agents-writer
description: Write AGENTS.md (skills/agents-writer/AGENTS.md) defining the coding-agent system design for ColdChain Pro from the migrated project docs, rules/ and skills/. Use for agent roles, tools, triggers, prompts, handoff, memory, guardrails and observability.
---

# AI agent system design (AGENTS.md)

## Source documents

| Document                                                                       | Use it for                                                                                                                                                                                                                                                                     |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `skills/prd-writer/PRD.md`                                                     | Scope and constraints, submission requirements — `Reference: Client Requirement Brief` (`04. Scope and Constraints`: core logic only, no paid API key; `05. Submission Requirements`: README must list AI coding agents used; preserve original AI agent log in `git-log.md`). |
| `skills/plan-writer/PLAN.md`                                                   | `9. AI Coding Agent Workflow`, `10. Submission Checklist`, `11. Known Prototype Limitations to Disclose`.                                                                                                                                                                      |
| `skills/prd-writer/PRD.md`                                                     | `11. MVP Scope, Out of Scope and Success Criteria` (out-of-scope list: no paid LLM/external AI), `3. Domain Definitions` (rescue plan is a local heuristic), `6. Non-Functional Requirements`.                                                                                 |
| `skills/api-spec-writer/API.md`                                                | `15. Implementation Notes` (thin controllers, services own invariants, single error middleware, no trust in client values).                                                                                                                                                    |
| `rules/`, `.commandcode/skills/`, `scripts/sync-agent-rules.mjs`, `git-log.md` | Single-source rules/skills, generated adapters and the required raw agent log.                                                                                                                                                                                                 |

Related project docs: `skills/prd-writer/PRD.md`, `skills/architecture-writer/ARCHITECTURE.md`, `skills/backend-writer/DATABASE.md`, `skills/api-spec-writer/API.md`.
Output: `skills/agents-writer/AGENTS.md` (this folder).

You are a senior AI Agent Systems architect with deep experience in building reliable, maintainable and scalable AI agent workflows.

CONTEXT:
Use the migrated source documents under `skills/`, the rule/skill sources and the repository facts as the source of truth. State explicitly that this prototype has no runtime AI agents, no autonomous dispatch and no MCP servers; this document defines the coding-agent system.

TASK:
Create `AGENTS.md` defining the AI agent system for this project.

Include:

- List of all agents and their purpose (coding-agent roles and runtime system actor label)
- Responsibilities and capabilities of each agent
- Tools and MCP servers each agent can use (none for runtime; standard repo tools for coding agents)
- Triggers and when each agent runs
- Input and output format for each agent
- Agent prompt templates (system prompts)
- How agents collaborate and handoff tasks
- Memory and context management strategy
- Guardrails and safety rules
- Error handling and retry logic
- Logging and observability for agent actions
- Human-in-the-loop points (if any)
- Scalability considerations
- Example agent workflows for key user journeys

RULES:
Keep the agent definitions practical and aligned with the PRD and architecture. Do not include implementation code. Make the document clear, structured and easy for future development and maintenance. Preserve raw logs in `git-log.md`. Keep the migrated requirement content intact and all content in English.

OUTPUT:
Return only clean Markdown ready to save as `skills/agents-writer/AGENTS.md`.
