import { Pencil, Plus } from "lucide-react";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { CategoryIcon } from "@/components/category-icon";
import { CategoryDialog } from "@/components/features/categories/category-dialog";
import { DeleteCategoryButton } from "@/components/features/categories/delete-category-button";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { localizeCategoryName } from "@/i18n/category-names";
import { Link } from "@/i18n/navigation";
import { getCategoriesWithUsage } from "@/server/queries";
import { requireUser } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("categories");
  return { title: t("title") };
}

export default function CategoriesPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-xl" />}>
      <Categories />
    </Suspense>
  );
}

async function Categories() {
  const user = await requireUser();
  const t = await getTranslations("categories");
  const locale = await getLocale();
  const categories = await getCategoriesWithUsage(user.id);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={
          <CategoryDialog
            trigger={
              <Button>
                <Plus /> {t("new")}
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
                  {type === "expense" ? t("expenseCategories") : t("incomeCategories")}
                </CardTitle>
                <CardDescription>{t("count", { count: list.length })}</CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="divide-y">
                  {list.map((c) => {
                    const name = localizeCategoryName(c.name, locale, c.nameAr);
                    return (
                      <li
                        key={c.id}
                        className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0"
                      >
                        <CategoryIcon icon={c.icon} color={c.color} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{name}</p>
                          <Link
                            href={`/transactions?category=${c.id}&month=all`}
                            className="text-xs text-muted-foreground hover:underline"
                          >
                            {t("transactions", { count: c.transactionCount })}
                          </Link>
                        </div>
                        <CategoryDialog
                          category={{
                            id: c.id,
                            name: c.name,
                            nameAr: c.nameAr,
                            type: c.type,
                            color: c.color,
                            icon: c.icon,
                          }}
                          trigger={
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label={t("editAria", { name })}
                            >
                              <Pencil />
                            </Button>
                          }
                        />
                        <DeleteCategoryButton id={c.id} name={name} count={c.transactionCount} />
                      </li>
                    );
                  })}
                </ul>
                <CategoryDialog
                  defaultType={type}
                  trigger={
                    <Button variant="ghost" size="sm" className="mt-3 w-full border border-dashed">
                      <Plus /> {type === "expense" ? t("addExpense") : t("addIncome")}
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
