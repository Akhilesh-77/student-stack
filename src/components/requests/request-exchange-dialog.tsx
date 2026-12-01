"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Loader2,
  MessageSquare,
  Send,
} from "lucide-react";
import { toast } from "sonner";
import { EXCHANGE_TYPE_META, type ExchangeType } from "@/lib/utils";
import {
  createExchangeRequestAction,
  startListingConversationAction,
} from "@/app/requests/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface RequestExchangeControlsProps {
  listingId: string;
  listingTitle: string;
  exchangeType: ExchangeType;
  defaultPrice: number | null;
  isOwner: boolean;
  isAuthenticated: boolean;
  isAvailable: boolean;
}

export function RequestExchangeControls({
  listingId,
  listingTitle,
  exchangeType,
  defaultPrice,
  isOwner,
  isAuthenticated,
  isAvailable,
}: RequestExchangeControlsProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [doneMessage, setDoneMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [chatPending, startChatTransition] = useTransition();

  const meta = EXCHANGE_TYPE_META[exchangeType];

  if (isOwner) {
    return (
      <div className="space-y-2 rounded-2xl border border-border bg-muted/50 p-4">
        <p className="text-sm font-semibold">This is your listing</p>
        <p className="text-xs text-muted-foreground">
          Manage availability, photos, or incoming requests from your seller tools.
        </p>
        <div className="flex flex-wrap gap-2 pt-1">
          <Button asChild size="sm">
            <Link href={`/listings/${listingId}/edit`}>Edit Listing</Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link href="/requests/received">View Incoming Requests</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="space-y-3 rounded-2xl border border-border bg-muted/40 p-4">
        <p className="text-sm font-semibold">
          Sign in with your @rvc.edu.in account to request or message
        </p>
        <Button asChild size="lg" className="w-full">
          <Link href={`/login?next=${encodeURIComponent(`/listings/${listingId}`)}`}>
            Verify College Email to Continue
          </Link>
        </Button>
      </div>
    );
  }

  function handleRequestSubmit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const res = await createExchangeRequestAction(formData);
      if (res?.error) {
        setError(res.error);
        return;
      }
      setDoneMessage(res.success ?? "Request sent!");
      toast.success("Exchange request sent!");
      router.refresh();
    });
  }

  function handleContactOwner() {
    startChatTransition(async () => {
      const res = await startListingConversationAction(listingId);
      if (res?.error) {
        toast.error(res.error);
        return;
      }
      if (res?.conversationId) {
        router.push(`/messages?c=${res.conversationId}`);
      }
    });
  }

  return (
    <div className="space-y-3">
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button
            size="lg"
            className="w-full"
            disabled={!isAvailable}
          >
            <Send className="h-4 w-4" />
            {isAvailable ? meta.actionLabel : "Currently Unavailable"}
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{meta.actionLabel}</DialogTitle>
            <DialogDescription>
              Send a campus exchange request for <strong>{listingTitle}</strong>. No transfer is finalized until both students confirm.
            </DialogDescription>
          </DialogHeader>

          {doneMessage ? (
            <div className="space-y-4 py-2">
              <div className="flex items-start gap-2.5 rounded-xl border border-emerald-300 bg-emerald-50 p-3.5 text-sm text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <p>{doneMessage}</p>
              </div>
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => setOpen(false)}>
                  Close
                </Button>
                <Button asChild>
                  <Link href="/requests/sent">Track My Requests</Link>
                </Button>
              </div>
            </div>
          ) : (
            <form action={handleRequestSubmit} className="space-y-4">
              <input type="hidden" name="listing_id" value={listingId} />

              {error && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs text-rose-900 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <p>{error}</p>
                </div>
              )}

              {(exchangeType === "SELL" || exchangeType === "BUY" || exchangeType === "RENT") && (
                <div className="space-y-1.5">
                  <Label htmlFor="proposed_price">
                    Proposed Price (₹) {exchangeType === "RENT" ? "/ period" : ""}
                  </Label>
                  <Input
                    id="proposed_price"
                    name="proposed_price"
                    type="number"
                    min={0}
                    defaultValue={defaultPrice ?? ""}
                    placeholder="Enter offered amount in INR"
                  />
                </div>
              )}

              {(exchangeType === "RENT" || exchangeType === "BORROW") && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="proposed_duration">Duration Needed</Label>
                    <Input
                      id="proposed_duration"
                      name="proposed_duration"
                      placeholder="e.g., 2 weeks / until lab exam"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="expected_return_date">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        Expected Return Date *
                      </span>
                    </Label>
                    <Input
                      id="expected_return_date"
                      name="expected_return_date"
                      type="date"
                      required
                      min={new Date().toISOString().split("T")[0]}
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="message">Message to Student *</Label>
                <Textarea
                  id="message"
                  name="message"
                  required
                  minLength={3}
                  placeholder={
                    exchangeType === "EXCHANGE"
                      ? "Describe the item you are offering in exchange and when you can meet on campus..."
                      : "Share when and where on campus works for a quick meetup..."
                  }
                />
              </div>

              <Button type="submit" className="w-full" disabled={isPending}>
                {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                Submit {meta.label} Request
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Button
        type="button"
        variant="outline"
        size="lg"
        className="w-full"
        onClick={handleContactOwner}
        disabled={chatPending}
      >
        {chatPending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <MessageSquare className="h-4 w-4" />
        )}
        Contact Seller in Chat
      </Button>
    </div>
  );
}
