import type { AuditLogEntry } from "@/domain/types";

export const auditLog: AuditLogEntry[] = [
  {
    id: "aud_2",
    at: "2026-10-03T08:41:00Z",
    customerId: "cus_emma",
    action: "change_plan",
    before: { planId: "free", interval: "month" },
    after: { planId: "pro", interval: "month" },
    effectiveDate: "2026-10-03",
    idempotencyKey: "seed-emma-free-to-pro",
  },
  {
    id: "aud_1",
    at: "2026-09-10T14:05:00Z",
    customerId: "cus_noah",
    action: "change_plan",
    before: { planId: "pro", interval: "month" },
    after: { planId: "pro", interval: "year" },
    effectiveDate: "2026-09-10",
    idempotencyKey: "seed-noah-monthly-to-yearly",
  },
];
