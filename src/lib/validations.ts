import { z } from "zod";

import { TRANSACTION_TYPES } from "@/db/schema";
import { CATEGORY_ICONS, CURRENCY_CODES } from "@/lib/constants";
import { isDateKey } from "@/lib/dates";

// Error messages are keys into the "validation" messages, so forms can show
// them in the reader's language (see i18n/use-field-error).

const amount = z.coerce
  .number({ error: "enterAmount" })
  .positive("amountPositive")
  .max(1_000_000_000, "amountTooLarge");

export const transactionSchema = z.object({
  type: z.enum(TRANSACTION_TYPES),
  amount,
  date: z.string().refine(isDateKey, "enterValidDate"),
  categoryId: z.string().min(1, "chooseCategory"),
  description: z.string().trim().min(1, "addDescription").max(120, "descriptionTooLong"),
  notes: z.string().trim().max(500, "notesTooLong").optional(),
});
export type TransactionInput = z.input<typeof transactionSchema>;
export type TransactionValues = z.output<typeof transactionSchema>;

export const categorySchema = z.object({
  name: z.string().trim().min(1, "nameRequired").max(40, "categoryNameTooLong"),
  nameAr: z.string().trim().max(40, "categoryNameTooLong"),
  type: z.enum(TRANSACTION_TYPES),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "pickColor"),
  icon: z.enum(CATEGORY_ICONS),
});
export type CategoryValues = z.output<typeof categorySchema>;

export const budgetSchema = z.object({
  categoryId: z.string().min(1, "chooseCategory"),
  amount,
});
export type BudgetInput = z.input<typeof budgetSchema>;
export type BudgetValues = z.output<typeof budgetSchema>;

export const profileSchema = z.object({
  name: z.string().trim().min(1, "nameRequired").max(60, "nameTooLong"),
  nameAr: z.string().trim().max(60, "nameTooLong"),
  currency: z.enum(CURRENCY_CODES),
});
export type ProfileValues = z.output<typeof profileSchema>;

export const signInSchema = z.object({
  email: z.email("enterValidEmail"),
  password: z.string().min(1, "enterPassword"),
});

export const signUpSchema = z.object({
  name: z.string().trim().min(1, "enterName").max(60, "nameTooLong"),
  email: z.email("enterValidEmail"),
  password: z.string().min(8, "passwordTooShort").max(128, "passwordTooLong"),
});

export const importRowSchema = z.object({
  date: z.string().refine(isDateKey),
  type: z.enum(TRANSACTION_TYPES),
  amount: z.number().positive().max(1_000_000_000),
  description: z.string().trim().min(1).max(120),
  category: z.string().trim().max(40).optional(),
  notes: z.string().trim().max(500).optional(),
});
export const importSchema = z.object({
  rows: z.array(importRowSchema).min(1).max(2000),
  skipDuplicates: z.boolean(),
});
export type ImportInput = z.input<typeof importSchema>;
