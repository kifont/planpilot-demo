import { describe, expect, it } from "vitest";
import { prorate } from "./proration";

const december = { start: "2026-12-03", end: "2027-01-03" };

describe("prorate", () => {
  it("returns the full price on the first day", () => {
    expect(prorate(999, december, "2026-12-03")).toBe(999);
  });

  it("returns the share of the remaining days, rounded to a cent", () => {
    // 19 of 31 days left: 999 * 19 / 31 = 612.29
    expect(prorate(999, december, "2026-12-15")).toBe(612);
  });

  it("returns zero on and after the renewal day", () => {
    expect(prorate(999, december, "2027-01-03")).toBe(0);
    expect(prorate(999, december, "2027-02-01")).toBe(0);
  });

  it("never exceeds the full price before the period starts", () => {
    expect(prorate(999, december, "2026-11-01")).toBe(999);
  });

  it("rejects an empty period", () => {
    expect(() => prorate(999, { start: "2026-12-03", end: "2026-12-03" }, "2026-12-03")).toThrow(
      RangeError,
    );
  });
});
