import { describe, expect, it } from "vitest";
import { addInterval, daysBetween } from "./dates";

describe("daysBetween", () => {
  it("counts calendar days across a daylight saving change", () => {
    expect(daysBetween("2026-03-28", "2026-03-30")).toBe(2);
  });
});

describe("addInterval", () => {
  it("adds a month across a year boundary", () => {
    expect(addInterval("2026-12-15", "month")).toBe("2027-01-15");
  });

  it("clamps to the last day of a shorter month", () => {
    expect(addInterval("2027-01-31", "month")).toBe("2027-02-28");
  });

  it("clamps 29 February when adding a year", () => {
    expect(addInterval("2028-02-29", "year")).toBe("2029-02-28");
  });
});
