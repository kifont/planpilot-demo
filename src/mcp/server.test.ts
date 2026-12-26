import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { resetStore } from "@/data/store";
import { createMcpServer } from "./server";

/** Goes through a real MCP client, so input and output schemas are checked on every call. */
const client = new Client({ name: "test", version: "1.0.0" });

beforeAll(async () => {
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await createMcpServer().connect(serverTransport);
  await client.connect(clientTransport);
  await client.listTools();
});

beforeEach(resetStore);

afterAll(() => client.close());

async function call(name: string, args: Record<string, unknown> = {}): Promise<CallToolResult> {
  return (await client.callTool({ name, arguments: args })) as CallToolResult;
}

async function read(name: string, args?: Record<string, unknown>) {
  const result = await call(name, args);
  expect(result.isError).toBeFalsy();
  return result.structuredContent;
}

describe("tool list", () => {
  it("describes every tool and marks change_plan as the only one that writes", async () => {
    const { tools } = await client.listTools();
    expect(tools.map(({ name }) => name)).toEqual([
      "list_plans",
      "get_subscription",
      "list_invoices",
      "get_usage",
      "preview_plan_change",
      "change_plan",
      "get_audit_log",
    ]);
    for (const { name, title, description, annotations } of tools) {
      expect(title).toBeTruthy();
      expect(description).toBeTruthy();
      expect(annotations?.readOnlyHint).toBe(name !== "change_plan");
    }
  });
});

describe("list_plans", () => {
  it("returns every plan with formatted prices and limits", async () => {
    expect(await read("list_plans")).toMatchObject({
      plans: [
        { id: "free", monthlyPrice: "€0.00" },
        {
          id: "pro",
          monthlyPrice: "€9.99",
          yearlyPrice: "€99.90",
          limits: { notes: null, storageGb: 20, members: 2 },
        },
        { id: "team", monthlyPrice: "€24.99" },
      ],
    });
  });

  it("repeats the structured data as text", async () => {
    const { content, structuredContent } = await call("list_plans");
    expect(content).toEqual([{ type: "text", text: JSON.stringify(structuredContent) }]);
  });
});

describe("get_subscription", () => {
  it("returns the plan, price, renewal date and platform", async () => {
    expect(await read("get_subscription", { customerId: "cus_emma" })).toEqual({
      today: "2026-12-15",
      planId: "pro",
      planName: "Pro",
      interval: "month",
      price: "€9.99",
      status: "active",
      platform: "web",
      currentPeriodStart: "2026-12-03",
      currentPeriodEnd: "2027-01-03",
      cancelAtPeriodEnd: false,
      scheduledChange: null,
    });
  });
});

describe("list_invoices", () => {
  it("explains a charge with its line items, credits included", async () => {
    expect(await read("list_invoices", { customerId: "cus_noah", limit: 1 })).toEqual({
      invoices: [
        {
          id: "inv_1005",
          date: "2026-09-10",
          amount: "€93.45",
          status: "paid",
          lineItems: [
            { description: "Pro, yearly (10 Sep 2026 to 10 Sep 2027)", amount: "€99.90" },
            {
              description: "Unused time on Pro, monthly (10 Sep 2026 to 30 Sep 2026)",
              amount: "-€6.45",
            },
          ],
        },
      ],
    });
  });

  it("returns every invoice when no limit is given", async () => {
    const result = await read("list_invoices", { customerId: "cus_emma" });
    expect(result?.invoices).toHaveLength(3);
  });

  it.each([0, 25, 1.5])("rejects a limit of %d", async (limit) => {
    expect((await call("list_invoices", { customerId: "cus_emma", limit })).isError).toBe(true);
  });
});

describe("get_usage", () => {
  it("compares usage with the limits of the current plan", async () => {
    expect(await read("get_usage", { customerId: "cus_noah" })).toEqual({
      planName: "Pro",
      usage: [
        { metric: "notes", used: 8765, limit: null, percent: null, status: "ok" },
        { metric: "storageGb", used: 18.9, limit: 20, percent: 95, status: "near" },
        { metric: "members", used: 1, limit: 2, percent: 50, status: "ok" },
      ],
    });
  });
});

