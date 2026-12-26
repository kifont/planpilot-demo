import type { PlanLimits, Usage } from "./types";

export type UsageStatus = "ok" | "near" | "over";
export type UsageMetric = keyof PlanLimits;

export interface UsageCheck {
  metric: UsageMetric;
  used: number;
  /** `null` means unlimited. */
  limit: number | null;
  /** Rounded percentage of the limit, or `null` when unlimited. */
  percent: number | null;
  status: UsageStatus;
}

const NEAR_LIMIT_RATIO = 0.8;

function check(metric: UsageMetric, used: number, limit: number | null): UsageCheck {
  if (limit === null) {
    return { metric, used, limit, percent: null, status: "ok" };
  }
  const ratio = used / limit;
  const status = ratio > 1 ? "over" : ratio >= NEAR_LIMIT_RATIO ? "near" : "ok";
  return { metric, used, limit, percent: Math.round(ratio * 100), status };
}

export function checkUsage(usage: Usage, limits: PlanLimits): UsageCheck[] {
  return [
    check("notes", usage.notesCount, limits.notes),
    check("storageGb", usage.storageUsedGb, limits.storageGb),
    check("members", usage.members, limits.members),
  ];
}
