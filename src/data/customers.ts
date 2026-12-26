import type { Customer, Subscription, Usage } from "@/domain/types";

export const customers: Customer[] = [
  { id: "cus_emma", name: "Emma Novak", email: "emma@example.com", platform: "web" },
  { id: "cus_lucas", name: "Lucas Meyer", email: "lucas@example.com", platform: "web" },
  { id: "cus_sofia", name: "Sofia Rossi", email: "sofia@example.com", platform: "ios" },
  { id: "cus_noah", name: "Noah Dubois", email: "noah@example.com", platform: "web" },
];

export const subscriptions: Subscription[] = [
  {
    customerId: "cus_emma",
    planId: "pro",
    interval: "month",
    status: "active",
    currentPeriodStart: "2026-12-03",
    currentPeriodEnd: "2027-01-03",
    cancelAtPeriodEnd: false,
    scheduledChange: null,
  },
  {
    customerId: "cus_lucas",
    planId: "team",
    interval: "month",
    status: "past_due",
    currentPeriodStart: "2026-12-08",
    currentPeriodEnd: "2027-01-08",
    cancelAtPeriodEnd: false,
    scheduledChange: null,
  },
  {
    customerId: "cus_sofia",
    planId: "pro",
    interval: "year",
    status: "active",
    currentPeriodStart: "2026-06-20",
    currentPeriodEnd: "2027-06-20",
    cancelAtPeriodEnd: false,
    scheduledChange: null,
  },
  {
    customerId: "cus_noah",
    planId: "pro",
    interval: "year",
    status: "active",
    currentPeriodStart: "2026-09-10",
    currentPeriodEnd: "2027-09-10",
    cancelAtPeriodEnd: false,
    scheduledChange: null,
  },
];

export const usage: Usage[] = [
  { customerId: "cus_emma", notesCount: 1240, storageUsedGb: 6.4, members: 1 },
  { customerId: "cus_lucas", notesCount: 5310, storageUsedGb: 38.2, members: 4 },
  { customerId: "cus_sofia", notesCount: 412, storageUsedGb: 2.1, members: 1 },
  { customerId: "cus_noah", notesCount: 8765, storageUsedGb: 18.9, members: 1 },
];
