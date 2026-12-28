import { getCurrentUser } from "@/lib/auth";
import { getCartCount } from "@/lib/cart";
import { SiteHeaderClient } from "./site-header-client";

/** Server wrapper: reads the session and cart count, then renders the client header. */
export async function SiteHeader() {
  const user = await getCurrentUser();
  const cartCount = user && user.role === "buyer" ? getCartCount(user.id) : 0;
  return (
    <SiteHeaderClient
      name={user?.name ?? null}
      role={user?.role ?? null}
      cartCount={cartCount}
    />
  );
}
