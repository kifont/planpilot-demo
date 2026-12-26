import { formatMoney } from "@/domain/money";
import type { PlanChangeQuote } from "@/domain/plan-change";

export function formatQuote(quote: PlanChangeQuote) {
  return {
    effective: quote.effective,
    effectiveDate: quote.effectiveDate,
    charge: formatMoney(quote.charge),
    credit: formatMoney(quote.credit),
    amountDueToday: formatMoney(quote.amountDueToday),
    renewalDate: quote.renewalDate,
    renewalPrice: formatMoney(quote.renewalPrice),
  };
}
