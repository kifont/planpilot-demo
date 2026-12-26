import { Card } from "@/components/card";
import { getPlan } from "@/data/store";
import { formatDate } from "@/domain/dates";
import type { AuditLogEntry, PlanSelection } from "@/domain/types";

function describeSelection({ planId, interval }: PlanSelection): string {
  const { name } = getPlan(planId);
  if (planId === "free") return name;
  return `${name} ${interval === "year" ? "yearly" : "monthly"}`;
}

export function AuditLogCard({ entries }: { entries: AuditLogEntry[] }) {
  return (
    <Card title="Change history">
      {entries.length === 0 ? (
        <p className="text-sm text-muted">No plan changes yet.</p>
      ) : (
        <ul className="space-y-3 text-sm">
          {entries.map(({ id, at, before, after }) => (
            <li key={id} className="flex flex-wrap justify-between gap-x-4">
              <span>
                Plan changed from {describeSelection(before)} to {describeSelection(after)}
              </span>
              <time dateTime={at} className="text-muted">
                {formatDate(at)}
              </time>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
