import { eq } from "drizzle-orm";

import type { Database } from "@/db";
import { budget, category, transaction, type NewTransaction } from "@/db/schema";
import { addMonths, daysInMonth, monthOf } from "@/lib/dates";
import { toMinorUnits } from "@/lib/money";

/** Small deterministic PRNG so sample data is reproducible. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Plan = {
  category: string;
  type: "income" | "expense";
  description: string | string[];
  /** Amount range in dollars. */
  amount: [number, number];
  /** Fixed day of month, or number of random occurrences per month. */
  day?: number;
  perMonth?: [number, number];
  /** Only in months where `when(offset)` returns true (0 = current month). */
  when?: (offset: number) => boolean;
  /** Multiplier for the current month, to showcase anomaly alerts. */
  currentMonthFactor?: number;
};

const PLANS: Plan[] = [
  {
    category: "Salary",
    type: "income",
    description: "Monthly salary — Northwind Labs",
    amount: [5200, 5200],
    day: 1,
  },
  {
    category: "Freelance",
    type: "income",
    description: ["Website project", "Logo design", "Consulting session"],
    amount: [250, 900],
    perMonth: [0, 2],
  },
  {
    category: "Investments",
    type: "income",
    description: "Quarterly dividends",
    amount: [110, 160],
    day: 20,
    when: (o) => o % 3 === 1,
  },
  {
    category: "Housing",
    type: "expense",
    description: "Rent — Maple Court Apartments",
    amount: [1650, 1650],
    day: 1,
  },
  {
    category: "Utilities",
    type: "expense",
    description: "Electricity bill",
    amount: [85, 140],
    day: 8,
  },
  {
    category: "Utilities",
    type: "expense",
    description: "Home internet",
    amount: [65, 65],
    day: 12,
  },
  { category: "Utilities", type: "expense", description: "Mobile plan", amount: [45, 45], day: 20 },
  {
    category: "Subscriptions",
    type: "expense",
    description: "StreamFlix",
    amount: [15.49, 15.49],
    day: 5,
  },
  {
    category: "Subscriptions",
    type: "expense",
    description: "Tunewave Music",
    amount: [11.99, 11.99],
    day: 9,
  },
  {
    category: "Subscriptions",
    type: "expense",
    description: "CloudBox storage",
    amount: [2.99, 2.99],
    day: 18,
  },
  {
    category: "Health",
    type: "expense",
    description: "PulseFit gym membership",
    amount: [39.99, 39.99],
    day: 3,
  },
  {
    category: "Health",
    type: "expense",
    description: ["Pharmacy", "Dental copay", "Vitamins"],
    amount: [12, 60],
    perMonth: [0, 2],
  },
  {
    category: "Groceries",
    type: "expense",
    description: ["Green Basket Market", "FreshCo Grocers", "Harvest Foods", "Corner Mart"],
    amount: [38, 135],
    perMonth: [5, 7],
  },
  {
    category: "Food & Dining",
    type: "expense",
    description: [
      "Corner Bistro",
      "Sakura Sushi Bar",
      "Bean & Brew Café",
      "Pizza Fiamma",
      "Taqueria Sol",
      "Lunch with team",
      "Food delivery",
    ],
    amount: [12, 62],
    perMonth: [7, 9],
    currentMonthFactor: 1.55,
  },
  {
    category: "Transportation",
    type: "expense",
    description: ["Fuel — Metro Gas", "Fuel — QuickStop"],
    amount: [42, 61],
    perMonth: [2, 3],
  },
  {
    category: "Transportation",
    type: "expense",
    description: ["CityLink transit pass top-up", "Rideshare", "Parking"],
    amount: [8, 28],
    perMonth: [2, 4],
  },
  {
    category: "Entertainment",
    type: "expense",
    description: [
      "Cinema tickets",
      "Concert tickets",
      "Bowling night",
      "Video game",
      "Museum entry",
    ],
    amount: [14, 85],
    perMonth: [2, 3],
  },
  {
    category: "Shopping",
    type: "expense",
    description: [
      "Clothing — Urban Thread",
      "Home goods",
      "Electronics accessories",
      "Books",
      "Gift for a friend",
    ],
    amount: [18, 150],
    perMonth: [2, 4],
  },
  {
    category: "Shopping",
    type: "expense",
    description: "Winter coat",
    amount: [240, 240],
    day: 22,
    when: (o) => o === 1,
  },
  {
    category: "Travel",
    type: "expense",
    description: "Flights — weekend trip",
    amount: [480, 480],
    day: 6,
    when: (o) => o === 3,
  },
  {
    category: "Travel",
    type: "expense",
    description: "Hotel — weekend trip",
    amount: [620, 620],
    day: 14,
    when: (o) => o === 3,
  },
  {
    category: "Education",
    type: "expense",
    description: "Online data analysis course",
    amount: [89, 89],
    day: 11,
    when: (o) => o === 4,
  },
];

