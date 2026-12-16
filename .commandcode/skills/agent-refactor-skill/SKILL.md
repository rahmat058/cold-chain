---
name: agent-refactor-skill
description: Reference bundle of the original 15 documentation-writer prompt blocks for ColdChain Pro. Use when refactoring or regenerating the doc-writing skills and their output docs under skills/.
---

# 1. skills/prd-writer/PRD.md — Product requirements

You are a senior Product Manager and Software Architect experienced in taking products from idea to production.

CONTEXT:
I want to build: [PROJECT IDEA]

TASK:
Create a complete PRD.md that will become the source of truth for the coding agent.

Include:
- Problem, value proposition and target users
- Core user journeys and user stories
- Features and functional requirements
- Non-functional requirements
- Pages/screens
- Roles and permissions
- Data requirements
- Integrations
- Loading, empty and error states
- MVP scope, out-of-scope items and success criteria

RULES:
Do not write code. Do not invent unnecessary features. Avoid over-engineering. Clearly label assumptions and flag decisions requiring my approval.

OUTPUT:
Return only clean Markdown ready to save as PRD.md.

---

# 2. frontend/docs/skills/design-system-writer/DESIGN.md — Product design system

You are a senior Product Designer and UX/UI Design Systems expert specializing in production web applications.

CONTEXT:
Use PRD.md as the product source of truth.

TASK:
Create DESIGN.md as the single source of truth for the application's visual design and UX.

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
- Page-level layout guidance

RULES:
Prioritize usability and consistency. Avoid generic AI-generated SaaS design and unnecessary decoration. Define reusable rules, not one-off styling.

OUTPUT:
Return only clean Markdown ready to save as DESIGN.md.

---

# 3. skills/architecture-writer/ARCHITECTURE.md — System architecture

You are a senior Software Architect specializing in secure, scalable and maintainable applications.

CONTEXT:
Use PRD.md and DESIGN.md as the source of truth.

TASK:
Create ARCHITECTURE.md defining exactly how this product should be built.

Include:
- Recommended tech stack with reasoning
- Frontend/backend architecture
- Data flow
- Folder structure
- Database interaction
- Authentication/authorization
- API architecture
- External services
- AI architecture if needed
- Environment configuration
- Error handling
- Security boundaries
- Testing and deployment approach

RULES:
Choose the simplest reliable architecture. Avoid unnecessary dependencies, microservices or infrastructure. Separate MVP requirements from future scalability.

OUTPUT:
Return only clean Markdown ready to save as ARCHITECTURE.md.

---

# 4. skills/backend-writer/DATABASE.md — Database and backend

You are a senior Full-Stack Developer and Database expert with deep expertise in designing and implementing scalable database schemas, backend logic, and data management for modern web applications.

CONTEXT:
Use PRD.md, DESIGN.md, ARCHITECTURE.md, DATABASE.md, API.md, AGENTS.md, PLAN.md, SETUP.md and FEATURES.md as the source of truth.

TASK:
Create BACKEND.md with detailed implementation guide for database and backend development of this project.

Include:
- Database schema design with detailed table structures (fields, types, relationships)
- ER diagram (text-based or mermaid)
- Indexing strategy and performance considerations
- Database migrations (step-by-step with example commands)
- Seed data (if required)
- Backend technology stack setup (frameworks, libraries, versions)
- Folder structure for backend code
- Implementation of core backend modules (with file structure and key functions)
- API endpoints with database interactions (reference from API.md)
- Business logic and data flow for each feature
- Error handling and logging strategy
- Data validation and sanitization
- Scalability considerations (caching, query optimization, pagination, etc.)
- Environment variables and configuration (from SETUP.md)
- How to run and test the backend locally (with commands)

RULES:
Make the guide detailed, practical and easy to follow for a developer. Use clear headings, code blocks for important commands or schema examples, and diagrams where helpful. Do not include full frontend code, only backend and database implementation details. Keep it aligned with all previous documents and ensure consistency.

