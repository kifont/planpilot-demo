"use client";

import { useEffect, useState } from "react";
import { z } from "zod";
import { formatDate } from "@/domain/dates";
import { planChangeInput, planChangePreviewOutput } from "@/mcp/schemas";
import { tools } from "./tools";

const inputSchema = z.object(planChangeInput);
const previewSchema = z.object(planChangePreviewOutput);

type Preview = z.infer<typeof previewSchema>;

const PLAN_NAMES = { free: "Free", pro: "Pro", team: "Team" };

async function loadPreview(input: z.infer<typeof inputSchema>): Promise<Preview> {
  const result = await tools.callTool("preview_plan_change", input);
  return previewSchema.parse(JSON.parse(String(result)));
}

/**
 * What the visitor approves. The amounts come from our server, not from the model, so the card is
 * right even when the model misquotes them.
 */
export function PlanChangeSummary({ args }: { args: Record<string, unknown> }) {
  const [preview, setPreview] = useState<Preview | "failed" | null>(null);
  const { data: input } = inputSchema.safeParse(args);
  const request = JSON.stringify(input);

  useEffect(() => {
    if (!request) return;
    let isCurrent = true;
    loadPreview(JSON.parse(request)).then(
      (loaded) => isCurrent && setPreview(loaded),
      () => isCurrent && setPreview("failed"),
    );
    return () => {
      isCurrent = false;
    };
  }, [request]);

  if (!input) return <p>This request is not valid and will be refused.</p>;

  const billing = input.interval === "year" ? "yearly" : "monthly";
  const target =
    input.targetPlanId === "free" ? "Free" : `${PLAN_NAMES[input.targetPlanId]}, billed ${billing}`;

  return (
    <div className="my-3 text-sm">
      <p className="font-semibold">{target}</p>
      <PreviewDetails preview={preview} />
    </div>
  );
}

function PreviewDetails({ preview }: { preview: Preview | "failed" | null }) {
  if (preview === null) return <p className="mt-2 text-muted">Calculating the price…</p>;
  if (preview === "failed") {
    return <p className="mt-2">We could not calculate the price. Decline and try again.</p>;
  }
  if (!preview.quote) return <p className="mt-2">{preview.rejection?.message}</p>;

  const { amountDueToday, effectiveDate, renewalDate, renewalPrice } = preview.quote;
  return (
    <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1">
      <dt className="text-muted">Due today</dt>
      <dd className="font-semibold tabular-nums">{amountDueToday}</dd>
      <dt className="text-muted">Starts</dt>
      <dd>{formatDate(effectiveDate)}</dd>
      <dt className="text-muted">Renews</dt>
      <dd>
        {formatDate(renewalDate)} for {renewalPrice}
      </dd>
    </dl>
  );
}
