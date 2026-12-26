import { McpToolSource } from "@tensorpass/aiconnect";

/** One connection to our MCP server, shared by the chat and the approval card. */
export const tools = new McpToolSource("/api/mcp", "PlanPilot");
