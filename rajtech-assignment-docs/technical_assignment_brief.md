# rajtech

## FIRST ROUND SCENARIO BASED ASSIGNMENT

### CLIENT REQUIREMENT BRIEF

**Backend & Full-Stack System Design Challenge**

| Specification           | Details                                    |
| :---------------------- | :----------------------------------------- |
| **Submission Deadline** | December 25                                |
| **Expected Effort**     | 5-6 Focused Hours (using AI Coding Agents) |
| **Language Mandate**    | TypeScript Ecosystem (Frontend & Backend)  |
| **Execution Mandate**   | Single Docker Build & Run Command          |

**Instructions:** Below is a raw requirement directly from a client. We are intentionally not naming the product or prescribing which frameworks, databases, queues, or caching layers to use. Your job is to analyze the business problem, design the right architecture, and build a working prototype of the core logic.

---

### 01. Client Business Idea

Our client is building a real-time **B2B Cold-Chain Cargo Capacity & Emergency Re-allocation Platform.** Pharmaceutical distributors, seafood exporters, and perishable food suppliers need to book temperature-controlled pallet slots (e.g., $-20^{\circ}\text{C}$ frozen, $2\text{--}8^{\circ}\text{C}$ chilled) on refrigerated trucks moving between regional hubs. Instead of static full-truck rentals, the platform dynamically allocates individual pallet slots across active trucks and automatically orchestrates emergency rescue transfers when a truck breaks down or loses cooling mid-route.

---

### 02. Competitors

The client competes with traditional and digital freight marketplaces such as Uber Freight, Flexport, Convoy, and regional logistics platforms like Truck Lagbe. Unlike general freight brokers that focus on dry goods and manual phone-based dispatch, our client's competitive edge is zero-spoilage automated slot allocation and sub-minute disruption recovery.

---

### 03. Business Problems the Client Is Facing

#### 1. Flash-Surge Overselling & Split-Shipment Deadlocks

During peak harvest windows or vaccine dispatch hours, hundreds of automated warehouse systems attempt to book the last few temperature-compatible pallet slots simultaneously. Currently, concurrent bookings either oversell a truck's capacity or partially book a multi-pallet shipment (e.g., 6 pallets on Truck A, but 4 pallets fail on Truck B), leaving cargo stranded without atomic rollback.

#### 2. Duplicate Webhook & Retry Storms

Partner ERP systems aggressively retry timed-out booking requests and IoT temperature alerts. Without strict idempotency, the same shipment gets double-booked and consumes scarce cold-storage capacity twice.

#### 3. Mid-Route Cooling Failures & Triage Bottlenecks

When a refrigerated truck's cooling unit fails or traffic delays push cargo toward its spoilage window, dispatchers receive a flood of alerts and must figure out which nearby trucks have compatible temperature zones and spare capacity to rescue the cargo. Manual triage is too slow, yet blindly trusting an AI to move high-value medical cargo without deterministic capacity/temperature guarantees is unacceptable.

#### 4. Conflicting Dispatcher Overrides

During an emergency, two operations managers often try to approve or override competing rescue plans for the same distressed cargo at the exact same second—causing double-dispatched rescue trucks and corrupted audit trails.

---

### 04. Scope & Constraints

- **Core Logic Only (No Authentication):** Do not build login, signup, JWT, or RBAC. Focus 100% of your engineering depth on the core allocation engine, high-traffic concurrency handling, atomic split-booking/rollback, disruption triage (with an AI-assisted rescue planner that works locally without requiring a paid API key), and a functional frontend operations console to test and visualize these scenarios.
- **Your Architectural Freedom:** You must use the TypeScript ecosystem for both frontend and backend. Every other architectural decision—framework, database, caching, queueing, locking strategy, and AI integration boundary—is entirely up to you.
- **Single-Command Docker Execution:** After running `git pull`, the evaluator must be able to build and start the entire system (frontend, backend, and any supporting services/migrations/seed data) using one single Docker command with zero manual local setup.

---

### 05. Submission Requirements (Due: December 25)

**How & What to Submit by December 25:**

1. **Submission Email:** Send your submission to `assistant.hr@rajtechbd.com`
2. **Public GitHub Repository Link Only:** Include only the public GitHub repository link in your email. Do not send ZIP files, compressed archives, or code attachments.
3. **`README.md`:** Clearly state the single Docker build & run command at the top of your `README.md` to start the entire application immediately after `git pull`, and list the AI coding agent(s) you used (e.g., Claude Code, Cursor, Codex, Windsurf, Gemini, etc.).
4. **`git-log.md` (Original AI Agent Log):** Include a `git-log.md` file in your repository containing the original, unmodified AI coding agent log file showing the exact commands and prompts you used to direct the agent and build the solution.
