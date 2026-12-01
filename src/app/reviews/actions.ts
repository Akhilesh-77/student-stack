"use server";

import { revalidatePath } from "next/cache";
import { requireCampusUser } from "@/lib/auth";
import { reviewSchema } from "@/lib/validation";
import { submitReviewRecord } from "@/lib/data-store";

export async function submitReviewAction(
  formData: FormData
): Promise<{ error?: string; success?: string }> {
  const ctx = await requireCampusUser("/requests/sent");
  const parsed = reviewSchema.safeParse({
    request_id: formData.get("request_id"),
    reviewee_id: formData.get("reviewee_id"),
    rating: formData.get("rating"),
    comment: formData.get("comment") ?? "",
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Check your review input.",
    };
  }

  if (parsed.data.reviewee_id === ctx.userId) {
    return { error: "You cannot review yourself." };
  }

  const res = await submitReviewRecord(ctx.userId, {
    request_id: parsed.data.request_id,
    reviewee_id: parsed.data.reviewee_id,
    rating: parsed.data.rating,
    comment: parsed.data.comment || null,
  });

  if (res.error) return { error: res.error };

  revalidatePath("/requests/sent");
  revalidatePath("/requests/received");
  revalidatePath(`/profile/${parsed.data.reviewee_id}`);
  revalidatePath("/profile");

  return { success: "Review submitted! Thank you for building campus trust." };
}
