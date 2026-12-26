import { Badge, type BadgeTone } from "@/components/badge";
import { Card } from "@/components/card";
import { formatDate } from "@/domain/dates";
import { formatMoney } from "@/domain/money";
import { describeSelection } from "@/domain/apply-plan-change";
import { planPrice, STORE_NAMES } from "@/domain/plan-change";
import type { Plan, Platform, Subscription, SubscriptionStatus } from "@/domain/types";

const statusBadges: Record<SubscriptionStatus, { label: string; tone: BadgeTone }> = {
  active: { label: "Active", tone: "good" },
  trialing: { label: "Trial", tone: "neutral" },
  past_due: { label: "Payment failed", tone: "bad" },
  canceled: { label: "Canceled", tone: "neutral" },
};

const billedThrough: Record<Platform, string> = {
  web: "Northwind Notes website",
  ios: "App Store",
  android: "Google Play",
};

function getNotice(platform: Platform, status: SubscriptionStatus): string | null {
  if (status === "past_due") {
    return "We could not collect the last payment. Settle the open invoice to keep this plan.";
  }
  if (platform !== "web") {
    return `Billing is handled by ${STORE_NAMES[platform]}, so plan changes are made there.`;
  }
  return null;
}

interface SubscriptionCardProps {
  subscription: Subscription;
  plan: Plan;
  /** The plan of `subscription.scheduledChange`, when there is one. */
  scheduledPlan: Plan | null;
  platform: Platform;
}

export function SubscriptionCard({
  subscription,
  plan,
  scheduledPlan,
  platform,
}: SubscriptionCardProps) {
  const { status, interval, currentPeriodEnd, cancelAtPeriodEnd, scheduledChange } = subscription;
  const badge = statusBadges[status];
  const notice = getNotice(platform, status);
  const isEnding = cancelAtPeriodEnd || status === "canceled";

  return (
    <Card title="Subscription" aside={<Badge tone={badge.tone}>{badge.label}</Badge>}>
      <p className="text-2xl font-semibold">{plan.name}</p>
      <p className="mt-1 text-muted">
        {formatMoney(planPrice(plan, interval))} / {interval}
      </p>
      <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
        <dt className="text-muted">{isEnding ? "Ends on" : "Renews on"}</dt>
        <dd>{formatDate(currentPeriodEnd)}</dd>
        {scheduledChange && scheduledPlan && (
          <>
            <dt className="text-muted">Changes then to</dt>
            <dd>{describeSelection(scheduledPlan, scheduledChange)}</dd>
          </>
        )}
        <dt className="text-muted">Billed through</dt>
        <dd>{billedThrough[platform]}</dd>
      </dl>
      {notice && <p className="mt-5 rounded-lg bg-paper p-3 text-sm">{notice}</p>}
    </Card>
  );
}
