"use server";

import { revalidatePath } from "next/cache";
import { requireCampusUser } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { reportSchema } from "@/lib/validation";
import { submitReportRecord } from "@/lib/data-store";

export async function submitReportAction(
  formData: FormData
): Promise<{ error?: string; success?: string }> {
  const ctx = await requireCampusUser("/report");
  const rate = checkRateLimit(`report:submit:${ctx.userId}`, 10, 60_000);
  if (!rate.allowed) {
    return {
      error: `Please wait ${rate.retryAfterSeconds}s before submitting another report.`,
    };
  }

  const listingId =
    String(formData.get("reported_listing_id") ?? "").trim() || null;
  const userId = String(formData.get("reported_user_id") ?? "").trim() || null;

  const parsed = reportSchema.safeParse({
    reported_listing_id: listingId,
    reported_user_id: userId,
    reason: formData.get("reason"),
    details: formData.get("details"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Check your report details.",
    };
  }

  if (parsed.data.reported_user_id === ctx.userId) {
    return { error: "You cannot report your own account." };
  }

  const res = await submitReportRecord(ctx.userId, {
    reported_listing_id: parsed.data.reported_listing_id ?? null,
    reported_user_id: parsed.data.reported_user_id ?? null,
    reason: parsed.data.reason,
    details: parsed.data.details,
  });

  if (res.error) return { error: res.error };

  revalidatePath("/admin");
  return {
    success:
      "Report submitted to campus administrators for review. Thank you for keeping Student Stack safe.",
  };
}
