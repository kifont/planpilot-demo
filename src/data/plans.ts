import type { Plan } from "@/domain/types";

export const plans: Plan[] = [
  {
    id: "free",
    name: "Free",
    monthlyPrice: 0,
    yearlyPrice: 0,
    limits: { notes: 100, storageGb: 1, members: 1 },
    features: ["Notes and checklists", "Sync on two devices"],
  },
  {
    id: "pro",
    name: "Pro",
    monthlyPrice: 999,
    yearlyPrice: 9990,
    limits: { notes: null, storageGb: 20, members: 2 },
    features: ["Sync on all devices", "Offline access", "Version history for 90 days"],
  },
  {
    id: "team",
    name: "Team",
    monthlyPrice: 2499,
    yearlyPrice: 24990,
    limits: { notes: null, storageGb: 100, members: 10 },
    features: ["Everything in Pro", "Shared notebooks", "Roles and permissions"],
  },
];
