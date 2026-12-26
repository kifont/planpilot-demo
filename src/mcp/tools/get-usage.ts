import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { getPlan, getSubscription, getUsage } from "@/data/store";
import { checkUsage } from "@/domain/limits";
import { customerResult, READ_ONLY } from "../results";
import { customerIdSchema } from "../schemas";

const outputSchema = {
  planName: z.string(),
  usage: z.array(
    z.object({
      metric: z.enum(["notes", "storageGb", "members"]),
      used: z.number(),
      limit: z.number().nullable().describe("null means unlimited"),
      percent: z.number().nullable().describe("Share of the limit in use, null when unlimited"),
      status: z.enum(["ok", "near", "over"]),
    }),
  ),
};

export function registerGetUsage(server: McpServer) {
  server.registerTool(
    "get_usage",
    {
      title: "Get usage",
      description:
        "How much of the current plan's limits the customer uses: notes, storage in GB and members. " +
        "Status near means at least 80% of the limit is used, and over means the limit is exceeded.",
      inputSchema: { customerId: customerIdSchema },
      outputSchema,
      annotations: READ_ONLY,
    },
    ({ customerId }) =>
      customerResult(customerId, () => {
        const plan = getPlan(getSubscription(customerId).planId);
        return { planName: plan.name, usage: checkUsage(getUsage(customerId), plan.limits) };
      }),
  );
}
