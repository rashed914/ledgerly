import { Pencil, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { CategoryIcon } from "@/components/category-icon";
import { CategoryDialog } from "@/components/features/categories/category-dialog";
import { DeleteCategoryButton } from "@/components/features/categories/delete-category-button";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getCategoriesWithUsage } from "@/server/queries";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Categories" };

export default function CategoriesPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-xl" />}>
      <Categories />
    </Suspense>
  );
}

async function Categories() {
  const user = await requireUser();
  const categories = await getCategoriesWithUsage(user.id);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Categories"
        description="Organize your money the way you think about it."
        actions={
          <CategoryDialog
            trigger={
              <Button>
                <Plus /> New category
              </Button>
            }
          />
        }
      />
      <div className="grid gap-4 lg:grid-cols-2">
        {(["expense", "income"] as const).map((type) => {
          const list = categories.filter((c) => c.type === type);
          return (
            <Card key={type}>
              <CardHeader>
                <CardTitle>
                  {type === "expense" ? "Expense categories" : "Income categories"}
                </CardTitle>
                <CardDescription>{list.length} categories</CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="divide-y">
                  {list.map((c) => (
                    <li key={c.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                      <CategoryIcon icon={c.icon} color={c.color} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{c.name}</p>
                        <Link
                          href={`/transactions?category=${c.id}&month=all`}
                          className="text-xs text-muted-foreground hover:underline"
                        >
                          {c.transactionCount} transaction{c.transactionCount === 1 ? "" : "s"}
                        </Link>
                      </div>
                      <CategoryDialog
                        category={{
                          id: c.id,
                          name: c.name,
                          type: c.type,
                          color: c.color,
                          icon: c.icon,
                        }}
                        trigger={
                          <Button variant="ghost" size="icon-sm" aria-label={`Edit ${c.name}`}>
                            <Pencil />
                          </Button>
                        }
                      />
                      <DeleteCategoryButton id={c.id} name={c.name} count={c.transactionCount} />
                    </li>
                  ))}
                </ul>
                <CategoryDialog
                  defaultType={type}
                  trigger={
                    <Button variant="ghost" size="sm" className="mt-3 w-full border border-dashed">
                      <Plus /> Add {type} category
                    </Button>
                  }
                />
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
