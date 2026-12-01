"use server";

import { revalidatePath } from "next/cache";
import { requireCampusUser } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { createRequestSchema } from "@/lib/validation";
import {
  cancelRequestRecord,
  confirmCompletionRecord,
  confirmReturnRecord,
  createRequestRecord,
  getListingDetail,
  getOrCreateConversation,
  respondToRequestRecord,
} from "@/lib/data-store";

export interface RequestActionResult {
  error?: string;
  success?: string;
  requestId?: string;
  conversationId?: string;
}

export async function createExchangeRequestAction(
  formData: FormData
): Promise<RequestActionResult> {
  const ctx = await requireCampusUser("/explore");
  const rate = checkRateLimit(`request:create:${ctx.userId}`, 20, 60_000);
  if (!rate.allowed) {
    return {
      error: `Too many requests sent. Try again in ${rate.retryAfterSeconds}s.`,
    };
  }

  const rawPrice = formData.get("proposed_price");
  const parsed = createRequestSchema.safeParse({
    listing_id: formData.get("listing_id"),
    message: formData.get("message"),
    proposed_price:
      rawPrice && String(rawPrice).trim() !== "" ? Number(rawPrice) : null,
    proposed_duration: formData.get("proposed_duration") ?? "",
    expected_return_date: formData.get("expected_return_date") ?? "",
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Check your request details.",
    };
  }

  const { listing } = await getListingDetail(parsed.data.listing_id, ctx.userId);
  if (!listing) return { error: "Listing not found." };

  if (
    (listing.exchange_type === "RENT" || listing.exchange_type === "BORROW") &&
    !parsed.data.expected_return_date
  ) {
    return {
      error: "Please propose an expected return date for rentals and borrowing.",
    };
  }

  const res = await createRequestRecord(ctx.userId, ctx.profile.full_name, {
    listing_id: parsed.data.listing_id,
    message: parsed.data.message,
    proposed_price: parsed.data.proposed_price ?? null,
    proposed_duration: parsed.data.proposed_duration || null,
    expected_return_date: parsed.data.expected_return_date || null,
  });

  if (res.error) return { error: res.error };

  revalidatePath(`/listings/${listing.id}`);
  revalidatePath("/requests/sent");
  revalidatePath("/requests/received");
  revalidatePath("/dashboard");
  revalidatePath("/messages");

  return {
    success: "Request sent! Track status and chat with the student anytime.",
    requestId: res.requestId,
    conversationId: res.conversationId,
  };
}

export async function startListingConversationAction(
  listingId: string
): Promise<{ conversationId?: string; error?: string }> {
  const ctx = await requireCampusUser(`/listings/${listingId}`);
  const { listing } = await getListingDetail(listingId, ctx.userId);

  if (!listing) return { error: "Listing not found." };
  if (listing.owner_id === ctx.userId) {
    return { error: "You cannot start a chat with yourself." };
  }

  const conversationId = await getOrCreateConversation(
    listing.id,
    ctx.userId,
    listing.owner_id
  );
  if (!conversationId) return { error: "Unable to open conversation." };

  revalidatePath("/messages");
  return { conversationId };
}

export async function respondToRequestAction(
  requestId: string,
  decision: "accepted" | "rejected",
  rejectionReason?: string
): Promise<RequestActionResult> {
  const ctx = await requireCampusUser("/requests/received");
  const res = await respondToRequestRecord(
    ctx.userId,
    ctx.profile.full_name,
    requestId,
    decision,
    rejectionReason
  );
  if (res.error) return { error: res.error };

  revalidatePath("/requests/received");
  revalidatePath("/requests/sent");
  revalidatePath("/dashboard");
  if (res.listingId) revalidatePath(`/listings/${res.listingId}`);

  return {
    success:
      decision === "accepted"
        ? "Request accepted! Coordinate the campus meetup in Messages."
        : "Request declined.",
  };
}

export async function cancelRequestAction(
  requestId: string
): Promise<RequestActionResult> {
  const ctx = await requireCampusUser("/requests/sent");
  const res = await cancelRequestRecord(
    ctx.userId,
    ctx.profile.full_name,
    requestId
  );
  if (res.error) return { error: res.error };

  revalidatePath("/requests/sent");
  revalidatePath("/requests/received");
  revalidatePath("/dashboard");
  if (res.listingId) revalidatePath(`/listings/${res.listingId}`);

  return { success: "Request cancelled." };
}

export async function confirmReturnAction(
  requestId: string
): Promise<RequestActionResult> {
  const ctx = await requireCampusUser("/requests/sent");
  const res = await confirmReturnRecord(
    ctx.userId,
    ctx.profile.full_name,
    requestId
  );
  if (res.error) return { error: res.error };

  revalidatePath("/requests/sent");
  revalidatePath("/requests/received");
  revalidatePath("/dashboard");

  return {
    success: res.bothReturned
      ? "Return confirmed by both students!"
      : "Your return confirmation is saved. Waiting for the other student.",
  };
}

export async function confirmExchangeCompletionAction(
  requestId: string
): Promise<RequestActionResult> {
  const ctx = await requireCampusUser("/dashboard");
  const res = await confirmCompletionRecord(
    ctx.userId,
    ctx.profile.full_name,
    requestId
  );
  if (res.error) return { error: res.error };

  revalidatePath("/requests/sent");
  revalidatePath("/requests/received");
  revalidatePath("/dashboard");
  revalidatePath("/impact");
  if (res.listingId) revalidatePath(`/listings/${res.listingId}`);

  return {
    success: res.bothConfirmed
      ? "Exchange completed! Both students confirmed handover."
      : "Your confirmation is saved. Waiting for the other student to confirm.",
  };
}
