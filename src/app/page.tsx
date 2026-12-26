import Link from "next/link";
import { Assistant } from "@/components/assistant/assistant";
import { PricingTable } from "@/components/pricing-table";
import { listCustomers, listPlans } from "@/data/store";

export default function HomePage() {
  const [customer] = listCustomers();

  return (
    <>
      <section className="max-w-2xl py-6 sm:py-12">
        <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
          Know what you pay for, and why
        </h1>
        <p className="mt-5 text-lg text-muted">
          PlanPilot is the customer portal of Northwind Notes. See your plan, invoices and usage in
          one place, whether you subscribed on the web, on iOS or on Android.
        </p>
        <Link
          href="/account"
          className="mt-7 inline-block rounded-lg bg-accent px-5 py-3 font-medium text-white hover:bg-accent/90"
        >
          Open a demo account
        </Link>
      </section>
      <section id="plans" className="scroll-mt-6 py-8">
        <h2 className="mb-5 text-2xl font-semibold tracking-tight">Plans</h2>
        <PricingTable plans={listPlans()} />
      </section>
      <section id="assistant" className="scroll-mt-6 py-8">
        <h2 className="text-2xl font-semibold tracking-tight">Ask the assistant</h2>
        <p className="mt-2 mb-5 max-w-2xl text-muted">
          Your first questions are free, then it answers with your own AI account. It looks up the
          billing data of {customer.name}, a demo customer. To ask about someone else, pick them on
          the{" "}
          <Link href="/account" className="text-accent underline">
            account page
          </Link>
          .
        </p>
        <Assistant variant="inline" customerId={customer.id} customerName={customer.name} />
      </section>
    </>
  );
}
