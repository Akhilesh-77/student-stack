import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getSessionUserId } from "@/lib/session";
import { getAuthContextByUserId } from "@/lib/data-store";
import type { AppRole, Profile } from "@/types/database";

export interface AuthenticatedContext {
  userId: string;
  email: string;
  profile: Profile;
  roles: AppRole[];
  isAdmin: boolean;
}

export const getCurrentAuthContext = cache(
  async (): Promise<AuthenticatedContext | null> => {
    await connection();
    const userId = await getSessionUserId();
    if (!userId) return null;
    const ctx = await getAuthContextByUserId(userId);
    if (!ctx || ctx.profile.is_suspended) return null;
    return ctx;
  }
);

export async function requireCampusUser(nextPath?: string): Promise<AuthenticatedContext> {
  const ctx = await getCurrentAuthContext();
  if (!ctx) {
    const target = nextPath
      ? `/login?next=${encodeURIComponent(nextPath)}`
      : "/login";
    redirect(target);
  }
  return ctx;
}

export async function requireOnboardedUser(nextPath?: string): Promise<AuthenticatedContext> {
  return requireCampusUser(nextPath);
}

export async function requireAdminUser(): Promise<AuthenticatedContext> {
  const ctx = await requireCampusUser("/admin");
  if (!ctx.isAdmin) {
    redirect("/dashboard?error=admin_only");
  }
  return ctx;
}
