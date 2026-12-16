import { z } from "zod";

import { TRANSACTION_TYPES } from "@/db/schema";
import { CATEGORY_ICONS, CURRENCY_CODES } from "@/lib/constants";
import { isDateKey } from "@/lib/dates";

const amount = z.coerce
  .number({ error: "Enter an amount" })
  .positive("Amount must be greater than zero")
  .max(1_000_000_000, "Amount is too large");

export const transactionSchema = z.object({
  type: z.enum(TRANSACTION_TYPES),
  amount,
  date: z.string().refine(isDateKey, "Enter a valid date"),
  categoryId: z.string().min(1, "Choose a category"),
  description: z
    .string()
    .trim()
    .min(1, "Add a short description")
    .max(120, "Keep it under 120 characters"),
  notes: z.string().trim().max(500, "Keep notes under 500 characters").optional(),
});
export type TransactionInput = z.input<typeof transactionSchema>;
export type TransactionValues = z.output<typeof transactionSchema>;

export const categorySchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(40, "Keep it under 40 characters"),
  type: z.enum(TRANSACTION_TYPES),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Pick a color"),
  icon: z.enum(CATEGORY_ICONS),
});
export type CategoryValues = z.output<typeof categorySchema>;

export const budgetSchema = z.object({
  categoryId: z.string().min(1, "Choose a category"),
  amount,
});
export type BudgetInput = z.input<typeof budgetSchema>;
export type BudgetValues = z.output<typeof budgetSchema>;

export const profileSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(60),
  currency: z.enum(CURRENCY_CODES),
});
export type ProfileValues = z.output<typeof profileSchema>;

export const signInSchema = z.object({
  email: z.email("Enter a valid email"),
  password: z.string().min(1, "Enter your password"),
});

export const signUpSchema = z.object({
  name: z.string().trim().min(1, "Enter your name").max(60),
  email: z.email("Enter a valid email"),
  password: z.string().min(8, "Use at least 8 characters").max(128, "Use at most 128 characters"),
});
