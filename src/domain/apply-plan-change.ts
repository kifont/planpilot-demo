import { formatDateRange } from "./dates";
import type { PlanChangeInput, PlanChangeQuote } from "./plan-change";
import type { InvoiceLineItem, Plan, PlanSelection, Subscription } from "./types";

export interface PlanChangeOutcome {
  subscription: Subscription;
  /** Empty when nothing is due today. */
  lineItems: InvoiceLineItem[];
}

export function describeSelection(plan: Plan, { interval }: Pick<PlanSelection, "interval">): string {
  if (plan.id === "free") return plan.name;
  return `${plan.name}, ${interval === "year" ? "yearly" : "monthly"}`;
}

/** The subscription and invoice lines that follow from an accepted quote. Does not store them. */
export function applyPlanChange(input: PlanChangeInput, quote: PlanChangeQuote): PlanChangeOutcome {
  const { subscription, currentPlan, targetPlan, targetInterval, today } = input;
  const selection = { planId: targetPlan.id, interval: targetInterval };

  if (quote.effective === "at_renewal") {
    return { subscription: { ...subscription, scheduledChange: selection }, lineItems: [] };
  }

  const keepsPeriod = quote.renewalDate === subscription.currentPeriodEnd;
  const changed: Subscription = {
    ...subscription,
    ...selection,
    status: "active",
    currentPeriodStart: keepsPeriod ? subscription.currentPeriodStart : today,
    currentPeriodEnd: quote.renewalDate,
    scheduledChange: null,
  };
  if (quote.amountDueToday === 0) return { subscription: changed, lineItems: [] };

  const lineItems = [
    {
      description: `${describeSelection(targetPlan, selection)} (${formatDateRange(today, quote.renewalDate)})`,
      amount: quote.charge,
    },
  ];
  if (quote.credit > 0) {
    const unused = formatDateRange(today, subscription.currentPeriodEnd);
    lineItems.push({
      description: `Unused time on ${describeSelection(currentPlan, subscription)} (${unused})`,
      amount: -quote.credit,
    });
  }
  return { subscription: changed, lineItems };
}
