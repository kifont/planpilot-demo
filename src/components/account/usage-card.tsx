import { Card } from "@/components/card";
import type { UsageCheck, UsageMetric, UsageStatus } from "@/domain/limits";

const metrics: Record<UsageMetric, { label: string; unit: string }> = {
  notes: { label: "Notes", unit: "" },
  storageGb: { label: "Storage", unit: " GB" },
  members: { label: "Members", unit: "" },
};

const barColors: Record<UsageStatus, string> = {
  ok: "bg-accent",
  near: "bg-amber-500",
  over: "bg-red-600",
};

const warnings: Record<UsageStatus, string | null> = {
  ok: null,
  near: "Close to the limit",
  over: "Over the limit",
};

const number = new Intl.NumberFormat("en-IE");

function UsageRow({ metric, used, limit, percent, status }: UsageCheck) {
  const { label, unit } = metrics[metric];
  const warning = warnings[status];

  return (
    <li>
      <div className="flex justify-between gap-4 text-sm">
        <span className="font-medium">{label}</span>
        <span className="text-muted tabular-nums">
          {limit === null
            ? `${number.format(used)}, unlimited`
            : `${number.format(used)} of ${number.format(limit)}${unit}`}
        </span>
      </div>
      {percent !== null && (
        <div
          role="progressbar"
          aria-label={`${label} used`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.min(percent, 100)}
          className="mt-2 h-2 overflow-hidden rounded-full bg-line"
        >
          <div
            className={`h-full rounded-full ${barColors[status]}`}
            style={{ width: `${Math.min(percent, 100)}%` }}
          />
        </div>
      )}
      {warning && (
        <p className="mt-1.5 text-sm">
          {warning} ({percent}% used)
        </p>
      )}
    </li>
  );
}

export function UsageCard({ checks }: { checks: UsageCheck[] }) {
  return (
    <Card title="Usage">
      <ul className="space-y-5">
        {checks.map((check) => (
          <UsageRow key={check.metric} {...check} />
        ))}
      </ul>
    </Card>
  );
}
