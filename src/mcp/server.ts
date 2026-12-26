import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerChangePlan } from "./tools/change-plan";
import { registerGetAuditLog } from "./tools/get-audit-log";
import { registerGetSubscription } from "./tools/get-subscription";
import { registerGetUsage } from "./tools/get-usage";
import { registerListInvoices } from "./tools/list-invoices";
import { registerListPlans } from "./tools/list-plans";
import { registerPreviewPlanChange } from "./tools/preview-plan-change";

export function createMcpServer(): McpServer {
  const server = new McpServer({ name: "planpilot", version: "1.0.0" });
  registerListPlans(server);
  registerGetSubscription(server);
  registerListInvoices(server);
  registerGetUsage(server);
  registerPreviewPlanChange(server);
  registerChangePlan(server);
  registerGetAuditLog(server);
  return server;
}
