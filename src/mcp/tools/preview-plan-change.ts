import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { DEMO_TODAY } from "@/data/demo-date";
import { getPlan, getSubscription, getUsage } from "@/data/store";
import { formatMoney } from "@/domain/money";
import { quotePlanChange, type PlanChangeQuote } from "@/domain/plan-change";
import { customerResult, READ_ONLY } from "../results";
import { customerIdSchema, dateSchema, intervalSchema, moneySchema, planIdSchema } from "../schemas";

const outputSchema = {
  allowed: z.boolean(),
  rejection: z
    .object({
      reason: z.enum([
        "managed_in_store",
        "payment_past_due",
        "subscription_ending",
        "no_change",
        "usage_exceeds_limits",
      ]),
      message: z.string(),
    })
    .nullable()
    .describe("Why the change is not possible, null when it is allowed"),
  quote: z
    .object({
      effective: z.enum(["today", "at_renewal"]),
      effectiveDate: dateSchema,
      charge: moneySchema,
      credit: moneySchema,
      amountDueToday: moneySchema,
      renewalDate: dateSchema,
      renewalPrice: moneySchema,
    })
    .nullable()
    .describe("What the change costs, null when it is not allowed"),
};

function formatQuote(quote: PlanChangeQuote) {
  return {
    effective: quote.effective,
    effectiveDate: quote.effectiveDate,
    charge: formatMoney(quote.charge),
    credit: formatMoney(quote.credit),
    amountDueToday: formatMoney(quote.amountDueToday),
    renewalDate: quote.renewalDate,
    renewalPrice: formatMoney(quote.renewalPrice),
  };
}

export function registerPreviewPlanChange(server: McpServer) {
  server.registerTool(
    "preview_plan_change",
    {
      title: "Preview plan change",
      description:
        "What moving the customer to another plan or billing interval would cost, without changing " +
        "anything. amountDueToday is charge (the new plan) minus credit (unused time on the current " +
        "plan). Upgrades start today; downgrades and switches from yearly to monthly wait for the " +
        "renewal day and cost nothing today. When allowed is false, explain rejection.message.",
      inputSchema: {
        customerId: customerIdSchema,
        targetPlanId: planIdSchema.describe(
          "Plan to move to. Use the current plan to change only the billing interval",
        ),
        interval: intervalSchema.describe(
          "Billing interval after the change: month or year. Use the current interval from " +
            "get_subscription unless the customer asks for another",
        ),
      },
      outputSchema,
      annotations: READ_ONLY,
    },
    ({ customerId, targetPlanId, interval }) =>
      customerResult(customerId, (customer) => {
        const subscription = getSubscription(customerId);
        const result = quotePlanChange({
          customer,
          subscription,
          usage: getUsage(customerId),
          currentPlan: getPlan(subscription.planId),
          targetPlan: getPlan(targetPlanId),
          targetInterval: interval,
          today: DEMO_TODAY,
        });
        return result.ok
          ? { allowed: true, rejection: null, quote: formatQuote(result) }
          : {
              allowed: false,
              rejection: { reason: result.reason, message: result.message },
              quote: null,
            };
      }),
  );
}
