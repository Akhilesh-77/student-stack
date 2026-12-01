import { Suspense } from "react";
import { requireCampusUser } from "@/lib/auth";
import { listUserConversations } from "@/lib/data-store";
import { ChatWorkspace } from "@/components/messages/chat-workspace";

export const metadata = {
  title: "Messages",
};

async function MessagesContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requireCampusUser("/messages");
  const params = await searchParams;
  const selectedParam = typeof params.c === "string" ? params.c : undefined;

  const { conversations, messagesByConv } = await listUserConversations(
    ctx.userId
  );

  return (
    <ChatWorkspace
      currentUserId={ctx.userId}
      initialConversations={conversations}
      initialMessagesByConv={messagesByConv}
      initialSelectedId={selectedParam}
    />
  );
}

export default function MessagesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 space-y-5">
      <div>
        <h1 className="text-3xl font-black tracking-tight">Messages</h1>
        <p className="text-sm text-muted-foreground">
          1-to-1 campus chat linked directly to your resource exchanges.
        </p>
      </div>

      <Suspense fallback={<div className="h-[520px] animate-pulse rounded-2xl bg-muted" />}>
        <MessagesContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
