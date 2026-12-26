import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { listAuditLog } from "@/data/store";
import { customerResult, READ_ONLY } from "../results";
import { customerIdSchema, dateSchema, planSelectionSchema } from "../schemas";

const outputSchema = {
  entries: z.array(
    z.object({
      id: z.string(),
      at: z.iso.datetime(),
      action: z.enum(["change_plan"]),
      before: planSelectionSchema,
      after: planSelectionSchema,
      effectiveDate: dateSchema.describe("The day the new plan takes over"),
    }),
  ),
};

export function registerGetAuditLog(server: McpServer) {
  server.registerTool(
    "get_audit_log",
    {
      title: "Get change history",
      description:
        "Past plan changes of the customer, newest first, with the plan and billing interval before " +
        "and after each one. An empty list means the plan was never changed.",
      inputSchema: { customerId: customerIdSchema },
      outputSchema,
      annotations: READ_ONLY,
    },
    ({ customerId }) =>
      customerResult(customerId, () => ({
        entries: listAuditLog(customerId).map(({ id, at, action, before, after, effectiveDate }) => ({
          id,
          at,
          action,
          before,
          after,
          effectiveDate,
        })),
      })),
  );
}
