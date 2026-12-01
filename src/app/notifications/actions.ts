"use server";

import { revalidatePath } from "next/cache";
import { requireCampusUser } from "@/lib/auth";
import { markNotificationReadRecord } from "@/lib/data-store";

export async function markNotificationReadAction(notificationId: string) {
  const ctx = await requireCampusUser("/notifications");
  await markNotificationReadRecord(ctx.userId, notificationId);
  revalidatePath("/notifications");
  revalidatePath("/", "layout");
}

export async function markAllNotificationsReadAction() {
  const ctx = await requireCampusUser("/notifications");
  await markNotificationReadRecord(ctx.userId);
  revalidatePath("/notifications");
  revalidatePath("/", "layout");
}
