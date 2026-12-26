import type {
  AuditLogEntry,
  Customer,
  Invoice,
  Plan,
  PlanId,
  Subscription,
  Usage,
} from "@/domain/types";
import { auditLog } from "./audit-log";
import { customers, subscriptions, usage } from "./customers";
import { invoices } from "./invoices";
import { plans } from "./plans";

/** The only way the app reads data, so a real database could replace the seed arrays. */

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
    subscriptions.find((subscription) => subscription.customerId === customerId),
    `Subscription for ${customerId}`,
  );
}

export function getUsage(customerId: string): Usage {
  return required(usage.find((entry) => entry.customerId === customerId), `Usage for ${customerId}`);
}

/** Newest first. */
export function listInvoices(customerId: string): Invoice[] {
  return invoices
    .filter((invoice) => invoice.customerId === customerId)
    .sort((a, b) => b.date.localeCompare(a.date));
}

/** Newest first. */
export function listAuditLog(customerId: string): AuditLogEntry[] {
  return auditLog
    .filter((entry) => entry.customerId === customerId)
    .sort((a, b) => b.at.localeCompare(a.at));
}
