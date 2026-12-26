import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { findCustomer } from "@/data/store";
import type { Customer } from "@/domain/types";

export const READ_ONLY = { readOnlyHint: true, openWorldHint: false };

/** Structured data for clients that read it, and the same JSON as text for those that do not. */
export function jsonResult(data: Record<string, unknown>): CallToolResult {
  return {
    content: [{ type: "text", text: JSON.stringify(data) }],
    structuredContent: data,
  };
}

/** Runs `read` for a known customer. An unknown id becomes an error result the model can explain. */
export function customerResult(
  customerId: string,
  read: (customer: Customer) => Record<string, unknown>,
): CallToolResult {
  const customer = findCustomer(customerId);
  if (!customer) {
    return { isError: true, content: [{ type: "text", text: `No customer with id ${customerId}` }] };
  }
  return jsonResult(read(customer));
}