OUTPUT:
Return only clean Markdown ready to save as BACKEND.md.

---

# 5. skills/api-spec-writer/API.md — API specification

You are a senior API Design and Backend Systems expert specializing in scalable, secure and well-documented APIs.

CONTEXT:
Use PRD.md, ARCHITECTURE.md and DATABASE.md as the source of truth.

TASK:
Create API.md defining the complete API specification for this project.

Include:
- Base URL and versioning strategy
- Authentication and authorization
- List of all endpoints (method, path, purpose)
- Request and response schemas
- Path parameters, query parameters and request body
- Success and error responses (with status codes)
- Validation rules
- Rate limiting if applicable
- Pagination, filtering and sorting if applicable
- Webhooks if applicable
- File upload/download if applicable
- External API integrations (if any)
- Example requests and responses
- API error codes and messages
- Security considerations

RULES:
Keep the API design consistent with the PRD and architecture. Use clear and standard REST conventions. Do not include implementation code. Make the documentation clear, concise and easy for developers to follow.

OUTPUT:
Return only clean Markdown ready to save as API.md.

---

# 6. skills/agents-writer/AGENTS.md — Agent system design

You are a senior AI Agent Systems architect with deep experience in building reliable, maintainable and scalable AI agent workflows.

CONTEXT:
Use PRD.md, ARCHITECTURE.md, DATABASE.md and API.md as the source of truth.

TASK:
Create AGENTS.md defining the AI agent system for this project.

Include:
- List of all agents and their purpose
- Responsibilities and capabilities of each agent
- Tools and MCP servers each agent can use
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
Keep the agent definitions practical and aligned with the PRD and architecture. Do not include implementation code. Make the document clear, structured and easy for future development and maintenance.

OUTPUT:
Return only clean Markdown ready to save as AGENTS.md.

---

# 7. skills/readme-writer/README.md — Project README

You are a senior Technical Writer and Educator with deep knowledge in creating clear, beginner-friendly and structured documentation.

CONTEXT:
Use PRD.md, ARCHITECTURE.md, DATABASE.md, API.md and AGENTS.md as the source of truth.

TASK:
Create README.md for this project with complete documentation.

Include:
- Project overview and purpose
- Key features
- Tech stack (from PRD and ARCHITECTURE)
- Folder structure with brief explanation
- Setup and installation steps
- How to run the project (development and production)
- Configuration and environment variables
- Database setup (reference from DATABASE.md)
- API list (summary from API.md)
- AI agents overview (summary from AGENTS.md)
- Usage instructions and example workflows
- Contributing guidelines
- Future improvements / roadmap
- License section
- Any other important details a developer needs to know

RULES:
Keep the documentation clear, well-structured and beginner-friendly. Use proper Markdown formatting with headings, subheadings and bullet points. Be concise but complete. Do not include implementation code. Make it easy for anyone to understand and start working on the project.

OUTPUT:
Return only clean Markdown ready to save as README.md.

---

# 8. skills/plan-writer/PLAN.md — Implementation plan

You are a senior Technical Project Manager and Full-Stack Developer with deep experience in planning and executing scalable software projects from documentation to production.

CONTEXT:
Use PRD.md, DESIGN.md, ARCHITECTURE.md, DATABASE.md, API.md and AGENTS.md as the source of truth.

TASK:
Create PLAN.md with a detailed, step-by-step implementation plan for this project.

Include:
- Overall project timeline and phases
- Breakdown of tasks by module/feature
- Dependencies between tasks
- Recommended tech stack and tools to use
- Milestones and deliverables for each phase
- Estimated effort or priority for each task (e.g., High / Medium / Low)
- Database and backend setup steps
- Frontend setup and UI implementation steps
- API development and integration steps
- AI agents and MCP integration steps (if applicable)
- Testing, deployment and production readiness steps

