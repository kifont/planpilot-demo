import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { previewPlanChange } from "@/billing/plan-change";
import { formatQuote } from "../format-quote";
import { customerResult, READ_ONLY } from "../results";
import { planChangeInput, planChangePreviewOutput } from "../schemas";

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
      inputSchema: planChangeInput,
      outputSchema: planChangePreviewOutput,
      annotations: READ_ONLY,
    },
    ({ customerId, targetPlanId, interval }) =>
      customerResult(customerId, (customer) => {
        const result = previewPlanChange(customer, { planId: targetPlanId, interval });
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
