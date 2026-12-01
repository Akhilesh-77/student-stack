"use server";

import { revalidatePath } from "next/cache";
import { requireAdminUser } from "@/lib/auth";
import { categorySchema } from "@/lib/validation";
import {
  adminCreateCategory,
  adminModerateListing,
  adminToggleCategory,
  adminToggleUserSuspension,
  adminUpdateReport,
} from "@/lib/data-store";
import type { AvailabilityStatus, ReportStatus } from "@/types/database";

export async function toggleUserSuspensionAction(
  targetUserId: string,
  suspend: boolean,
  reason?: string
): Promise<{ error?: string }> {
  const ctx = await requireAdminUser();
  if (targetUserId === ctx.userId) {
    return { error: "Administrators cannot suspend their own account." };
  }

  const res = await adminToggleUserSuspension(targetUserId, suspend, reason);
  if (res.error) return res;

  revalidatePath("/admin");
  return {};
}

export async function moderateListingStatusAction(
  listingId: string,
  status: AvailabilityStatus
): Promise<{ error?: string }> {
  await requireAdminUser();
  const res = await adminModerateListing(listingId, status);
  if (res.error) return res;

  revalidatePath("/admin");
  revalidatePath("/explore");
  revalidatePath("/");
  return {};
}

export async function updateReportStatusAction(
  reportId: string,
  status: ReportStatus,
  adminNotes?: string
): Promise<{ error?: string }> {
  const ctx = await requireAdminUser();
  const res = await adminUpdateReport(ctx.userId, reportId, status, adminNotes);
  if (res.error) return res;

  revalidatePath("/admin");
  return {};
}

export async function createCategoryAction(
  formData: FormData
): Promise<{ error?: string }> {
  await requireAdminUser();

  const parsed = categorySchema.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug"),
    description: formData.get("description") ?? "",
    icon_name: formData.get("icon_name") || "Package",
    accent_color: formData.get("accent_color") || "violet",
    sort_order: formData.get("sort_order") ?? 20,
    is_active: true,
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Invalid category data.",
    };
  }

  const res = await adminCreateCategory({
    name: parsed.data.name,
    slug: parsed.data.slug,
    description: parsed.data.description ?? "",
    icon_name: parsed.data.icon_name,
    accent_color: parsed.data.accent_color,
    sort_order: parsed.data.sort_order,
  });

  if (res.error) return res;

  revalidatePath("/admin");
  revalidatePath("/categories");
  revalidatePath("/");
  return {};
}

export async function toggleCategoryActiveAction(
  categoryId: string,
  isActive: boolean
): Promise<{ error?: string }> {
  await requireAdminUser();
  const res = await adminToggleCategory(categoryId, isActive);
  if (res.error) return res;

  revalidatePath("/admin");
  revalidatePath("/categories");
  revalidatePath("/");
  return {};
}
