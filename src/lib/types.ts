import type { TransactionType } from "@/db/schema";

export type CategoryOption = {
  id: string;
  name: string;
  nameAr?: string | null;
  type: TransactionType;
  color: string;
  icon: string;
};
