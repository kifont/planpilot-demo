import type { Cents } from "./types";

const euro = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" });

export function formatMoney(amount: Cents): string {
  return euro.format(amount / 100);
}
