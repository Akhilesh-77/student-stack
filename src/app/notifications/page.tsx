import { Suspense } from "react";
import { requireCampusUser } from "@/lib/auth";
import { listNotifications } from "@/lib/data-store";
import { NotificationsClient } from "@/components/notifications/notifications-client";

export const metadata = {
  title: "Notifications",
};

async function NotificationsContent() {
  const ctx = await requireCampusUser("/notifications");
  const items = await listNotifications(ctx.userId);

  return (
    <NotificationsClient userId={ctx.userId} initialNotifications={items} />
  );
}

export default function NotificationsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8 space-y-6">
      <div>
        <h1 className="text-3xl font-black tracking-tight">Notifications</h1>
        <p className="text-sm text-muted-foreground">
          Stay updated on exchange requests, chat messages, and return reminders.
        </p>
      </div>

      <Suspense fallback={<div className="h-80 animate-pulse rounded-2xl bg-muted" />}>
        <NotificationsContent />
      </Suspense>
    </div>
  );
}
