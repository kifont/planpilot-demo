# PlanPilot

PlanPilot is the customer portal of a fictional note-taking app, Northwind Notes. Customers see their plan, invoices and usage, and ask an AI assistant about them: "Why was I charged €9.99?", "What would I pay today if I move to Team?", "Switch me to yearly billing". The assistant is built with [AI Connect](https://tensorpass.app), so it answers on the visitor's own AI account. The site pays nothing per answer and holds no provider key.

**[Open the live demo](https://planpilot-demo-flame.vercel.app/account)**

![The assistant asks the visitor to approve a switch to yearly billing](docs/approval.png)

After approval, the subscription, invoices and change history update:

![The account page after the change](docs/account.jpg)

## Try it

Open the [account page](https://planpilot-demo-flame.vercel.app/account), pick a customer and open the chat. If the free answers are not available, choose **Connect your AI**.

| Customer | Situation | Ask |
| --- | --- | --- |
| Emma | Pro, monthly, all paid | "Switch me to yearly billing" |
| Lucas | Team, last payment failed | "Can I move to Pro?" |
| Sofia | Pro, subscribed on iOS | "Upgrade me to Team" |
| Noah | Pro, yearly, almost out of storage | "Am I close to my storage limit?" |

The demo runs on a fixed date, 15 December 2026, so the amounts are always the same. **Reset demo data** undoes all changes.

## How it works

```mermaid
flowchart LR
  Page["Page (chat)"] --> SDK[AI Connect SDK]
  SDK --> Wallet["AI Wallet or web sign-in"]
  Wallet --> Provider["Visitor's AI provider"]
  SDK -->|tool calls| MCP["/api/mcp"]
  MCP --> Billing[Billing rules]
  Billing --> Store[In-memory store]
```

The conversation runs in the visitor's browser. When the model needs data, the SDK calls our MCP server, which is a stateless Next.js route.

| Folder | Holds |
| --- | --- |
| `src/domain` | Pure billing rules: proration, limits, plan changes. Money is in integer cents. |
| `src/billing` | Loads the data, applies the rules and saves a change once |
| `src/data` | Seed data and the store, the only way to read or write data |
| `src/mcp` | The MCP server. Tools validate, call the code above and format the result |
| `src/components/assistant` | The chat, the approval card and the connection to the tools |

## Tools

| Tool | Does |
| --- | --- |
| `list_plans` | Plans with prices and limits |
| `get_subscription` | Plan, status, renewal date, platform and any scheduled change |
| `list_invoices` | Recent invoices with line items |
| `get_usage` | Usage against the plan's limits |
| `preview_plan_change` | The amount due today and the new renewal price |
| `change_plan` | Changes the plan. **The only tool that writes** |
| `get_audit_log` | Past plan changes |

Every input and output has a Zod schema.

## How a plan change works

1. **Preview.** The model calls `preview_plan_change` and tells the visitor what will happen.
2. **Approval.** The model calls `change_plan`, and AI Connect holds the call until the visitor chooses Approve or Decline. A rule asks again for every change. The amounts on the card come from our server, not from the model, so a wrong number in the chat cannot mislead the visitor.
3. **Checks.** The server checks the rules again. It refuses App Store and Google Play subscriptions, overdue payments, subscriptions that are ending and plans too small for the current usage.
4. **Change.** Upgrades and switches to yearly start today, with credit for unused time. Downgrades and switches to monthly wait for the renewal date.

**Idempotency.** Each approved call carries a key. Repeating a key returns the first result and changes nothing. Using it for a different change is an error. The page creates the key, because a model may repeat an old one.

**Audit log.** Each change stores the plan before and after, the time, the date it takes effect and the key. It is saved together with the subscription and the invoice, and shown on the account page.

## Decisions and trade-offs

| In this demo | In production |
| --- | --- |
| **Data is in memory.** A restart loses changes, and two server instances can show different data. Idempotency holds within one instance. | Postgres, with each change in one transaction and a unique constraint on customer and key |
| **The customer id comes from the page**, so reviewers can switch customers without signing up. Everyone shares the same data. | The id comes from the server-side session, never from the page or the model |
| **Approval runs in the browser.** Someone who calls `/api/mcp` directly skips the card. | The session check above, plus AI Connect's one-time approval tokens, verified on the server |
| **No rate limit.** Only the request size is limited. | Limits per customer and per address |
| **No metering.** | Record tool calls per customer, for cost, abuse and usage-based billing |
| **No real payments.** An invoice is marked paid at once. | Charge through the payment provider with the same idempotency key, and confirm by webhook |

## Run it locally

You need Node.js 22 or later.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Put your site key in `.env.local`. You can create one at [plan.tensorpass.app/sites](https://plan.tensorpass.app/sites). The key is public and works on localhost. Then open <http://localhost:3000>.

With Docker:

```bash
docker build --build-arg NEXT_PUBLIC_AICONNECT_SITE_KEY=tpk_your_key -t planpilot .
docker run -p 3000:3000 planpilot
```

## Checks

```bash
npm run typecheck
npm run lint
npm test
```

The tests cover the billing rules, idempotency, and every MCP tool through a real MCP client. GitHub Actions runs them on every pull request.
