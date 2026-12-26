import { describe, expect, it } from "vitest";
import { plans } from "@/data/plans";
import { quotePlanChange, type PlanChangeInput } from "./plan-change";
import type { BillingInterval, Plan, PlanId, Subscription } from "./types";

function plan(id: PlanId): Plan {
  return plans.find((candidate) => candidate.id === id)!;
}

interface Scenario {
  from?: PlanId;
  to: PlanId;
  interval: BillingInterval;
  subscription?: Partial<Subscription>;
  overrides?: Partial<PlanChangeInput>;
}

/** Defaults: a web customer on Pro monthly, 19 of 31 days left, with usage that fits every plan. */
function quote({ from = "pro", to, interval, subscription, overrides }: Scenario) {
  return quotePlanChange({
    customer: { id: "cus_test", name: "Test", email: "test@example.com", platform: "web" },
    subscription: {
      customerId: "cus_test",
      planId: from,
      interval: "month",
      status: "active",
      currentPeriodStart: "2026-12-03",
      currentPeriodEnd: "2027-01-03",
      cancelAtPeriodEnd: false,
      scheduledChange: null,
      ...subscription,
    },
    usage: { customerId: "cus_test", notesCount: 10, storageUsedGb: 0.5, members: 1 },
    currentPlan: plan(from),
    targetPlan: plan(to),
    targetInterval: interval,
    today: "2026-12-15",
    ...overrides,
  });
}

const yearlyPeriod: Partial<Subscription> = {
  interval: "year",
  currentPeriodStart: "2026-09-10",
  currentPeriodEnd: "2027-09-10",
};

describe("quotePlanChange: changes that start today", () => {
  it("charges the prorated difference for an upgrade and keeps the renewal day", () => {
    expect(quote({ to: "team", interval: "month" })).toEqual({
      ok: true,
      effective: "today",
      effectiveDate: "2026-12-15",
      charge: 1532,
      credit: 612,
      amountDueToday: 920,
      renewalDate: "2027-01-03",
      renewalPrice: 2499,
    });
  });

  it("starts a new year today when switching to yearly billing", () => {
    expect(quote({ to: "pro", interval: "year" })).toMatchObject({
      effective: "today",
      charge: 9990,
      credit: 612,
      amountDueToday: 9378,
      renewalDate: "2027-12-15",
      renewalPrice: 9990,
    });
  });

  it("charges the full price when leaving the Free plan", () => {
    expect(quote({ from: "free", to: "pro", interval: "month" })).toMatchObject({
      effective: "today",
      credit: 0,
      amountDueToday: 999,
      renewalDate: "2027-01-15",
    });
  });

  it("gives no credit for a trial, because nothing was paid", () => {
    expect(
      quote({ to: "team", interval: "month", subscription: { status: "trialing" } }),
    ).toMatchObject({ effective: "today", credit: 0, amountDueToday: 2499 });
  });
});

describe("quotePlanChange: cancelling a scheduled change", () => {
  it("keeps the current plan for free", () => {
    const scheduledChange = { planId: "free", interval: "month" } as const;
    expect(quote({ to: "pro", interval: "month", subscription: { scheduledChange } })).toMatchObject({
      effective: "today",
      amountDueToday: 0,
      renewalDate: "2027-01-03",
      renewalPrice: 999,
    });
  });
});

describe("quotePlanChange: changes that wait for the renewal day", () => {
  it("schedules a downgrade and charges nothing today", () => {
    expect(quote({ from: "team", to: "pro", interval: "month" })).toMatchObject({
      effective: "at_renewal",
      effectiveDate: "2027-01-03",
      amountDueToday: 0,
      renewalPrice: 999,
    });
  });

  it("schedules a downgrade even when it switches to yearly billing", () => {
    expect(quote({ from: "team", to: "pro", interval: "year" })).toMatchObject({
      effective: "at_renewal",
      renewalPrice: 9990,
    });
  });

  it.each<PlanId>(["pro", "team"])("schedules a switch from Pro yearly to %s monthly", (to) => {
    expect(quote({ to, interval: "month", subscription: yearlyPeriod })).toMatchObject({
      effective: "at_renewal",
      effectiveDate: "2027-09-10",
      amountDueToday: 0,
    });
  });
});

describe("quotePlanChange: rejections", () => {
  it.each([
    ["ios", "App Store"],
    ["android", "Google Play"],
  ] as const)("sends %s customers to the %s", (platform, store) => {
    const customer = { id: "cus_test", name: "Test", email: "test@example.com", platform };
    expect(quote({ to: "team", interval: "month", overrides: { customer } })).toMatchObject({
      ok: false,
      reason: "managed_in_store",
      message: expect.stringContaining(store),
    });
  });

  it("requires a failed payment to be settled first", () => {
    expect(
      quote({ to: "team", interval: "month", subscription: { status: "past_due" } }),
    ).toMatchObject({ ok: false, reason: "payment_past_due" });
  });

  it.each<Partial<Subscription>>([{ status: "canceled" }, { cancelAtPeriodEnd: true }])(
    "rejects an ending subscription: %o",
    (subscription) => {
      expect(quote({ to: "team", interval: "month", subscription })).toMatchObject({
        ok: false,
        reason: "subscription_ending",
      });
    },
  );

  it("rejects the current plan and interval", () => {
    expect(quote({ to: "pro", interval: "month" })).toMatchObject({ ok: false, reason: "no_change" });
  });

  it("rejects a change that is already scheduled", () => {
    const scheduledChange = { planId: "pro", interval: "month" } as const;
    expect(
      quote({ from: "team", to: "pro", interval: "month", subscription: { scheduledChange } }),
    ).toMatchObject({ ok: false, reason: "no_change", message: expect.stringContaining("already scheduled") });
  });

  it("ignores the interval on the Free plan, which has no price", () => {
    expect(quote({ from: "free", to: "free", interval: "year" })).toMatchObject({
      ok: false,
      reason: "no_change",
    });
  });

  it("rejects a plan that is too small and names every exceeded limit", () => {
    const usage = { customerId: "cus_test", notesCount: 1240, storageUsedGb: 6.4, members: 1 };
    expect(quote({ to: "free", interval: "month", overrides: { usage } })).toMatchObject({
      ok: false,
      reason: "usage_exceeds_limits",
      message: "Current usage does not fit the Free plan: 1240 of 100 notes, 6.4 of 1 GB of storage.",
    });
  });
});