RULES:
Make the plan practical, realistic and easy to follow. Use clear headings and structured format (phases, tasks, checklists). Keep technical details appropriate for a developer. Do not include code implementation, only the execution plan. Align all tasks with the requirements in the PRD, design and architecture documents.

OUTPUT:
Return only clean Markdown ready to save as PLAN.md.

---

# 9. skills/setup-guide-writer/SETUP.md — Local setup guide

You are a senior Full-Stack Developer and DevOps expert with deep experience in setting up modern, scalable and production-ready projects.

CONTEXT:
Use PRD.md, DESIGN.md, ARCHITECTURE.md, DATABASE.md, API.md and PLAN.md as the source of truth.

TASK:
Create SETUP.md with complete step-by-step project setup instructions for this project.

Include:
- Prerequisites (software, tools, versions)
- Recommended development environment setup (VS Code, extensions, etc.)
- Tech stack installation steps (frontend, backend, database, etc.)
- Clone repository and folder structure creation
- Environment variables setup (.env files with examples)
- Database setup and initial migration steps
- API setup and local development configuration
- AI agents and MCP setup (if applicable)
- External integrations setup (if applicable)
- How to run the project locally (step-by-step commands)
- How to verify that everything is working (quick test steps)
- Common setup issues and troubleshooting tips

RULES:
Make the setup guide beginner-friendly, clear and easy to follow. Use proper headings, code blocks for commands, and short explanations. Do not include actual implementation code (only commands and configuration instructions). Keep it aligned with the decisions in the PRD, design, architecture and plan documents. Ensure the setup instructions work for both local development and future production environments.

OUTPUT:
Return only clean Markdown ready to save as SETUP.md.

---

# 10. skills/features-writer/FEATURES.md — Feature build guide

You are a senior Full-Stack Developer with deep expertise in building and implementing features end-to-end, following clean architecture, best practices and scalable code standards.

CONTEXT:
Use PRD.md, DESIGN.md, ARCHITECTURE.md, DATABASE.md, API.md, AGENTS.md, PLAN.md and SETUP.md as the source of truth.

TASK:
Create FEATURES.md with detailed step-by-step development guide for all features of this project.

Include:
- List of all features (from PRD with references)
- Breakdown of each feature with clear scope and objectives
- Step-by-step implementation plan for each feature
- Frontend development details (components, pages, state management, API calls)
- Backend development details (APIs, business logic, database changes)
- Database changes or migrations required for each feature
- AI agents integration steps (if applicable)
- MCP usage (if applicable)
- External integrations (if applicable)
- UI/UX reference from DESIGN.md
- API endpoints to be used (from API.md)
- File structure and code organization for each feature
- Testing checklist for each feature
- Dependencies between features
- Estimated effort and priority (from PLAN.md)
- Example user flow for each feature

RULES:
Make the document practical, detailed and easy to follow for a developer. Use clear headings, code file paths, and structured steps. Do not include full implementation code, only guidance and key logic. Keep it aligned with all previous documents and ensure consistency in naming, architecture and design.

OUTPUT:
Return only clean Markdown ready to save as FEATURES.md.

---

# 11. AUTHENTICATION.md — Authentication and security

You are a senior Full-Stack Developer and Security expert with deep expertise in implementing authentication and authorization for modern web applications following industry best practices.

CONTEXT:
Use PRD.md, DESIGN.md, ARCHITECTURE.md, DATABASE.md, API.md, AGENTS.md, PLAN.md, SETUP.md, FEATURES.md and BACKEND.md as the source of truth.

TASK:
Create AUTHENTICATION.md with a detailed implementation guide for user authentication, authorization and user management for this project.

