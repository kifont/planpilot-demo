import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { listInvoices } from "@/data/store";
import { formatMoney } from "@/domain/money";
import { customerResult, READ_ONLY } from "../results";
import { customerIdSchema, dateSchema, moneySchema } from "../schemas";

const DEFAULT_LIMIT = 12;
const MAX_LIMIT = 24;

const outputSchema = {
  invoices: z.array(
    z.object({
      id: z.string(),
      date: dateSchema,
      amount: moneySchema,
      status: z.enum(["paid", "failed", "refunded"]),
      lineItems: z.array(z.object({ description: z.string(), amount: moneySchema })),
    }),
  ),
};

export function registerListInvoices(server: McpServer) {
  server.registerTool(
    "list_invoices",
    {
      title: "List invoices",
      description:
        "The customer's invoices, newest first, with the line items that explain each charge. " +
        "A negative line item is a credit. Use it to explain why the customer was charged. " +
        "An empty list means the customer has never been invoiced.",
      inputSchema: {
        customerId: customerIdSchema,
        limit: z
          .number()
          .int()
          .min(1)
          .max(MAX_LIMIT)
          .default(DEFAULT_LIMIT)
          .describe(`How many invoices to return. Leave it out for the latest ${DEFAULT_LIMIT}`),
      },
      outputSchema,
      annotations: READ_ONLY,
    },
    ({ customerId, limit }) =>
      customerResult(customerId, () => ({
        invoices: listInvoices(customerId)
          .slice(0, limit)
          .map(({ id, date, amount, status, lineItems }) => ({
            id,
            date,
            amount: formatMoney(amount),
            status,
            lineItems: lineItems.map((item) => ({
              description: item.description,
              amount: formatMoney(item.amount),
            })),
          })),
      })),
  );
}
