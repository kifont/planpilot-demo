import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { describe, expect, it } from "vitest";
import { createMcpServer } from "@/mcp/server";
import { buildSystemPrompt } from "./system-prompt";
import { TOOL_LABELS } from "./tool-labels";

const prompt = buildSystemPrompt({ id: "cus_noah", name: "Noah Dubois" });

async function listToolNames(): Promise<string[]> {
  const client = new Client({ name: "test", version: "1.0.0" });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await createMcpServer().connect(serverTransport);
  await client.connect(clientTransport);
  const { tools } = await client.listTools();
  await client.close();
  return tools.map(({ name }) => name);
}

describe("buildSystemPrompt", () => {
  it("names the selected customer", () => {
    expect(prompt).toContain("The customer is Noah Dubois. Their customer id is cus_noah.");
  });

  it("refers only to tools the MCP server offers", async () => {
    const mentioned = prompt.match(/\b(?:get|list|preview|change)_[a-z_]+/g);
    expect(await listToolNames()).toEqual(expect.arrayContaining(mentioned ?? []));
  });
});

describe("TOOL_LABELS", () => {
  it("labels every tool the MCP server offers", async () => {
    expect(Object.keys(TOOL_LABELS).sort()).toEqual((await listToolNames()).sort());
  });
});
