import { describe, expect, it } from "vitest";
import { addInterval } from "@/domain/dates";
import { checkUsage } from "@/domain/limits";
import { planPrice } from "@/domain/plan-change";
import { DEMO_TODAY } from "./demo-date";
import {
  findCustomer,
  getPlan,
  getSubscription,
  getUsage,
  listAuditLog,
  listCustomers,
  listInvoices,
} from "./store";

describe.each(listCustomers())("seed data for $name", ({ id }) => {
  const subscription = getSubscription(id);
  const invoices = listInvoices(id);

  it("has a billing period that is one interval long and contains the demo day", () => {
    const { currentPeriodStart, currentPeriodEnd, interval } = subscription;
    expect(addInterval(currentPeriodStart, interval)).toBe(currentPeriodEnd);
    expect(currentPeriodStart <= DEMO_TODAY && DEMO_TODAY < currentPeriodEnd).toBe(true);
  });

  it("has invoices that add up, newest first", () => {
    for (const { amount, lineItems } of invoices) {
      expect(lineItems.reduce((sum, item) => sum + item.amount, 0)).toBe(amount);
    }
    const dates = invoices.map(({ date }) => date);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  it("was invoiced the plan price for the current period", () => {
    const [latest] = invoices;
    expect(latest.date).toBe(subscription.currentPeriodStart);
    expect(latest.lineItems[0].amount).toBe(
      planPrice(getPlan(subscription.planId), subscription.interval),
    );
  });

  it("has an audit log that ends on the current plan", () => {
    const [latest] = listAuditLog(id);
    if (latest) {
      const { planId, interval } = subscription;
      expect(latest.after).toEqual({ planId, interval });
    }
  });
});

describe("demo situations", () => {
  it("covers a failed payment, an iOS customer and a customer near the storage limit", () => {
    expect(getSubscription("cus_lucas").status).toBe("past_due");
    expect(listInvoices("cus_lucas")[0].status).toBe("failed");
    expect(findCustomer("cus_sofia")?.platform).toBe("ios");

    const storage = checkUsage(getUsage("cus_noah"), getPlan("pro").limits)[1];
    expect(storage).toMatchObject({ metric: "storageGb", status: "near" });
  });

  it("returns undefined for an unknown customer", () => {
    expect(findCustomer("cus_unknown")).toBeUndefined();
  });
});
