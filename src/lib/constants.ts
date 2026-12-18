import type { TransactionType } from "@/db/schema";

export const APP_NAME = "Ledgerly";
/** Keeps every category list (and its dropdowns) small enough to load at once. */
export const MAX_CATEGORIES = 100;
export const APP_DESCRIPTION =
  "Track income and expenses, stay on budget, and get ahead of overspending with forecasts and smart alerts.";

export const CATEGORY_ICONS = [
  "home",
  "shopping-cart",
  "utensils",
  "car",
  "zap",
  "clapperboard",
  "shopping-bag",
  "heart-pulse",
  "repeat",
  "plane",
  "graduation-cap",
  "circle-ellipsis",
  "briefcase",
  "laptop",
  "trending-up",
  "gift",
  "plus-circle",
  "piggy-bank",
  "baby",
  "paw-print",
  "dumbbell",
  "shirt",
  "smartphone",
  "wifi",
  "landmark",
  "coffee",
] as const;
export type CategoryIcon = (typeof CATEGORY_ICONS)[number];

/** Validated categorical palette (colorblind-safe in its listed order). */
export const CATEGORY_COLORS = [
  "#257de0",
  "#f47230",
  "#00b894",
  "#f2a600",
  "#ee7fac",
  "#008a17",
  "#6a4ce2",
  "#ec4647",
  "#9887ef",
  "#0f4a96",
  "#d28e05",
  "#8a8a8a",
] as const;

export type DefaultCategory = {
  name: string;
  type: TransactionType;
  color: string;
  icon: CategoryIcon;
};

export const DEFAULT_CATEGORIES: DefaultCategory[] = [
  { name: "Housing", type: "expense", color: "#257de0", icon: "home" },
  { name: "Groceries", type: "expense", color: "#00b894", icon: "shopping-cart" },
  { name: "Food & Dining", type: "expense", color: "#f47230", icon: "utensils" },
  { name: "Transportation", type: "expense", color: "#008a17", icon: "car" },
  { name: "Utilities", type: "expense", color: "#f2a600", icon: "zap" },
  { name: "Entertainment", type: "expense", color: "#6a4ce2", icon: "clapperboard" },
  { name: "Shopping", type: "expense", color: "#ee7fac", icon: "shopping-bag" },
  { name: "Health", type: "expense", color: "#ec4647", icon: "heart-pulse" },
  { name: "Subscriptions", type: "expense", color: "#9887ef", icon: "repeat" },
  { name: "Travel", type: "expense", color: "#0f4a96", icon: "plane" },
  { name: "Education", type: "expense", color: "#d28e05", icon: "graduation-cap" },
  { name: "Other", type: "expense", color: "#8a8a8a", icon: "circle-ellipsis" },
  { name: "Salary", type: "income", color: "#00b894", icon: "briefcase" },
  { name: "Freelance", type: "income", color: "#257de0", icon: "laptop" },
  { name: "Investments", type: "income", color: "#6a4ce2", icon: "trending-up" },
  { name: "Gifts", type: "income", color: "#ee7fac", icon: "gift" },
  { name: "Other Income", type: "income", color: "#8a8a8a", icon: "plus-circle" },
];

export const CURRENCIES = [
  { code: "USD", label: "US Dollar" },
  { code: "EUR", label: "Euro" },
  { code: "GBP", label: "British Pound" },
  { code: "JPY", label: "Japanese Yen" },
  { code: "CAD", label: "Canadian Dollar" },
  { code: "AUD", label: "Australian Dollar" },
  { code: "CHF", label: "Swiss Franc" },
  { code: "INR", label: "Indian Rupee" },
  { code: "BDT", label: "Bangladeshi Taka" },
  { code: "AED", label: "UAE Dirham" },
  { code: "SAR", label: "Saudi Riyal" },
  { code: "BHD", label: "Bahraini Dinar" },
  { code: "SGD", label: "Singapore Dollar" },
  { code: "BRL", label: "Brazilian Real" },
  { code: "MXN", label: "Mexican Peso" },
] as const;
export const CURRENCY_CODES = CURRENCIES.map((c) => c.code) as [string, ...string[]];
