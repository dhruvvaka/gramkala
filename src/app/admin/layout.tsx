import type { ReactNode } from "react";
import { WorkspaceNav } from "@/components/workspace-nav";
import { WorkspaceTopbar } from "@/components/workspace-topbar";
import { getAdminStats } from "@/lib/admin";
import { requireAdmin } from "@/lib/auth";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await requireAdmin();
  const stats = getAdminStats();

  const navItems = [
    { href: "/admin", label: "Overview", exact: true },
    { href: "/admin/sellers", label: "Artisans", badge: stats.pendingSellerCount || undefined },
    { href: "/admin/products", label: "Products", badge: stats.pendingProductCount || undefined },
    { href: "/admin/orders", label: "Orders" },
    { href: "/admin/categories", label: "Categories" },
  ];

  return (
    <div className="flex min-h-dvh flex-col bg-[#f8f3ea]">
      <WorkspaceTopbar
        brandHref="/admin"
        badgeLabel="Admin Console"
        badgeTone="ink"
        userName={user.name}
        nav={<WorkspaceNav items={navItems} />}
      />
      <main id="main" tabIndex={-1} className="flex-1">
        {children}
      </main>
    </div>
  );
}
