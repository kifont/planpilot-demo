import { Card } from "@/components/card";
import { getPlan } from "@/data/store";
import { describeSelection } from "@/domain/apply-plan-change";
import { formatDate } from "@/domain/dates";
import type { AuditLogEntry, PlanSelection } from "@/domain/types";

function describe(selection: PlanSelection): string {
  return describeSelection(getPlan(selection.planId), selection);
}

function AuditLogRow({ at, before, after, effectiveDate }: AuditLogEntry) {
  const isScheduled = effectiveDate > at.slice(0, 10);

  return (
    <li className="flex flex-wrap justify-between gap-x-4">
      <span>
        {describe(before)} → {describe(after)}
        {isScheduled && (
          <span className="text-muted"> (starts {formatDate(effectiveDate)})</span>
        )}
      </span>
      <time dateTime={at} className="text-muted">
        {formatDate(at)}
      </time>
    </li>
  );
}

export function AuditLogCard({ entries }: { entries: AuditLogEntry[] }) {
  return (
    <Card title="Change history">
      {entries.length === 0 ? (
        <p className="text-sm text-muted">No plan changes yet.</p>
      ) : (
        <ul className="space-y-3 text-sm">
          {entries.map((entry) => (
            <AuditLogRow key={entry.id} {...entry} />
          ))}
        </ul>
      )}
    </Card>
  );
}