describe("preview_plan_change", () => {
  it("quotes an upgrade", async () => {
    const args = { customerId: "cus_emma", targetPlanId: "team", interval: "month" };
    expect(await read("preview_plan_change", args)).toEqual({
      allowed: true,
      rejection: null,
      quote: {
        effective: "today",
        effectiveDate: "2026-12-15",
        charge: "€15.32",
        credit: "€6.12",
        amountDueToday: "€9.20",
        renewalDate: "2027-01-03",
        renewalPrice: "€24.99",
      },
    });
  });

  it.each([
    ["cus_sofia", "managed_in_store"],
    ["cus_lucas", "payment_past_due"],
  ])("explains why %s cannot change plan", async (customerId, reason) => {
    const args = { customerId, targetPlanId: "pro", interval: "month" };
    expect(await read("preview_plan_change", args)).toMatchObject({
      allowed: false,
      rejection: { reason, message: expect.any(String) },
      quote: null,
    });
  });

  it("rejects a plan that does not exist", async () => {
    const args = { customerId: "cus_emma", targetPlanId: "enterprise", interval: "month" };
    expect((await call("preview_plan_change", args)).isError).toBe(true);
  });
});

describe("change_plan", () => {
  const toYearly = {
    customerId: "cus_emma",
    targetPlanId: "pro",
    interval: "year",
    idempotencyKey: "key-00000001",
  };

  it("changes the plan, and the other tools show it", async () => {
    expect(await read("change_plan", toYearly)).toMatchObject({
      status: "changed",
      rejection: null,
      quote: { effective: "today", amountDueToday: "€93.78", renewalDate: "2027-12-15" },
    });

    const customerId = "cus_emma";
    expect(await read("get_subscription", { customerId })).toMatchObject({
      interval: "year",
      price: "€99.90",
      currentPeriodEnd: "2027-12-15",
    });
    expect(await read("list_invoices", { customerId, limit: 1 })).toMatchObject({
      invoices: [{ id: "inv_1014", date: "2026-12-15", amount: "€93.78", status: "paid" }],
    });
    expect((await read("get_audit_log", { customerId }))?.entries).toHaveLength(2);
  });

  it("returns the first result for a repeated key", async () => {
    const first = await read("change_plan", toYearly);
    expect(await read("change_plan", toYearly)).toEqual({ ...first, status: "already_changed" });
  });

  it("returns an error when the key was used for another change", async () => {
    await read("change_plan", toYearly);
    expect((await call("change_plan", { ...toYearly, targetPlanId: "team" })).isError).toBe(true);
  });

  it("rejects a store-managed subscription", async () => {
    expect(await read("change_plan", { ...toYearly, customerId: "cus_sofia", targetPlanId: "team" })).toEqual({
      status: "rejected",
      rejection: { reason: "managed_in_store", message: expect.stringContaining("App Store") },
      quote: null,
    });
  });

  it("requires an idempotency key", async () => {
    expect((await call("change_plan", { ...toYearly, idempotencyKey: undefined })).isError).toBe(true);
  });
});

describe("get_audit_log", () => {
  it("returns past plan changes without the internal idempotency key", async () => {
    expect(await read("get_audit_log", { customerId: "cus_noah" })).toEqual({
      entries: [
        {
          id: "aud_1",
          at: "2026-09-10T14:05:00Z",
          action: "change_plan",
          before: { planId: "pro", interval: "month" },
          after: { planId: "pro", interval: "year" },
          effectiveDate: "2026-09-10",
        },
      ],
    });
  });

  it("returns an empty list when nothing changed", async () => {
    expect(await read("get_audit_log", { customerId: "cus_lucas" })).toEqual({ entries: [] });
  });
});

describe("unknown customer", () => {
  it.each([
    ["get_subscription", {}],
    ["list_invoices", {}],
    ["get_usage", {}],
    ["preview_plan_change", { targetPlanId: "team", interval: "month" }],
    ["change_plan", { targetPlanId: "team", interval: "month", idempotencyKey: "key-00000001" }],
    ["get_audit_log", {}],
  ])("%s returns an error the model can explain", async (name, args) => {
    expect(await call(name, { ...args, customerId: "cus_nobody" })).toEqual({
      isError: true,
      content: [{ type: "text", text: "No customer with id cus_nobody" }],
    });
  });
});
