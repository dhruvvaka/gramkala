import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { get, run } from "./db";
import { verifyPassword } from "./password";
import type { Role, Seller, SessionUser, VerificationStatus } from "./types";

const SESSION_COOKIE = "gk_session";
const SESSION_DAYS = 30;

interface UserRow {
  id: number;
  name: string;
  email: string;
  role: Role;
  created_at: string;
}

interface SellerRow {
  id: number;
  user_id: number;
  shop_name: string;
  slug: string;
  craft_type: string;
  village: string | null;
  district: string | null;
  state: string;
  story: string;
  photo_url: string | null;
  cover_url: string | null;
  verification_status: VerificationStatus;
  verified_at: string | null;
  created_at: string;
}

export function mapSellerRow(row: SellerRow): Seller {
  return {
    id: row.id,
    userId: row.user_id,
    shopName: row.shop_name,
    slug: row.slug,
    craftType: row.craft_type,
    village: row.village,
    district: row.district,
    state: row.state,
    story: row.story,
    photoUrl: row.photo_url,
    coverUrl: row.cover_url,
    verificationStatus: row.verification_status,
    verifiedAt: row.verified_at,
    createdAt: row.created_at,
  };
}

export function homeForRole(role: Role): string {
  if (role === "admin") return "/admin";
  if (role === "seller") return "/seller";
  return "/";
}

/** Read the signed-in user from the session cookie (safe in Server Components). */
export async function getCurrentUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const row = get<UserRow & { seller_id: number | null }>(
    `SELECT u.id, u.name, u.email, u.role, u.created_at, s.user_id AS seller_id
       FROM sessions s
       JOIN users u ON u.id = s.user_id
      WHERE s.token = ? AND s.expires_at > ?`,
    token,
    new Date().toISOString(),
  );
  if (!row) return null;

  let seller: Seller | null = null;
  if (row.role === "seller") {
    const sellerRow = get<SellerRow>("SELECT * FROM sellers WHERE user_id = ?", row.id);
    seller = sellerRow ? mapSellerRow(sellerRow) : null;
  }

  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    createdAt: row.created_at,
    seller,
  };
}

export function sellerIsApproved(user: SessionUser | null): boolean {
  return Boolean(user?.seller && user.seller.verificationStatus === "approved");
}

/** Create a DB-backed session and set the HTTP-only cookie. Call only from actions. */
export async function createSession(userId: number): Promise<void> {
  const token = randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  run(
    "INSERT INTO sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)",
    token,
    userId,
    expires.toISOString(),
    new Date().toISOString(),
  );
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  });
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    run("DELETE FROM sessions WHERE token = ?", token);
  }
  cookieStore.delete(SESSION_COOKIE);
}

/** Verify credentials and open a session. Returns the user's role or null. */
export async function loginWithCredentials(
  email: string,
  password: string,
): Promise<{ ok: true; role: Role } | { ok: false; error: string }> {
  const row = get<UserRow & { password_hash: string }>(
    "SELECT * FROM users WHERE email = ?",
    email.trim().toLowerCase(),
  );
  if (!row || !verifyPassword(password, row.password_hash)) {
    return { ok: false, error: "That email and password combination doesn't match our records." };
  }
  await createSession(row.id);
  return { ok: true, role: row.role };
}

export async function requireUser(nextPath?: string): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    const target = nextPath ? `?next=${encodeURIComponent(nextPath)}` : "";
    redirect(`/login${target}`);
  }
  return user;
}

export async function requireBuyer(nextPath?: string): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    const target = nextPath ? `?next=${encodeURIComponent(nextPath)}` : "";
    redirect(`/login${target}`);
  }
  if (user.role !== "buyer") {
    redirect(homeForRole(user.role));
  }
  return user;
}

export async function requireSeller(): Promise<SessionUser & { seller: Seller }> {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/seller");
  if (user.role !== "seller" || !user.seller) {
    redirect(user.role === "admin" ? "/admin" : "/");
  }
  return user as SessionUser & { seller: Seller };
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/admin");
  if (user.role !== "admin") redirect(homeForRole(user.role));
  return user;
}
