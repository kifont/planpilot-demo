import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { DEMO_TODAY } from "@/data/demo-date";
import { getPlan, getSubscription } from "@/data/store";
import { formatMoney } from "@/domain/money";
import { planPrice } from "@/domain/plan-change";
import { customerResult, READ_ONLY } from "../results";
import {
  customerIdSchema,
  dateSchema,
  intervalSchema,
  moneySchema,
  planIdSchema,
  planSelectionSchema,
} from "../schemas";

const outputSchema = {
  today: dateSchema,
  planId: planIdSchema,
  planName: z.string(),
  interval: intervalSchema,
  price: moneySchema.describe("Price per interval in euros"),
  status: z.enum(["active", "past_due", "canceled", "trialing"]),
  platform: z.enum(["web", "ios", "android"]),
  currentPeriodStart: dateSchema,
  currentPeriodEnd: dateSchema,
  cancelAtPeriodEnd: z.boolean(),
  scheduledChange: planSelectionSchema
    .nullable()
    .describe("Plan and interval that take over on currentPeriodEnd, null when none is scheduled"),
};

export function registerGetSubscription(server: McpServer) {
  server.registerTool(
    "get_subscription",
    {
      title: "Get subscription",
      description:
        "The customer's current plan, price, status, billing period and platform. The subscription " +
        "renews on currentPeriodEnd, or ends on that day when cancelAtPeriodEnd is true. Status " +
        "past_due means the last payment failed. Platform ios or android means the subscription is " +
        "billed by the App Store or Google Play and can only be changed there.",
      inputSchema: { customerId: customerIdSchema },
      outputSchema,
      annotations: READ_ONLY,
    },
    ({ customerId }) =>
      customerResult(customerId, ({ platform }) => {
        const subscription = getSubscription(customerId);
        const { planId, interval, status } = subscription;
        const plan = getPlan(planId);
        return {
          today: DEMO_TODAY,
          planId,
          planName: plan.name,
          interval,
          price: formatMoney(planPrice(plan, interval)),
          status,
          platform,
          currentPeriodStart: subscription.currentPeriodStart,
          currentPeriodEnd: subscription.currentPeriodEnd,
          cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
          scheduledChange: subscription.scheduledChange,
        };
      }),
  );
}
