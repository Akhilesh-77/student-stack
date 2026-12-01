"use client";

import { useEffect, useState, useSyncExternalStore, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, BellRing, Check, CheckCheck } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { cn, formatRelativeTime } from "@/lib/utils";
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/app/notifications/actions";
import type { AppNotification } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export function NotificationsClient({
  userId,
  initialNotifications,
}: {
  userId: string;
  initialNotifications: AppNotification[];
}) {
  const router = useRouter();
  const [items, setItems] = useState(initialNotifications);
  const pushSupported = useSyncExternalStore(
    () => () => {},
    () => "Notification" in window,
    () => false
  );
  const [pushPerm, setPushPerm] = useState<NotificationPermission>(() =>
    typeof window !== "undefined" && "Notification" in window
      ? Notification.permission
      : "default"
  );
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    let supabase: ReturnType<typeof createClient> | null = null;
    try {
      supabase = createClient();
    } catch {
      return;
    }

    const channel = supabase
      .channel(`notifications:${userId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const next = payload.new as AppNotification;
          setItems((prev) => [next, ...prev]);
          if (
            "Notification" in window &&
            Notification.permission === "granted"
          ) {
            new Notification(next.title, { body: next.body });
          }
        }
      )
      .subscribe();

    return () => {
      supabase?.removeChannel(channel);
    };
  }, [userId]);

  async function requestPushPermission() {
    if (!("Notification" in window)) return;
    const perm = await Notification.requestPermission();
    setPushPerm(perm);
    if (perm === "granted") {
      toast.success("Browser notifications enabled for Student Stack.");
    } else {
      toast.info("Browser notification permission was not granted.");
    }
  }

  function handleMarkRead(id: string) {
    setItems((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
    );
    startTransition(async () => {
      await markNotificationReadAction(id);
      router.refresh();
    });
  }

  function handleMarkAll() {
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    startTransition(async () => {
      await markAllNotificationsReadAction();
      toast.success("All notifications marked as read");
      router.refresh();
    });
  }

  const unreadCount = items.filter((i) => !i.is_read).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {unreadCount} unread notification{unreadCount === 1 ? "" : "s"}
        </p>

        <div className="flex flex-wrap items-center gap-2">
          {pushSupported && pushPerm !== "granted" && (
            <Button
              size="sm"
              variant="outline"
              onClick={requestPushPermission}
            >
              <BellRing className="h-4 w-4" />
              Enable Browser Alerts
            </Button>
          )}
          {unreadCount > 0 && (
            <Button
              size="sm"
              variant="outline"
              disabled={isPending}
              onClick={handleMarkAll}
            >
              <CheckCheck className="h-4 w-4" />
              Mark All Read
            </Button>
          )}
        </div>
      </div>

      {items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border bg-card p-12 text-center space-y-2">
          <Bell className="mx-auto h-10 w-10 text-muted-foreground opacity-50" />
          <p className="text-base font-bold">All caught up!</p>
          <p className="text-sm text-muted-foreground">
            Notifications for incoming requests, replies, returns, and completions will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => (
            <Card
              key={item.id}
              className={cn(
                "transition-colors",
                !item.is_read && "border-primary/40 bg-primary/5"
              )}
            >
              <CardContent className="p-4 flex items-start justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    {!item.is_read && (
                      <span className="h-2 w-2 rounded-full bg-electric shrink-0" />
                    )}
                    <p className="font-bold text-sm">{item.title}</p>
                    <span className="text-xs text-muted-foreground">
                      {formatRelativeTime(item.created_at)}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">{item.body}</p>
                  {item.link_url && (
                    <Link
                      href={item.link_url}
                      className="inline-block text-xs font-semibold text-primary hover:underline pt-1"
                    >
                      Open details →
                    </Link>
                  )}
                </div>

                {!item.is_read && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleMarkRead(item.id)}
                    aria-label="Mark as read"
                  >
                    <Check className="h-4 w-4" />
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
