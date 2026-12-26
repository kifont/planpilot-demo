import { describe, expect, it } from "vitest";
import { POST } from "./route";

function post(body: string) {
  return POST(
    new Request("http://localhost/api/mcp", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
      },
      body,
    }),
  );
}

describe("POST /api/mcp", () => {
  it("answers a tool call without a session", async () => {
    const response = await post(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name: "get_subscription", arguments: { customerId: "cus_emma" } },
      }),
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("mcp-session-id")).toBeNull();
    expect(await response.text()).toContain('"planName":"Pro"');
  });

  it("rejects malformed JSON", async () => {
    expect((await post("{")).status).toBe(400);
  });

  it("rejects an oversized body", async () => {
    expect((await post(JSON.stringify({ padding: "x".repeat(70_000) }))).status).toBe(413);
  });
});
