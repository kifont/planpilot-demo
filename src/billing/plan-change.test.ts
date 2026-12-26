import { beforeEach, describe, expect, it } from "vitest";
import { DEMO_TODAY } from "@/data/demo-date";
import {
  findCustomer,
  getSubscription,
  listAuditLog,
  listInvoices,
  resetStore,
} from "@/data/store";
import type { PlanSelection } from "@/domain/types";
import { changePlan } from "./plan-change";

const emma = findCustomer("cus_emma")!;
const lucas = findCustomer("cus_lucas")!;
const noah = findCustomer("cus_noah")!;

const teamMonthly: PlanSelection = { planId: "team", interval: "month" };
const proMonthly: PlanSelection = { planId: "pro", interval: "month" };
const proYearly: PlanSelection = { planId: "pro", interval: "year" };

beforeEach(resetStore);

/** Everything a plan change may touch, to prove that nothing moved. */
function snapshot(customerId: string) {
  return structuredClone({
    subscription: getSubscription(customerId),
    invoices: listInvoices(customerId),
    auditLog: listAuditLog(customerId),
  });
}

describe("changePlan", () => {
  it("upgrades today, invoices the difference and writes the audit log", () => {
    expect(changePlan(emma, teamMonthly, "key-1").status).toBe("changed");

    expect(getSubscription(emma.id)).toMatchObject({
      ...teamMonthly,
      currentPeriodStart: "2026-12-03",
      currentPeriodEnd: "2027-01-03",
      scheduledChange: null,
    });
    expect(listInvoices(emma.id)[0]).toEqual({
      id: "inv_1014",
      customerId: emma.id,
      date: DEMO_TODAY,
      amount: 920,
      currency: "EUR",
      status: "paid",
      lineItems: [
        { description: "Team, monthly (15 Dec 2026 to 3 Jan 2027)", amount: 1532 },
        { description: "Unused time on Pro, monthly (15 Dec 2026 to 3 Jan 2027)", amount: -612 },
      ],
    });
    expect(listAuditLog(emma.id)[0]).toMatchObject({
      before: proMonthly,
      after: teamMonthly,
      effectiveDate: DEMO_TODAY,
      idempotencyKey: "key-1",
    });
  });

  it("starts a new period when the billing interval changes", () => {
    changePlan(emma, proYearly, "key-1");
    expect(getSubscription(emma.id)).toMatchObject({
      ...proYearly,
      currentPeriodStart: DEMO_TODAY,
      currentPeriodEnd: "2027-12-15",
    });
  });

  it("schedules a shorter interval for the renewal day without an invoice", () => {
    const before = snapshot(noah.id);
    changePlan(noah, proMonthly, "key-1");

    expect(getSubscription(noah.id)).toEqual({
      ...before.subscription,
      scheduledChange: proMonthly,
    });
    expect(listInvoices(noah.id)).toEqual(before.invoices);
    expect(listAuditLog(noah.id)[0]).toMatchObject({
      after: proMonthly,
      effectiveDate: "2027-09-10",
    });
  });

  it("cancels a scheduled change without an invoice", () => {
    const before = snapshot(noah.id);
    changePlan(noah, proMonthly, "key-1");
    expect(changePlan(noah, proYearly, "key-2").status).toBe("changed");
    expect(getSubscription(noah.id)).toEqual(before.subscription);
    expect(listInvoices(noah.id)).toEqual(before.invoices);
  });

  it("changes nothing when the change is rejected", () => {
    const before = snapshot(lucas.id);
    expect(changePlan(lucas, proMonthly, "key-1")).toMatchObject({
      status: "rejected",
      rejection: { reason: "payment_past_due" },
    });
    expect(snapshot(lucas.id)).toEqual(before);
  });
});

describe("changePlan: idempotency", () => {
  it("applies a repeated key once and returns the first result", () => {
    const first = changePlan(emma, teamMonthly, "key-1");
    const after = snapshot(emma.id);
    expect(changePlan(emma, teamMonthly, "key-1")).toEqual({ ...first, status: "already_changed" });
    expect(snapshot(emma.id)).toEqual(after);
  });

  it("refuses a key that was used for a different change", () => {
    changePlan(emma, teamMonthly, "key-1");
    const after = snapshot(emma.id);
    expect(changePlan(emma, { ...teamMonthly, interval: "year" }, "key-1")).toEqual({
      status: "key_conflict",
    });
    expect(snapshot(emma.id)).toEqual(after);
  });

  it("keeps the keys of different customers apart", () => {
    changePlan(emma, teamMonthly, "key-1");
    expect(changePlan(noah, { planId: "team", interval: "year" }, "key-1").status).toBe("changed");
  });

  it("does not remember a rejected change", () => {
    changePlan(emma, proMonthly, "key-1");
    expect(changePlan(emma, teamMonthly, "key-1").status).toBe("changed");
  });
});

describe("resetStore", () => {
  it("brings back the seed data, even after changes", () => {
    const seed = snapshot(emma.id);
    changePlan(emma, teamMonthly, "key-1");
    resetStore();
    expect(snapshot(emma.id)).toEqual(seed);
    expect(changePlan(emma, teamMonthly, "key-1").status).toBe("changed");
  });
});
