import type { PlanChangeQuote } from "@/domain/plan-change";
import type {
  AuditLogEntry,
  Customer,
  Invoice,
  Plan,
  PlanId,
  PlanSelection,
  Subscription,
  Usage,
} from "@/domain/types";
import { auditLog } from "./audit-log";
import { customers, subscriptions, usage } from "./customers";
import { invoices } from "./invoices";
import { plans } from "./plans";

/** The only way the app reads and writes data, so a real database could replace the seed arrays. */

export interface CompletedPlanChange {
  customerId: string;
  idempotencyKey: string;
  selection: PlanSelection;
  quote: PlanChangeQuote;
}

interface StoreState {
  subscriptions: Subscription[];
  invoices: Invoice[];
  auditLog: AuditLogEntry[];
  completedPlanChanges: CompletedPlanChange[];
}

/** Pages and the MCP route are bundled apart, so the state they share lives on `globalThis`. */
const shared = globalThis as typeof globalThis & { planPilotStore?: StoreState };

function createState(): StoreState {
  return structuredClone({ subscriptions, invoices, auditLog, completedPlanChanges: [] });
}

function state(): StoreState {
  return (shared.planPilotStore ??= createState());
}

/** Brings back the seed data. */
export function resetStore(): void {
  shared.planPilotStore = createState();
}

function required<T>(value: T | undefined, label: string): T {
  if (value === undefined) throw new Error(`${label} not found`);
  return value;
}

export function listPlans(): Plan[] {
  return plans;
}

export function getPlan(id: PlanId): Plan {
  return required(plans.find((plan) => plan.id === id), `Plan ${id}`);
}

export function listCustomers(): Customer[] {
  return customers;
}

/** Returns `undefined` for an unknown id, because the id comes from outside the app. */
export function findCustomer(id: string): Customer | undefined {
  return customers.find((customer) => customer.id === id);
}

export function getSubscription(customerId: string): Subscription {
  return required(
    state().subscriptions.find((subscription) => subscription.customerId === customerId),
    `Subscription for ${customerId}`,
  );
}

export function getUsage(customerId: string): Usage {
  return required(usage.find((entry) => entry.customerId === customerId), `Usage for ${customerId}`);
}

/** Newest first. */
export function listInvoices(customerId: string): Invoice[] {
  return state()
    .invoices.filter((invoice) => invoice.customerId === customerId)
    .sort((a, b) => b.date.localeCompare(a.date));
}

/** Newest first. */
export function listAuditLog(customerId: string): AuditLogEntry[] {
  return state()
    .auditLog.filter((entry) => entry.customerId === customerId)
    .sort((a, b) => b.at.localeCompare(a.at));
}

export function findCompletedPlanChange(
  customerId: string,
  idempotencyKey: string,
): CompletedPlanChange | undefined {
  return state().completedPlanChanges.find(
    (change) => change.customerId === customerId && change.idempotencyKey === idempotencyKey,
  );
}

export interface PlanChangeRecord {
  subscription: Subscription;
  /** `null` when nothing was charged. */
  invoice: Omit<Invoice, "id"> | null;
  auditEntry: Omit<AuditLogEntry, "id">;
  completed: CompletedPlanChange;
}

/** Saves every part of a plan change together, as one database transaction would. */
export function savePlanChange({ subscription, invoice, auditEntry, completed }: PlanChangeRecord) {
  const current = state();
  const { customerId } = subscription;
  current.subscriptions = current.subscriptions.map((existing) =>
    existing.customerId === customerId ? subscription : existing,
  );
  // Newest entries go first, so they stay on top when two share a date.
  if (invoice) {
    current.invoices.unshift({ ...invoice, id: `inv_${1005 + current.invoices.length}` });
  }
  current.auditLog.unshift({ ...auditEntry, id: `aud_${current.auditLog.length + 1}` });
  current.completedPlanChanges.push(completed);
}
