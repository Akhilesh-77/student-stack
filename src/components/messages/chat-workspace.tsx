"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCheck,
  ExternalLink,
  Loader2,
  MessageSquare,
  Send,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { cn, formatRelativeTime } from "@/lib/utils";
import {
  markConversationReadAction,
  sendMessageAction,
} from "@/app/messages/actions";
import type { Conversation, Message } from "@/types/database";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface ChatWorkspaceProps {
  currentUserId: string;
  initialConversations: Conversation[];
  initialMessagesByConv: Record<string, Message[]>;
  initialSelectedId?: string;
}

export function ChatWorkspace({
  currentUserId,
  initialConversations,
  initialMessagesByConv,
  initialSelectedId,
}: ChatWorkspaceProps) {
  const [conversations, setConversations] = useState(initialConversations);
  const [messagesByConv, setMessagesByConv] = useState(initialMessagesByConv);
  const [selectedId, setSelectedId] = useState<string | null>(
    initialSelectedId && initialConversations.some((c) => c.id === initialSelectedId)
      ? initialSelectedId
      : initialConversations[0]?.id ?? null
  );
  const [mobileShowThread, setMobileShowThread] = useState(
    Boolean(initialSelectedId)
  );
  const [draft, setDraft] = useState("");
  const [isPending, startTransition] = useTransition();
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const activeConversation = conversations.find((c) => c.id === selectedId) ?? null;
  const activeMessages = selectedId ? messagesByConv[selectedId] ?? [] : [];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeMessages.length, selectedId]);

  useEffect(() => {
    if (!selectedId) return;
    markConversationReadAction(selectedId).catch(() => null);
  }, [selectedId]);

  useEffect(() => {
    let supabase: ReturnType<typeof createClient> | null = null;
    try {
      supabase = createClient();
    } catch {
      return;
    }

    const channel = supabase
      .channel(`messages:${currentUserId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        (payload) => {
          const msg = payload.new as Message;
          setMessagesByConv((prev) => {
            const existing = prev[msg.conversation_id];
            if (!existing) return prev;
            if (existing.some((m) => m.id === msg.id)) return prev;
            return { ...prev, [msg.conversation_id]: [...existing, msg] };
          });
          setConversations((prev) =>
            prev
              .map((conv) => {
                if (conv.id !== msg.conversation_id) return conv;
                const isOwn = msg.sender_id === currentUserId;
                const isActive = conv.id === selectedId;
                return {
                  ...conv,
                  last_message: msg,
                  last_message_at: msg.created_at,
                  unread_count:
                    !isOwn && !isActive ? (conv.unread_count ?? 0) + 1 : 0,
                };
              })
              .sort(
                (a, b) =>
                  Date.parse(b.last_message_at) - Date.parse(a.last_message_at)
              )
          );
        }
      )
      .subscribe();

    return () => {
      supabase?.removeChannel(channel);
    };
  }, [currentUserId, selectedId]);

  function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedId || !draft.trim()) return;
    const text = draft.trim();
    setDraft("");

    startTransition(async () => {
      const res = await sendMessageAction(selectedId, text);
      if (res?.error) {
        toast.error(res.error);
        setDraft(text);
        return;
      }
      const optimistic: Message = {
        id: `local-${selectedId}-${activeMessages.length + 1}`,
        conversation_id: selectedId,
        sender_id: currentUserId,
        body: text,
        is_read: false,
        created_at: new Date().toISOString(),
      };
      setMessagesByConv((prev) => ({
        ...prev,
        [selectedId]: [...(prev[selectedId] ?? []), optimistic],
      }));
    });
  }

  if (conversations.length === 0) {
    return (
      <div className="pop-card rounded-3xl bg-card p-12 text-center space-y-3">
        <MessageSquare className="mx-auto h-10 w-10 text-[#8954F6]" />
        <h2 className="text-lg font-black">No conversations yet</h2>
        <p className="text-sm font-medium text-muted-foreground max-w-md mx-auto">
          Tap &ldquo;Contact Seller in Chat&rdquo; or send an exchange request on any listing to start chatting with RVCE peers.
        </p>
        <Button asChild variant="yellow">
          <Link href="/explore">Browse Campus Listings</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="pop-card grid h-[calc(100vh-14rem)] min-h-[520px] overflow-hidden rounded-3xl bg-card lg:grid-cols-12">
      {/* Conversation Sidebar */}
      <aside
        className={cn(
          "border-r-2 border-[#151515] flex flex-col lg:col-span-4 overflow-hidden",
          mobileShowThread ? "hidden lg:flex" : "flex"
        )}
      >
        <div className="border-b-2 border-[#151515] bg-[#FFE500] px-4 py-3 font-black text-sm text-[#151515]">
          Campus Chats ({conversations.length})
        </div>

        <div className="flex-1 overflow-y-auto divide-y-2 divide-[#151515]/15">
          {conversations.map((conv) => {
            const peer = conv.other_participant;
            const initials = (peer?.full_name ?? "RS")
              .split(" ")
              .map((n) => n[0])
              .join("")
              .slice(0, 2)
              .toUpperCase();
            const isSelected = conv.id === selectedId;

            return (
              <button
                key={conv.id}
                type="button"
                onClick={() => {
                  setSelectedId(conv.id);
                  setMobileShowThread(true);
                  setConversations((prev) =>
                    prev.map((c) =>
                      c.id === conv.id ? { ...c, unread_count: 0 } : c
                    )
                  );
                }}
                className={cn(
                  "w-full flex items-start gap-3 p-4 text-left transition-colors cursor-pointer",
                  isSelected
                    ? "bg-[#FFE500]/45"
                    : "hover:bg-[#FAF7EF] dark:hover:bg-muted"
                )}
              >
                <Avatar className="h-10 w-10 shrink-0 border-2 border-[#151515]">
                  <AvatarImage src={peer?.avatar_url ?? undefined} alt={peer?.full_name ?? "Peer"} />
                  <AvatarFallback className="bg-[#20C5DC] text-[#151515] font-black">
                    {initials}
                  </AvatarFallback>
                </Avatar>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-black">
                      {peer?.full_name ?? "RVCE Student"}
                    </p>
                    <span className="text-[11px] font-semibold text-muted-foreground shrink-0">
                      {formatRelativeTime(conv.last_message_at)}
                    </span>
                  </div>

                  {conv.listing && (
                    <p className="truncate text-[11px] font-extrabold text-[#8954F6]">
                      Re: {conv.listing.title}
                    </p>
                  )}

                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-xs font-medium text-muted-foreground">
                      {conv.last_message?.body ?? "Started conversation"}
                    </p>
                    {(conv.unread_count ?? 0) > 0 && (
                      <Badge variant="destructive" className="px-1.5 py-0 text-[10px]">
                        {conv.unread_count}
                      </Badge>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Active Chat Panel */}
      <section
        className={cn(
          "flex flex-col lg:col-span-8 overflow-hidden",
          mobileShowThread ? "flex" : "hidden lg:flex"
        )}
      >
        {activeConversation ? (
          <>
            <div className="border-b-2 border-[#151515] px-4 py-3 flex items-center justify-between gap-3 bg-card">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileShowThread(false)}
                  className="rounded-xl border-2 border-[#151515] bg-[#FFE500] p-1.5 text-[#151515] lg:hidden cursor-pointer"
                  aria-label="Back to conversations"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <Link
                      href={`/profile/${activeConversation.other_participant?.id}`}
                      className="truncate font-black text-sm hover:underline"
                    >
                      {activeConversation.other_participant?.full_name ?? "RVCE Student"}
                    </Link>
                    <ShieldCheck className="h-4 w-4 text-[#36DDA5] shrink-0" />
                  </div>
                  {activeConversation.listing && (
                    <Link
                      href={`/listings/${activeConversation.listing.id}`}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#8954F6] hover:underline truncate max-w-full"
                    >
                      <span>{activeConversation.listing.title}</span>
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </Link>
                  )}
                </div>
              </div>

              {activeConversation.listing && (
                <Badge variant="default" className="shrink-0">
                  {activeConversation.listing.exchange_type}
                </Badge>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#FAF7EF] dark:bg-background">
              {activeMessages.map((msg) => {
                const isMine = msg.sender_id === currentUserId;
                return (
                  <div
                    key={msg.id}
                    className={cn(
                      "flex flex-col max-w-[80%]",
                      isMine ? "ml-auto items-end" : "mr-auto items-start"
                    )}
                  >
                    <div
                      className={cn(
                        "rounded-2xl border-2 border-[#151515] px-4 py-2.5 text-sm font-semibold shadow-[3px_3px_0px_#151515]",
                        isMine
                          ? "bg-[#8954F6] text-white"
                          : "bg-card text-foreground"
                      )}
                    >
                      <p className="whitespace-pre-wrap break-words">{msg.body}</p>
                    </div>
                    <div className="mt-1 flex items-center gap-1 text-[10px] font-bold text-muted-foreground">
                      <span>
                        {new Date(msg.created_at).toLocaleTimeString("en-IN", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                      {isMine && (
                        <CheckCheck
                          className={cn(
                            "h-3 w-3",
                            msg.is_read ? "text-[#36DDA5]" : "opacity-50"
                          )}
                        />
                      )}
                    </div>
                  </div>
                );
              })}
              <div ref={bottomRef} />
            </div>

            <form
              onSubmit={handleSend}
              className="border-t-2 border-[#151515] p-3 flex items-center gap-2 bg-card"
            >
              <Input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Type a message to coordinate campus meetup..."
                maxLength={2000}
                disabled={isPending}
              />
              <Button
                type="submit"
                variant="yellow"
                disabled={isPending || !draft.trim()}
              >
                {isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                <span className="hidden sm:inline">Send</span>
              </Button>
            </form>
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center text-sm font-bold text-muted-foreground">
            Select a conversation to view messages
          </div>
        )}
      </section>
    </div>
  );
}
