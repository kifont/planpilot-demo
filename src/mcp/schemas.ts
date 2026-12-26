import { z } from "zod";

/** Schemas shared by several tools. Descriptions are written for the model, which sees only them. */

export const customerIdSchema = z
  .string()
  .min(1)
  .max(40)
  .describe("Id of the customer the conversation is about, such as cus_emma");

export const planIdSchema = z.enum(["free", "pro", "team"]);

export const intervalSchema = z.enum(["month", "year"]);

export const moneySchema = z.string().describe("Amount in euros, ready to quote, such as €9.99");

export const dateSchema = z.iso.date();

export const planSelectionSchema = z.object({ planId: planIdSchema, interval: intervalSchema });

/** Input shared by the preview and the change, so both take exactly the same request. */
export const planChangeInput = {
  customerId: customerIdSchema,
  targetPlanId: planIdSchema.describe(
    "Plan to move to. Use the current plan to change only the billing interval",
  ),
  interval: intervalSchema.describe(
    "Billing interval after the change: month or year. Use the current interval from " +
      "get_subscription unless the customer asks for another",
  ),
};

export const rejectionSchema = z
  .object({
    reason: z.enum([
      "managed_in_store",
      "payment_past_due",
      "subscription_ending",
      "no_change",
      "usage_exceeds_limits",
    ]),
    message: z.string(),
  })
  .nullable()
  .describe("Why the change is not possible, null when it is allowed");

export const quoteSchema = z
  .object({
    effective: z.enum(["today", "at_renewal"]),
    effectiveDate: dateSchema,
    charge: moneySchema,
    credit: moneySchema,
    amountDueToday: moneySchema,
    renewalDate: dateSchema,
    renewalPrice: moneySchema,
  })
  .nullable()
  .describe("What the change costs, null when it is not allowed");

export const planChangePreviewOutput = {
  allowed: z.boolean(),
  rejection: rejectionSchema,
  quote: quoteSchema,
};
