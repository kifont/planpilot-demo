import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { changePlan } from "@/billing/plan-change";
import { findCustomer } from "@/data/store";
import { formatQuote } from "../format-quote";
import { errorResult, jsonResult, unknownCustomer } from "../results";
import { planChangeInput, quoteSchema, rejectionSchema } from "../schemas";

const outputSchema = {
  status: z.enum(["changed", "already_changed", "rejected"]),
  rejection: rejectionSchema,
  quote: quoteSchema,
};

export function registerChangePlan(server: McpServer) {
  server.registerTool(
    "change_plan",
    {
      title: "Change plan",
      description:
        "Moves the customer to another plan or billing interval and charges the amount due today. " +
        "Call it only when the customer asks for the change, and call preview_plan_change first. " +
        "Status changed means it is done, or scheduled when quote.effective is at_renewal. " +
        "already_changed means this key was used before for the same change and nothing was " +
        "charged again. rejected means nothing changed: explain rejection.message.",
      inputSchema: {
        ...planChangeInput,
        idempotencyKey: z
          .string()
          .min(8)
          .max(64)
          .describe(
            "A new random value, such as a UUID, for each change the customer asks for. Repeat the " +
              "same value only to retry the same change",
          ),
      },
      outputSchema,
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    ({ customerId, targetPlanId, interval, idempotencyKey }) => {
      const customer = findCustomer(customerId);
      if (!customer) return unknownCustomer(customerId);

      const result = changePlan(customer, { planId: targetPlanId, interval }, idempotencyKey);
      switch (result.status) {
        case "key_conflict":
          return errorResult("This idempotency key was used for a different change. Use a new one.");
        case "rejected": {
          const { reason, message } = result.rejection;
          return jsonResult({ status: "rejected", rejection: { reason, message }, quote: null });
        }
        default:
          return jsonResult({
            status: result.status,
            rejection: null,
            quote: formatQuote(result.quote),
          });
      }
    },
  );
}
