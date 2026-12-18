import { getLocale } from "next-intl/server";
import { Suspense } from "react";

import { Logo } from "@/components/logo";
import { NavMain } from "@/components/shell/nav-main";
import { UserMenu } from "@/components/shell/user-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenuSkeleton,
  SidebarRail,
} from "@/components/ui/sidebar";
import { Link } from "@/i18n/navigation";
import { isRtl } from "@/i18n/routing";
import { requireUser } from "@/server/session";

async function SidebarUser() {
  const user = await requireUser();
  return <UserMenu name={user.displayName} email={user.email} />;
}

export async function AppSidebar() {
  // The sidebar sits on the reading-start side: left in English, right in Arabic.
  const side = isRtl(await getLocale()) ? "right" : "left";
  return (
    <Sidebar collapsible="icon" variant="inset" side={side}>
      <SidebarHeader>
        <Link
          href="/dashboard"
          className="flex h-10 items-center px-1.5 group-data-[collapsible=icon]:px-0"
        >
          <Logo className="[&>span:last-child]:group-data-[collapsible=icon]:hidden" />
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <NavMain />
      </SidebarContent>
      <SidebarFooter>
        <Suspense fallback={<SidebarMenuSkeleton showIcon />}>
          <SidebarUser />
        </Suspense>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
