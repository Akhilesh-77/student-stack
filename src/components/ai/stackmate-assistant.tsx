"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bot,
  Loader2,
  MapPin,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { cn, EXCHANGE_TYPE_META, type ExchangeType } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface AssistantListing {
  id: string;
  title: string;
  exchange_type: ExchangeType;
  priceLabel: string;
  condition: string;
  location: string;
  category: string;
}

interface ChatTurn {
  id: string;
  role: "user" | "assistant";
  text: string;
  listings?: AssistantListing[];
  suggestedCategories?: Array<{ name: string; slug: string }>;
  detectedTags?: string[];
}

const STARTER_PROMPTS = [
  "I need a multimeter for my electronics lab, but I only need it for two weeks.",
  "Calculator under ₹500",
  "Arduino kit for rent",
  "Explain the 6 exchange options",
];

export function StackMateAssistant() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const seqRef = useRef(1);
  const [turns, setTurns] = useState<ChatTurn[]>([
    {
      id: "welcome",
      role: "assistant",
      text: "Hey! I'm StackMate AI. Tell me what academic item you need (or your budget/duration) and I'll find live campus listings for the smartest, lowest-waste option!",
    },
  ]);

  async function askAssistant(promptText: string) {
    const query = promptText.trim();
    if (!query || loading) return;

    const uId = `u-${seqRef.current++}`;
    setTurns((prev) => [...prev, { id: uId, role: "user", text: query }]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/ai/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: query }),
      });
      const data = await res.json();
      const aId = `a-${seqRef.current++}`;
      setTurns((prev) => [
        ...prev,
        {
          id: aId,
          role: "assistant",
          text:
            data.reply ||
            data.error ||
            "Try asking about calculators, Arduino kits, textbooks, or borrowing options.",
          listings: data.listings ?? [],
          suggestedCategories: data.suggestedCategories ?? [],
          detectedTags: data.detectedTags ?? [],
        },
      ]);
    } catch {
      const errId = `err-${seqRef.current++}`;
      setTurns((prev) => [
        ...prev,
        {
          id: errId,
          role: "assistant",
          text: "I couldn't reach the campus catalog right now. Please check your connection.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed bottom-20 right-4 lg:bottom-6 lg:right-6 z-50">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open StackMate AI Assistant"
          className="pop-btn flex items-center gap-2 rounded-full bg-[#FFE500] px-4 py-3 text-sm font-black text-[#151515] cursor-pointer"
        >
          <Sparkles className="h-4 w-4 text-[#FF438F]" />
          <span>StackMate AI</span>
        </button>
      ) : (
        <div className="w-[calc(100vw-2rem)] sm:w-[400px] max-h-[75vh] flex flex-col overflow-hidden rounded-3xl border-[2.5px] border-[#151515] dark:border-[#FAF7EF] bg-card shadow-[8px_8px_0px_#151515] dark:shadow-[8px_8px_0px_#000000]">
          {/* Header */}
          <div className="flex items-center justify-between gap-3 border-b-[2.5px] border-[#151515] bg-[#FFE500] px-4 py-3.5 text-[#151515]">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#151515] bg-white">
                <Bot className="h-5 w-5 text-[#8954F6]" />
              </div>
              <div>
                <p className="text-sm font-black tracking-tight">StackMate AI</p>
                <p className="text-[11px] font-bold">
                  Smart Campus Resource Assistant
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close StackMate AI"
              className="rounded-xl border-2 border-[#151515] bg-white p-1.5 hover:bg-[#FF438F] hover:text-white cursor-pointer transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Starter Prompts */}
          <div className="flex gap-1.5 overflow-x-auto border-b-2 border-[#151515] px-3 py-2 bg-[#FAF7EF] dark:bg-muted">
            {STARTER_PROMPTS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => askAssistant(p)}
                className="shrink-0 rounded-full border-2 border-[#151515] bg-card px-2.5 py-1 text-[11px] font-extrabold text-foreground hover:bg-[#36DDA5] hover:text-[#151515] transition-colors cursor-pointer"
              >
                {p.length > 32 ? `${p.slice(0, 32)}…` : p}
              </button>
            ))}
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
            {turns.map((t) => (
              <div
                key={t.id}
                className={cn(
                  "space-y-2",
                  t.role === "user" ? "ml-8 flex flex-col items-end" : "mr-4"
                )}
              >
                <div
                  className={cn(
                    "rounded-2xl border-2 border-[#151515] px-3.5 py-2.5 text-xs font-semibold leading-relaxed whitespace-pre-line",
                    t.role === "user"
                      ? "bg-[#8954F6] text-white shadow-[3px_3px_0px_#151515]"
                      : "bg-[#FAF7EF] dark:bg-muted text-foreground shadow-[3px_3px_0px_#151515]"
                  )}
                >
                  {t.text}
                </div>

                {t.detectedTags && t.detectedTags.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {t.detectedTags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full border border-[#151515] bg-[#20C5DC] px-2 py-0.5 text-[10px] font-extrabold text-[#151515]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                {t.listings && t.listings.length > 0 && (
                  <div className="space-y-2">
                    {t.listings.map((item) => {
                      const meta = EXCHANGE_TYPE_META[item.exchange_type];
                      return (
                        <Link
                          key={item.id}
                          href={`/listings/${item.id}`}
                          onClick={() => setOpen(false)}
                          className="block rounded-2xl border-2 border-[#151515] bg-card p-2.5 shadow-[3px_3px_0px_#151515] hover:-translate-y-0.5 transition-transform"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={cn(
                                "rounded-full border px-2 py-0.5 text-[10px] font-black",
                                meta?.badgeClass
                              )}
                            >
                              {item.exchange_type}
                            </span>
                            <span className="font-mono text-xs font-black">
                              {item.priceLabel}
                            </span>
                          </div>
                          <p className="mt-1 text-xs font-extrabold line-clamp-1">
                            {item.title}
                          </p>
                          <p className="mt-0.5 flex items-center gap-1 text-[10px] font-semibold text-muted-foreground">
                            <MapPin className="h-3 w-3 text-[#FF438F]" />
                            {item.location} · {item.condition}
                          </p>
                        </Link>
                      );
                    })}
                  </div>
                )}

                {t.suggestedCategories && t.suggestedCategories.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {t.suggestedCategories.map((cat) => (
                      <Link
                        key={cat.slug}
                        href={`/categories/${cat.slug}`}
                        onClick={() => setOpen(false)}
                        className="inline-flex items-center gap-1 rounded-full border-2 border-[#151515] bg-[#36DDA5] px-2.5 py-0.5 text-[10px] font-black text-[#151515]"
                      >
                        {cat.name}
                        <ArrowRight className="h-2.5 w-2.5" />
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="inline-flex items-center gap-2 rounded-2xl border-2 border-[#151515] bg-[#FAF7EF] px-3 py-2 text-xs font-bold text-[#151515]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Searching campus listings...
              </div>
            )}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              askAssistant(input);
            }}
            className="border-t-2 border-[#151515] p-2.5 flex items-center gap-2 bg-card"
          >
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask StackMate AI..."
              className="h-10 text-xs"
            />
            <Button
              type="submit"
              size="icon"
              variant="yellow"
              disabled={loading || !input.trim()}
            >
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      )}
    </div>
  );
}
