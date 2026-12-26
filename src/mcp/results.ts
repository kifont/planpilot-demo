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

/** An error the model can read and explain. */
export function errorResult(message: string): CallToolResult {
  return { isError: true, content: [{ type: "text", text: message }] };
}

export function unknownCustomer(customerId: string): CallToolResult {
  return errorResult(`No customer with id ${customerId}`);
}

/** Runs `read` for a known customer. */
export function customerResult(
  customerId: string,
  read: (customer: Customer) => Record<string, unknown>,
): CallToolResult {
  const customer = findCustomer(customerId);
  return customer ? jsonResult(read(customer)) : unknownCustomer(customerId);
}
