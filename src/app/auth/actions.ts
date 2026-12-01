"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  clearSessionCookie,
  setSessionCookie,
} from "@/lib/session";
import {
  getAuthContextByUserId,
  updateDemoPassword,
  verifyDemoCredentials,
} from "@/lib/data-store";
import { requireCampusUser } from "@/lib/auth";

export interface AuthActionResult {
  error?: string;
  success?: string;
}

async function getClientIpKey(): Promise<string> {
  const hdrs = await headers();
  return (
    hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    hdrs.get("x-real-ip") ||
    "local"
  );
}

export async function loginDemoAction(
  formData: FormData
): Promise<AuthActionResult> {
  const ip = await getClientIpKey();
  const rate = checkRateLimit(`demo:login:${ip}`, 25, 60_000);
  if (!rate.allowed) {
    return {
      error: `Too many login attempts. Try again in ${rate.retryAfterSeconds}s.`,
    };
  }

  const identifier = String(formData.get("identifier") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const nextPath = String(formData.get("next") ?? "").trim();

  if (!identifier || !password) {
    return { error: "Enter both your college email/username and password." };
  }

  const result = await verifyDemoCredentials(identifier, password);
  if (result.error || !result.userId) {
    return { error: result.error ?? "Authentication failed." };
  }

  await setSessionCookie(result.userId);
  const ctx = await getAuthContextByUserId(result.userId);

  revalidatePath("/", "layout");

  const safeNext =
    nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : null;

  if (safeNext && (safeNext !== "/admin" || ctx?.isAdmin)) {
    redirect(safeNext);
  }

  redirect(ctx?.isAdmin ? "/admin" : "/dashboard");
}

export async function updatePasswordAction(
  formData: FormData
): Promise<AuthActionResult> {
  const ctx = await requireCampusUser("/settings");
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm_password") ?? "");

  if (password.length < 8) {
    return { error: "New password must be at least 8 characters." };
  }
  if (password !== confirm) {
    return { error: "Passwords do not match." };
  }

  const res = await updateDemoPassword(ctx.userId, password);
  if (res.error) return { error: res.error };

  return { success: "Demo account password updated securely." };
}

export async function signOutAction() {
  await clearSessionCookie();
  revalidatePath("/", "layout");
  redirect("/login");
}
