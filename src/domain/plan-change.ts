import { addInterval } from "./dates";
import { checkUsage } from "./limits";
import { prorate } from "./proration";
import type {
  BillingInterval,
  Cents,
  Customer,
  IsoDate,
  Plan,
  PlanId,
  PlanSelection,
  Platform,
  Subscription,
  Usage,
} from "./types";

export type PlanChangeRejection =
  | "managed_in_store"
  | "payment_past_due"
  | "subscription_ending"
  | "no_change"
  | "usage_exceeds_limits";

export interface PlanChangeQuote {
  ok: true;
  /** Upgrades start today. Downgrades and yearly-to-monthly switches wait for the renewal day. */
  effective: "today" | "at_renewal";
  effectiveDate: IsoDate;
  /** Price of the new plan for the time being paid today. */
  charge: Cents;
  /** Value of the unused time on the current plan. */
  credit: Cents;
  /** Always `charge - credit`. */
  amountDueToday: Cents;
  renewalDate: IsoDate;
  renewalPrice: Cents;
}

export interface PlanChangeRejected {
  ok: false;
  reason: PlanChangeRejection;
  message: string;
}

export interface PlanChangeInput {
  customer: Customer;
  subscription: Subscription;
  usage: Usage;
  currentPlan: Plan;
  targetPlan: Plan;
  targetInterval: BillingInterval;
  today: IsoDate;
}

const PLAN_RANK: Record<PlanId, number> = { free: 0, pro: 1, team: 2 };

/** Stores that own the billing relationship, so we cannot change those subscriptions ourselves. */
export const STORE_NAMES: Record<Exclude<Platform, "web">, string> = {
  ios: "the App Store",
  android: "Google Play",
};

const METRIC_LABELS = { notes: "notes", storageGb: "GB of storage", members: "members" };

export function planPrice(plan: Plan, interval: BillingInterval): Cents {
  return interval === "year" ? plan.yearlyPrice : plan.monthlyPrice;
}

/** The Free plan has no price, so its billing interval makes no difference. */
function isSameSelection(a: PlanSelection, b: PlanSelection): boolean {
  return a.planId === b.planId && (a.planId === "free" || a.interval === b.interval);
}

function reject(reason: PlanChangeRejection, message: string): PlanChangeRejected {
  return { ok: false, reason, message };
}

function findRejection(input: PlanChangeInput): PlanChangeRejected | null {
  const { customer, subscription, usage, targetPlan, targetInterval } = input;

  if (customer.platform !== "web") {
    return reject(
      "managed_in_store",
      `This subscription is billed by ${STORE_NAMES[customer.platform]}, so the plan can only be changed there.`,
    );
  }
  if (subscription.status === "past_due") {
    return reject(
      "payment_past_due",
      "The last payment failed. Pay the open invoice before changing the plan.",
    );
  }
  if (subscription.status === "canceled" || subscription.cancelAtPeriodEnd) {
    return reject(
      "subscription_ending",
      "This subscription is canceled. Reactivate it before changing the plan.",
    );
  }

  // Choosing the current plan again is a real change when it cancels a scheduled one.
  const target = { planId: targetPlan.id, interval: targetInterval };
  if (isSameSelection(subscription.scheduledChange ?? subscription, target)) {
    return reject(
      "no_change",
      subscription.scheduledChange
        ? `The change to ${targetPlan.name} is already scheduled for the renewal day.`
        : `The subscription is already on ${targetPlan.name} with this billing.`,
    );
  }

  const exceeded = checkUsage(usage, targetPlan.limits).filter(({ status }) => status === "over");
  if (exceeded.length > 0) {
    const details = exceeded
      .map(({ metric, used, limit }) => `${used} of ${limit} ${METRIC_LABELS[metric]}`)
      .join(", ");
    return reject(
      "usage_exceeds_limits",
      `Current usage does not fit the ${targetPlan.name} plan: ${details}.`,
    );
  }
  return null;
}

/** Decides whether a plan change is allowed and what it costs. Does not change anything. */
export function quotePlanChange(input: PlanChangeInput): PlanChangeQuote | PlanChangeRejected {
  const rejection = findRejection(input);
  if (rejection) return rejection;

  const { subscription, currentPlan, targetPlan, targetInterval, today } = input;
  const renewalPrice = planPrice(targetPlan, targetInterval);

  const isDowngrade = PLAN_RANK[targetPlan.id] < PLAN_RANK[currentPlan.id];
  const isShorterInterval = subscription.interval === "year" && targetInterval === "month";
  const hasPaidPeriod = subscription.status === "active" && currentPlan.id !== "free";

  // The customer keeps what they already paid for, so there is nothing to charge or refund.
  if (isDowngrade || (hasPaidPeriod && isShorterInterval)) {
    return {
      ok: true,
      effective: "at_renewal",
      effectiveDate: subscription.currentPeriodEnd,
      charge: 0,
      credit: 0,
      amountDueToday: 0,
      renewalDate: subscription.currentPeriodEnd,
      renewalPrice,
    };
  }

  const period = { start: subscription.currentPeriodStart, end: subscription.currentPeriodEnd };
  const credit = hasPaidPeriod
    ? prorate(planPrice(currentPlan, subscription.interval), period, today)
    : 0;

  // Same billing interval keeps the renewal day; otherwise a full new period starts today.
  const keepsPeriod = hasPaidPeriod && subscription.interval === targetInterval;
  const charge = keepsPeriod ? prorate(renewalPrice, period, today) : renewalPrice;

  return {
    ok: true,
    effective: "today",
    effectiveDate: today,
    charge,
    credit,
    amountDueToday: charge - credit,
    renewalDate: keepsPeriod ? subscription.currentPeriodEnd : addInterval(today, targetInterval),
    renewalPrice,
  };
}
