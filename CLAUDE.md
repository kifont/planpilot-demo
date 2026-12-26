# PlanPilot — AI Connect demo (project brief for Claude Code)

## Goal
A small, polished demo for a job application to TensorPass (Platform Engineer role: billing, accounts, AI gateway).
It must show: TypeScript/Node.js backend skills, a real MCP server, billing domain logic done correctly
(idempotency, audit log, validation), and clean integration of the AI Connect SDK.
Scope: 1–2 evenings. Quality over quantity. No over-engineering.

## Product idea
PlanPilot is the customer portal of a fictional SaaS called **Northwind Notes** (note-taking app).
Plans: Free, Pro, Team; monthly or yearly; customers subscribe via Web (Stripe-like), iOS or Android.

The site has an AI assistant built with AI Connect. It answers on the **visitor's own AI account**
(ChatGPT / Claude / Gemini via AI Wallet), so the site pays nothing per answer and holds no provider key.
The assistant reads the site's data through our **MCP server** (`/api/mcp`) and can answer things like:
- "Why was I charged 9.99 € on 3 December?"
- "What would I get if I move to Team, and how much would I pay today?"
- "When does my subscription renew?" / "Am I close to my storage limit?"
- "Switch me to yearly billing" (a write action that needs the visitor's approval)

## Stack
- Next.js (App Router) + TypeScript, deployed on Vercel
- AI Connect: `@tensorpass/aiconnect-react` (React integration). Use the official docs/skills, do not guess the API.
- MCP server as a Next.js route handler at `/api/mcp`
- Zod for every tool input/output
- Data: typed seed data in `src/data/` (in-memory store). No database for the demo.
- Tests: Vitest for domain logic and MCP tools
- CI: GitHub Actions (typecheck, lint, test)
- Optional: Dockerfile for running locally

## Before writing code
1. Install the official AI Connect plugin in Claude Code:
   `/plugin marketplace add tensorpass/aiconnect` then `/plugin install aiconnect@tensorpass`
2. Use its skills and the docs MCP server (https://tensorpass.app/mcp) as the source of truth for
   package names, components, props, the site key, tool approval and MCP server setup.

## Data model (seed)
- `plans`: id, name, monthlyPrice, yearlyPrice (EUR), limits (notes, storageGb, members), features[]
- `customers` (3–4 demo customers with different situations): id, name, email, platform (web|ios|android)
- `subscriptions`: customerId, planId, interval (month|year), status (active|past_due|canceled|trialing),
  currentPeriodStart, currentPeriodEnd, cancelAtPeriodEnd
- `invoices`: id, customerId, date, amount, currency, status (paid|failed|refunded), lineItems[] with descriptions
- `usage`: customerId, notesCount, storageUsedGb, members
- `auditLog`: id, at, customerId, action, before, after, idempotencyKey

Demo customers should cover: a happy Pro user; a user with a failed payment (past_due); an iOS user
(plan changes must go through the App Store, the assistant should explain that); a user near the storage limit.

## MCP tools
Read tools:
- `list_plans()` — plans with prices and limits
- `get_subscription(customerId)` — current plan, status, renewal date, platform
- `list_invoices(customerId, limit?)` — recent invoices with line items
- `get_usage(customerId)` — usage vs plan limits
- `preview_plan_change(customerId, targetPlanId, interval)` — prorated amount due today and new renewal price

Write tool (must require visitor approval via AI Connect tool approval):
- `change_plan(customerId, targetPlanId, interval, idempotencyKey)`
  - validates input with Zod; rejects if subscription is iOS/Android (returns a clear message: manage in the store)
  - idempotent: same idempotencyKey returns the first result and never applies twice
  - writes an audit log entry
- `get_audit_log(customerId)` — read-only, to show what changed

Domain logic lives in `src/domain/` (pure functions: proration, limits, plan change rules) and is unit-tested.
Tool handlers stay thin: validate → call domain → format result.

## Pages
- `/` — landing: what PlanPilot is, pricing table, "Ask the assistant" chat
- `/account` — demo customer switcher (dropdown), subscription card, invoices table, usage bars, audit log
- Chat available on both pages. The system prompt includes the currently selected demo customer id.

Note for README: in a real product the customer id would come from the session on the server, not from the page.
The demo uses a switcher so reviewers can try different situations without signing up.

## Non-goals
No real payments, no auth, no database, no custom design system. Keep UI clean and simple (Tailwind is fine).

## README must include
- One-paragraph pitch + live demo link + screenshot/GIF
- How it works: page → AI Connect SDK → AI Wallet → visitor's provider; tools via `/api/mcp`
- Tool list, the approval flow for `change_plan`, idempotency + audit log explanation
- Decisions & trade-offs (in-memory store, customer id from page in demo, what I would do in production:
  Postgres, server-side session, rate limits, metering)
- How to run locally and run tests

## Working agreement
- Work stage by stage (see below). After each stage: run typecheck, lint, tests; summarize what changed.
- Do not commit; the developer commits himself.
- Small, readable files. No dead code.

## Stages
1. Scaffold: Next.js + TS + Tailwind + Vitest + ESLint, seed data, domain functions with tests, `/` and `/account`
   pages without chat. GitHub Actions CI.
2. MCP server `/api/mcp` with read tools + tests for each tool.
3. AI Connect chat on both pages with site key from env (`NEXT_PUBLIC_AICONNECT_SITE_KEY`), MCP connected,
   system prompt with selected customer. Add `public/.well-known/tensorpass-site.txt`.
4. `change_plan` write tool with tool approval, idempotency and audit log; audit log visible on `/account`.
5. Polish: empty/error states, README, screenshots, optional Dockerfile. Final deploy.
