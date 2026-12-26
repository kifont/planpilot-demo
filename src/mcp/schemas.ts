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