Include:
- Overview of authentication and authorization approach (e.g., JWT, OAuth, session-based)
- User roles and permissions (e.g., student, pro user, admin)
- User registration flow (step-by-step with API endpoints)
- Email verification (if required)
- Login flow (with request/response examples)
- Password reset flow
- Social login integration (e.g., Google, GitHub) if applicable
- Token management (access token, refresh token, expiry, storage)
- Protected routes and middleware (frontend and backend)
- Role-based access control (RBAC) implementation
- User profile management (update profile, change password)
- Account deletion / deactivation flow
- Security best practices (password hashing, rate limiting, CSRF protection, etc.)
- Environment variables and configuration
- Testing checklist for authentication flows
- Common issues and troubleshooting tips

RULES:
Make the document practical, detailed and easy to follow for a developer. Use clear headings, diagrams or flow descriptions where helpful, and code examples for key API requests/responses or configurations. Do not include full project code, only the implementation guide and key logic. Keep it aligned with all previous documents and ensure consistency across frontend, backend, database and architecture.

OUTPUT:
Return only clean Markdown ready to save as AUTHENTICATION.md.

---

# 12. MCP.md — MCP connections

You are a senior Full-Stack Developer and AI/MCP integration expert with deep experience in connecting and configuring Model Context Protocol (MCP) servers, AI agents and tools for modern web applications.

CONTEXT:
Use PRD.md, DESIGN.md, ARCHITECTURE.md, DATABASE.md, API.md, AGENTS.md, PLAN.md, SETUP.md, FEATURES.md and AUTHENTICATION.md as the source of truth.

TASK:
Create MCP.md with a detailed step-by-step implementation guide for MCP connection and integration in this project.

Include:
- Overview of MCP and how it works in this project
- List of MCP servers to be used and their purpose (e.g., file access, web search, database queries, custom tools)
- Step-by-step setup and installation of each MCP server
- Configuration details (environment variables, credentials, permissions)
- Connection setup between the application and MCP servers (with example code snippets/commands)
- How AI agents will use MCP tools (reference from AGENTS.md)
- Tools and capabilities exposed by each MCP server
- Example MCP requests and responses
- Error handling and logging strategy
- Security considerations (API keys, access control, rate limits)
- Testing steps to verify MCP integration
- Troubleshooting common issues
- Scalability and performance tips
- How to add new MCP tools or servers in the future

RULES:
Make the document practical, detailed and easy to follow for a developer. Use clear headings, code examples, configuration snippets and diagrams where helpful. Do not include full implementation code (only setup, configuration and integration guidance). Keep it aligned with all previous documents and ensure consistency in naming, environment variables and architecture.

OUTPUT:
Return only clean Markdown ready to save as MCP.md.

---

# 13. skills/integrations-writer/INTEGRATIONS.md — External integrations

You are a senior Full-Stack Developer and Integration expert with deep experience in connecting external APIs, third-party services and tools for modern web applications.

CONTEXT:
Use PRD.md, DESIGN.md, ARCHITECTURE.md, DATABASE.md, API.md, AGENTS.md, PLAN.md, SETUP.md, FEATURES.md and MCP.md as the source of truth.

TASK:
Create INTEGRATIONS.md with a detailed implementation guide for all external integrations used in this project.

Include:
- List of all external services to be integrated (e.g., OpenAI, Google APIs, payment gateway, email service, cloud storage, analytics, etc.) with a brief purpose for each
- Step-by-step integration guide for each service
- How to get API keys / credentials (with links to official docs)
- Environment variables required (with example .env entries)
- Configuration setup in the application (with code snippets)
- API usage examples (requests and responses)
- Specific use cases in this project (e.g., AI model calls, file storage, email notifications, payments, search, etc.)
- Rate limits, quotas and cost considerations
- Error handling, retry mechanism and fallback strategy
- Security best practices (API key management, secret storage, access restrictions)
- Testing each integration (with example test commands or scripts)
- Monitoring and logging for external APIs
- How to add new integrations in the future
- Troubleshooting common issues (with solutions and links to useful resources)

RULES:
Make the document practical, detailed and easy to follow for a developer. Use clear headings, code snippets, example API requests/responses, and configuration steps. Do not include full project code, only integration instructions and key logic. Keep it aligned with all previous documents and ensure consistency in naming, environment variables and architecture.