const SAMPLE_BUDGETS: Record<string, number> = {
  Groceries: 600,
  "Food & Dining": 350,
  Shopping: 300,
  Entertainment: 150,
  Transportation: 250,
  Subscriptions: 50,
  Utilities: 260,
};

const MONTHS_OF_HISTORY = 6;

/**
 * Generates ~6 months of realistic personal-finance activity ending today,
 * with dining spend running ~55% hotter this month so the anomaly alerts and
 * forecasts have something to show.
 */
export async function generateSampleData(
  userId: string,
  today: string,
  database?: Database,
): Promise<number> {
  const db = database ?? (await import("@/db")).db;
  const categories = await db
    .select({ id: category.id, name: category.name, type: category.type })
    .from(category)
    .where(eq(category.userId, userId));
  const idFor = new Map(categories.map((c) => [`${c.type}:${c.name}`, c.id]));

  const random = mulberry32(42);
  const between = (min: number, max: number) => min + random() * (max - min);
  const int = (min: number, max: number) => Math.floor(between(min, max + 1));
  const pick = <T>(items: T[]) => items[Math.floor(random() * items.length)]!;

  const currentMonth = monthOf(today);
  const rows: NewTransaction[] = [];

  for (let offset = MONTHS_OF_HISTORY; offset >= 0; offset--) {
    const month = addMonths(currentMonth, -offset);
    const days = daysInMonth(month);

    for (const plan of PLANS) {
      if (plan.when && !plan.when(offset)) continue;
      const categoryId = idFor.get(`${plan.type}:${plan.category}`);
      if (!categoryId) continue;

      const factor = offset === 0 ? (plan.currentMonthFactor ?? 1) : 1;
      const occurrences = plan.day
        ? [plan.day]
        : Array.from({ length: int(...plan.perMonth!) }, () => int(1, days));

      for (const day of occurrences) {
        const date = `${month}-${String(Math.min(day, days)).padStart(2, "0")}`;
        if (date > today) continue;
        const dollars = between(...plan.amount) * factor;
        rows.push({
          userId,
          categoryId,
          type: plan.type,
          // Whole cents keep the sample amounts realistic for most currencies.
          amount: toMinorUnits(dollars.toFixed(2)),
          date,
          description: Array.isArray(plan.description) ? pick(plan.description) : plan.description,
        });
      }
    }
  }

  for (let i = 0; i < rows.length; i += 100) {
    await db.insert(transaction).values(rows.slice(i, i + 100));
  }

  const budgetRows = Object.entries(SAMPLE_BUDGETS)
    .map(([name, dollars]) => ({ categoryId: idFor.get(`expense:${name}`), dollars }))
    .filter((b): b is { categoryId: string; dollars: number } => Boolean(b.categoryId))
    .map((b) => ({ userId, categoryId: b.categoryId, amount: toMinorUnits(b.dollars) }));
  if (budgetRows.length > 0) {
    await db.insert(budget).values(budgetRows).onConflictDoNothing();
  }

  return rows.length;
}
