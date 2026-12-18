"use client";

import { ArrowLeftRight, BarChart3, LayoutDashboard, Settings, Shapes, Target } from "lucide-react";
import { useTranslations } from "next-intl";

import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { Link, usePathname } from "@/i18n/navigation";

const groups = [
  {
    label: "overview",
    items: [
      { title: "dashboard", href: "/dashboard", icon: LayoutDashboard },
      { title: "transactions", href: "/transactions", icon: ArrowLeftRight },
      { title: "budgets", href: "/budgets", icon: Target },
      { title: "reports", href: "/reports", icon: BarChart3 },
    ],
  },
  {
    label: "manage",
    items: [
      { title: "categories", href: "/categories", icon: Shapes },
      { title: "settings", href: "/settings", icon: Settings },
    ],
  },
] as const;

export function NavMain() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();

  return (
    <>
      {groups.map((group) => (
        <SidebarGroup key={group.label}>
          <SidebarGroupLabel>{t(group.label)}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {group.items.map((item) => {
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton asChild isActive={active} tooltip={t(item.title)}>
                      <Link href={item.href} onClick={() => setOpenMobile(false)}>
                        <item.icon />
                        <span>{t(item.title)}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      ))}
    </>
  );
}
