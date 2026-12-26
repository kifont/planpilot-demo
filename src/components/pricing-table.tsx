import { formatMoney } from "@/domain/money";
import type { Plan, PlanLimits } from "@/domain/types";

function describeLimits({ notes, storageGb, members }: PlanLimits): string[] {
  return [
    notes === null ? "Unlimited notes" : `${notes} notes`,
    `${storageGb} GB of storage`,
    members === 1 ? "1 member" : `Up to ${members} members`,
  ];
}

export function PricingTable({ plans }: { plans: Plan[] }) {
  return (
    <ul className="grid gap-4 md:grid-cols-3">
      {plans.map((plan) => (
        <li key={plan.id} className="rounded-xl border border-line bg-white p-6">
          <h3 className="font-semibold">{plan.name}</h3>
          <p className="mt-3">
            <span className="text-3xl font-semibold tabular-nums">
              {formatMoney(plan.monthlyPrice)}
            </span>
            <span className="text-muted"> / month</span>
          </p>
          <p className="mt-1 text-sm text-muted">
            {plan.yearlyPrice > 0
              ? `or ${formatMoney(plan.yearlyPrice)} / year`
              : "No card needed"}
          </p>
          <ul className="mt-5 space-y-2 border-t border-line pt-5 text-sm">
            {[...describeLimits(plan.limits), ...plan.features].map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}
