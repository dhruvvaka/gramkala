import type { ReactNode } from "react";
import { WorkspaceNav } from "@/components/workspace-nav";
import { WorkspaceTopbar } from "@/components/workspace-topbar";
import { requireSeller } from "@/lib/auth";
import { getSellerStats } from "@/lib/seller";

export default async function SellerLayout({ children }: { children: ReactNode }) {
  const user = await requireSeller();
  const stats = getSellerStats(user.seller.id);

  const navItems = [
    { href: "/seller", label: "Dashboard", exact: true },
    { href: "/seller/products", label: "Products" },
    { href: "/seller/orders", label: "Orders", badge: stats.pendingCount || undefined },
    { href: "/seller/shop", label: "Shop Profile" },
  ];

  return (
    <div className="flex min-h-dvh flex-col bg-[#f8f3ea]">
      <WorkspaceTopbar
        brandHref="/seller"
        badgeLabel="Artisan Studio"
        badgeTone="terracotta"
        userName={user.name}
        nav={<WorkspaceNav items={navItems} />}
      />
      <main id="main" tabIndex={-1} className="flex-1">
        {children}
      </main>
    </div>
  );
}
