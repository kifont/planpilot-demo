import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AuditLogCard } from "@/components/account/audit-log-card";
import { CustomerSwitcher } from "@/components/account/customer-switcher";
import { InvoicesCard } from "@/components/account/invoices-card";
import { SubscriptionCard } from "@/components/account/subscription-card";
import { UsageCard } from "@/components/account/usage-card";
import { Assistant } from "@/components/assistant/assistant";
import { DEMO_TODAY } from "@/data/demo-date";
import {
  findCustomer,
  getPlan,
  getSubscription,
  getUsage,
  listAuditLog,
  listCustomers,
  listInvoices,
} from "@/data/store";
import { formatDate } from "@/domain/dates";
import { checkUsage } from "@/domain/limits";
import { resetDemo } from "./actions";

export const metadata: Metadata = { title: "Account" };

export default async function AccountPage({ searchParams }: PageProps<"/account">) {
  const customers = listCustomers();
  const { customer: requestedId = customers[0].id } = await searchParams;
  const customer = typeof requestedId === "string" ? findCustomer(requestedId) : undefined;
  if (!customer) notFound();

  const subscription = getSubscription(customer.id);
  const plan = getPlan(subscription.planId);
  const { scheduledChange } = subscription;

  return (
    <>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">{customer.name}</h1>
          <p className="mt-1 text-muted">{customer.email}</p>
        </div>
        <div className="space-y-2">
          <CustomerSwitcher
            customers={customers.map(({ id, name }) => ({ id, name }))}
            selectedId={customer.id}
          />
          <form action={resetDemo} className="text-sm text-muted">
            Demo date: {formatDate(DEMO_TODAY)}.{" "}
            <button type="submit" className="underline hover:text-accent">
              Reset demo data
            </button>
          </form>
        </div>
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        <SubscriptionCard
          subscription={subscription}
          plan={plan}
          scheduledPlan={scheduledChange && getPlan(scheduledChange.planId)}
          platform={customer.platform}
        />
        <UsageCard checks={checkUsage(getUsage(customer.id), plan.limits)} />
        <div className="grid gap-5 md:col-span-2">
          <InvoicesCard invoices={listInvoices(customer.id)} />
          <AuditLogCard entries={listAuditLog(customer.id)} />
        </div>
      </div>
      <Assistant variant="popup" customerId={customer.id} customerName={customer.name} />
    </>
  );
}
