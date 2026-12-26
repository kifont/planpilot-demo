import type { IsoDate } from "@/domain/types";

/**
 * The demo runs on a fixed day so the seed data never goes stale: renewal dates stay in the
 * future and prorated amounts are the same for every reviewer.
 */
export const DEMO_TODAY: IsoDate = "2026-12-15";
