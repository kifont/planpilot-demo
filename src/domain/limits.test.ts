import { describe, expect, it } from "vitest";
import { checkUsage } from "./limits";
import type { PlanLimits, Usage } from "./types";

const limits: PlanLimits = { notes: null, storageGb: 20, members: 2 };

function storageCheck(storageUsedGb: number) {
  const usage: Usage = { customerId: "cus_test", notesCount: 1, storageUsedGb, members: 1 };
  return checkUsage(usage, limits).find(({ metric }) => metric === "storageGb");
}

describe("checkUsage", () => {
  it.each([
    [15.9, "ok"],
    [16, "near"],
    [20, "near"],
    [20.1, "over"],
  ])("marks %d of 20 GB as %s", (used, status) => {
    expect(storageCheck(used)?.status).toBe(status);
  });

  it("treats a null limit as unlimited", () => {
    const usage: Usage = { customerId: "cus_test", notesCount: 1e6, storageUsedGb: 0, members: 1 };
    expect(checkUsage(usage, limits)[0]).toEqual({
      metric: "notes",
      used: 1e6,
      limit: null,
      percent: null,
      status: "ok",
    });
  });
});
