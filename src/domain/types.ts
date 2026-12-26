/** Money is always an integer number of euro cents, so sums and prorations never drift. */
export type Cents = number;

/** Calendar day in UTC, formatted as YYYY-MM-DD. */
export type IsoDate = string;

export type PlanId = "free" | "pro" | "team";
export type BillingInterval = "month" | "year";
export type Platform = "web" | "ios" | "android";
export type SubscriptionStatus = "active" | "past_due" | "canceled" | "trialing";
export type InvoiceStatus = "paid" | "failed" | "refunded";

export interface PlanLimits {
  /** `null` means unlimited. */
  notes: number | null;
  storageGb: number;
  members: number;
}

export interface Plan {
  id: PlanId;
  name: string;
  monthlyPrice: Cents;
  yearlyPrice: Cents;
  limits: PlanLimits;
  features: string[];
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  platform: Platform;
}

export type PlanSelection = Pick<Subscription, "planId" | "interval">;

export interface Subscription {
  customerId: string;
  planId: PlanId;
  interval: BillingInterval;
  status: SubscriptionStatus;
  currentPeriodStart: IsoDate;
  /** Renewal day. The current period covers every day before it. */
  currentPeriodEnd: IsoDate;
  cancelAtPeriodEnd: boolean;
  /** A downgrade or shorter interval that takes over on `currentPeriodEnd`. */
  scheduledChange: PlanSelection | null;
}

export interface InvoiceLineItem {
  description: string;
  amount: Cents;
}

export interface Invoice {
  id: string;
  customerId: string;
  date: IsoDate;
  amount: Cents;
  currency: "EUR";
  status: InvoiceStatus;
  lineItems: InvoiceLineItem[];
}

export interface Usage {
  customerId: string;
  notesCount: number;
  storageUsedGb: number;
  members: number;
}

export interface AuditLogEntry {
  id: string;
  /** ISO 8601 timestamp in UTC. */
  at: string;
  customerId: string;
  action: "change_plan";
  before: PlanSelection;
  after: PlanSelection;
  /** The day `after` takes over: the day of the change, or the renewal day. */
  effectiveDate: IsoDate;
  idempotencyKey: string;
}