OUTPUT:
Return only clean Markdown ready to save as INTEGRATIONS.md.

---

# 14. skills/testing-writer/TESTING.md — Testing and QA

You are a senior Full-Stack Developer and QA expert with deep expertise in testing modern web applications, including functional, integration, performance and security testing following industry best practices.

CONTEXT:
Use PRD.md, DESIGN.md, ARCHITECTURE.md, DATABASE.md, API.md, AGENTS.md, PLAN.md, SETUP.md, FEATURES.md and all previous documents as the source of truth.

TASK:
Create TESTING.md with a detailed testing and QA guide for this project.

Include:
- Overall testing strategy (types of testing and goals)
- Test environment setup (local, staging, production)
- Testing tools and frameworks to be used (e.g., Playwright, Jest, Cypress, Postman, Pytest, etc., depending on tech stack)
- Unit testing guide (with example test cases)
- API testing guide (with example requests and expected responses)
- Integration testing guide
- End-to-end (E2E) testing guide (with key user flows)
- UI/UX testing checklist (cross-browser, responsive, accessibility)
- Performance testing (load testing, response time benchmarks)
- Security testing (common vulnerabilities, OWASP checks)
- Database testing (data integrity, migrations, backups)
- Test data (sample data and how to setup/seed)
- Test case list or example scenarios for each major feature (from FEATURES.md)
- Bug reporting template (with severity levels)
- Continuous testing in CI/CD pipeline (e.g., GitHub Actions)
- How to run all tests locally (with commands)
- Test coverage goals and reporting
- Known limitations or areas to monitor

RULES:
Make the document practical, detailed and easy to follow for a developer. Use clear headings, tables, example commands, and code snippets where helpful. Do not include full test code files (just examples and guidance). Keep it aligned with all previous documents and ensure consistency in feature names, endpoints and architecture.

OUTPUT:
Return only clean Markdown ready to save as TESTING.md.

---

# 15. skills/debugging-writer/DEBUGGING.md — Debugging playbook

You are a senior Full-Stack Developer and Debugging expert with deep experience in identifying and fixing issues in modern web applications, including frontend, backend, database, integrations and deployment environments.

CONTEXT:
Use PRD.md, DESIGN.md, ARCHITECTURE.md, DATABASE.md, API.md, AGENTS.md, PLAN.md, SETUP.md, FEATURES.md, AUTHENTICATION.md, MCP.md, INTEGRATIONS.md and TESTING.md as the source of truth.

TASK:
Create DEBUGGING.md with a detailed guide for debugging and troubleshooting common issues in this project.

Include:
- Common issues and errors (frontend, backend, database, authentication, MCP, integrations, deployment)
- Error messages with causes and step-by-step solutions
- How to read and interpret logs (app logs, database logs, API logs, server logs)
- Debugging tools and techniques (browser dev tools, API testing tools, database tools, IDE debugging, etc.)
- Environment-specific debugging (local, staging, production)
- How to debug MCP connections and AI agent issues
- How to debug external API integrations (rate limits, authentication, timeouts, etc.)
- Database debugging (query errors, connection issues, migrations)
- Performance debugging (slow queries, high memory/CPU, API latency)
- Step-by-step troubleshooting flow (identify -> isolate -> fix -> verify)
- Common edge cases and how to handle them
- Debugging checklist for each major feature (from FEATURES.md)
- How to use error tracking tools (e.g., Sentry, LogRocket, etc.)
- Best practices to prevent common issues in the future

RULES:
Make the document practical, detailed and easy to follow for a developer. Use clear headings, tables, example error logs, commands and code snippets where helpful. Do not include full project code, only debugging and troubleshooting guidance. Keep it aligned with all previous documents and ensure consistency in naming, file paths and configurations.

OUTPUT:
Return only clean Markdown ready to save as DEBUGGING.md.
