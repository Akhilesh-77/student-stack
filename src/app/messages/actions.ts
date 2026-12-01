"use server";

import { revalidatePath } from "next/cache";
import { requireCampusUser } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { messageSchema } from "@/lib/validation";
import {
  markConversationReadRecord,
  sendMessageRecord,
} from "@/lib/data-store";

export async function sendMessageAction(
  conversationId: string,
  body: string
): Promise<{ error?: string }> {
  const ctx = await requireCampusUser("/messages");
  const rate = checkRateLimit(`msg:send:${ctx.userId}`, 40, 60_000);
  if (!rate.allowed) {
    return { error: `Slow down — retry in ${rate.retryAfterSeconds}s.` };
  }

  const parsed = messageSchema.safeParse({
    conversation_id: conversationId,
    body,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid message." };
  }

  const res = await sendMessageRecord(
    conversationId,
    ctx.userId,
    ctx.profile.full_name,
    parsed.data.body
  );
  if (res.error) return { error: res.error };

  revalidatePath("/messages");
  return {};
}

export async function markConversationReadAction(conversationId: string) {
  const ctx = await requireCampusUser("/messages");
  await markConversationReadRecord(conversationId, ctx.userId);
}
