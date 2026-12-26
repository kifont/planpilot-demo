import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { listPlans } from "@/data/store";
import { formatMoney } from "@/domain/money";
import { jsonResult, READ_ONLY } from "../results";
import { moneySchema, planIdSchema } from "../schemas";

const outputSchema = {
  plans: z.array(
    z.object({
      id: planIdSchema,
      name: z.string(),
      monthlyPrice: moneySchema,
      yearlyPrice: moneySchema,
      limits: z.object({
        notes: z.number().nullable().describe("null means unlimited"),
        storageGb: z.number(),
        members: z.number(),
      }),
      features: z.array(z.string()),
    }),
  ),
};

export function registerListPlans(server: McpServer) {
  server.registerTool(
    "list_plans",
    {
      title: "List plans",
      description:
        "All Northwind Notes plans with monthly and yearly prices, limits and features. " +
        "Use it to compare plans. For what a change would cost a customer, use preview_plan_change.",
      inputSchema: {},
      outputSchema,
      annotations: READ_ONLY,
    },
    () =>
      jsonResult({
        plans: listPlans().map((plan) => ({
          ...plan,
          monthlyPrice: formatMoney(plan.monthlyPrice),
          yearlyPrice: formatMoney(plan.yearlyPrice),
        })),
      }),
  );
}
