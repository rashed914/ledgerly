import type { TransactionType } from "@/db/schema";

export type CategoryOption = {
  id: string;
  name: string;
  type: TransactionType;
  color: string;
  icon: string;
};
