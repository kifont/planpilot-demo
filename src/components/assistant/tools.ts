import { McpToolSource } from "@tensorpass/aiconnect";

/**
 * Our MCP server, with a fresh idempotency key for every plan change. The key is made here, once
 * per approved call, because a model may repeat an old one. If the browser sends the same request
 * twice, both copies carry the same key and the server applies the change once.
 */
class BillingToolSource extends McpToolSource {
  override callTool(...[name, args, ...rest]: Parameters<McpToolSource["callTool"]>) {
    const keyed =
      name === "change_plan" ? { ...args, idempotencyKey: crypto.randomUUID() } : args;
    return super.callTool(name, keyed, ...rest);
  }
}

/** One connection, shared by the chat and the approval card. */
export const tools = new BillingToolSource("/api/mcp", "PlanPilot");
