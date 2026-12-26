import { Badge, type BadgeTone } from "@/components/badge";
import { Card } from "@/components/card";
import { formatDate } from "@/domain/dates";
import { formatMoney } from "@/domain/money";
import type { Invoice, InvoiceStatus } from "@/domain/types";

const statusBadges: Record<InvoiceStatus, { label: string; tone: BadgeTone }> = {
  paid: { label: "Paid", tone: "good" },
  failed: { label: "Failed", tone: "bad" },
  refunded: { label: "Refunded", tone: "neutral" },
};

function InvoiceRow({ date, lineItems, status, amount }: Invoice) {
  const badge = statusBadges[status];

  return (
    <tr className="border-t border-line align-top">
      <td className="whitespace-nowrap py-3 pr-4">{formatDate(date)}</td>
      <td className="min-w-56 py-3 pr-4">
        <ul className="space-y-1">
          {lineItems.map((item) => (
            <li key={item.description}>
              {item.description}
              {lineItems.length > 1 && (
                <span className="ml-1.5 whitespace-nowrap text-muted tabular-nums">
                  {formatMoney(item.amount)}
                </span>
              )}
            </li>
          ))}
        </ul>
      </td>
      <td className="py-3 pr-4">
        <Badge tone={badge.tone}>{badge.label}</Badge>
      </td>
      <td className="py-3 text-right font-medium tabular-nums">{formatMoney(amount)}</td>
    </tr>
  );
}

export function InvoicesCard({ invoices }: { invoices: Invoice[] }) {
  return (
    <Card title="Invoices">
      {invoices.length === 0 ? (
        <p className="text-sm text-muted">No invoices yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-muted">
              <tr>
                <th className="pb-2 pr-4 font-normal">Date</th>
                <th className="pb-2 pr-4 font-normal">Details</th>
                <th className="pb-2 pr-4 font-normal">Status</th>
                <th className="pb-2 text-right font-normal">Amount</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((invoice) => (
                <InvoiceRow key={invoice.id} {...invoice} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
