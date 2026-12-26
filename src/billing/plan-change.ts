import { DEMO_TODAY, demoNow } from "@/data/demo-date";
import {
  findCompletedPlanChange,
  getPlan,
  getSubscription,
  getUsage,
  savePlanChange,
} from "@/data/store";
import { applyPlanChange } from "@/domain/apply-plan-change";
import {
  quotePlanChange,
  type PlanChangeInput,
  type PlanChangeQuote,
  type PlanChangeRejected,
} from "@/domain/plan-change";
import type { Customer, PlanSelection } from "@/domain/types";

function loadPlanChange(customer: Customer, target: PlanSelection): PlanChangeInput {
  const subscription = getSubscription(customer.id);
  return {
    customer,
    subscription,
    usage: getUsage(customer.id),
    currentPlan: getPlan(subscription.planId),
    targetPlan: getPlan(target.planId),
    targetInterval: target.interval,
    today: DEMO_TODAY,
  };
}

export function previewPlanChange(
  customer: Customer,
  target: PlanSelection,
): PlanChangeQuote | PlanChangeRejected {
  return quotePlanChange(loadPlanChange(customer, target));
}

export type PlanChangeResult =
  | { status: "changed"; quote: PlanChangeQuote }
  /** The key was used before for this same change, so this is the first result again. */
  | { status: "already_changed"; quote: PlanChangeQuote }
  | { status: "rejected"; rejection: PlanChangeRejected }
  /** The key was used before for a different change. */
  | { status: "key_conflict" };

/**
 * Applies a plan change at most once per customer and idempotency key.
 * It runs without `await`, so two requests on one server cannot interleave between check and save.
 */
export function changePlan(
  customer: Customer,
  target: PlanSelection,
  idempotencyKey: string,
): PlanChangeResult {
  const earlier = findCompletedPlanChange(customer.id, idempotencyKey);
  if (earlier) {
    const isSameChange =
      earlier.selection.planId === target.planId && earlier.selection.interval === target.interval;
    return isSameChange
      ? { status: "already_changed", quote: earlier.quote }
      : { status: "key_conflict" };
  }

  // A rejected change is not remembered, so the same key works once the problem is solved.
  const input = loadPlanChange(customer, target);
  const quote = quotePlanChange(input);
  if (!quote.ok) return { status: "rejected", rejection: quote };

  const { subscription: before } = input;
  const { subscription, lineItems } = applyPlanChange(input, quote);
  savePlanChange({
    subscription,
    invoice:
      lineItems.length > 0
        ? {
            customerId: customer.id,
            date: DEMO_TODAY,
            amount: quote.amountDueToday,
            currency: "EUR",
            status: "paid",
            lineItems,
          }
        : null,
    auditEntry: {
      at: demoNow(),
      customerId: customer.id,
      action: "change_plan",
      before: { planId: before.planId, interval: before.interval },
      after: target,
      effectiveDate: quote.effectiveDate,
      idempotencyKey,
    },
    completed: { customerId: customer.id, idempotencyKey, selection: target, quote },
  });
  return { status: "changed", quote };
}
