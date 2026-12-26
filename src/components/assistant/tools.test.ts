import { McpToolSource } from "@tensorpass/aiconnect";
import { afterEach, describe, expect, it, vi } from "vitest";
import { tools } from "./tools";

afterEach(() => vi.restoreAllMocks());

function spyOnServerCalls() {
  return vi.spyOn(McpToolSource.prototype, "callTool").mockResolvedValue("{}");
}

describe("tools", () => {
  it("replaces the model's idempotency key with a new one for every plan change", async () => {
    const send = spyOnServerCalls();
    const args = { customerId: "cus_emma", idempotencyKey: "reused-by-the-model" };
    await tools.callTool("change_plan", args);
    await tools.callTool("change_plan", args);

    const keys = send.mock.calls.map(([, sent]) => sent.idempotencyKey);
    expect(new Set([...keys, args.idempotencyKey]).size).toBe(3);
    expect(send.mock.calls[0][1]).toMatchObject({ customerId: "cus_emma" });
  });

  it("leaves the arguments of other tools alone", async () => {
    const send = spyOnServerCalls();
    const args = { customerId: "cus_emma" };
    await tools.callTool("get_usage", args);
    expect(send).toHaveBeenCalledWith("get_usage", args);
  });
});
