"use client";

import { useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Calendar,
  CheckCircle2,
  Loader2,
  MessageSquare,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import {
  cancelRequestAction,
  confirmExchangeCompletionAction,
  confirmReturnAction,
  respondToRequestAction,
  startListingConversationAction,
} from "@/app/requests/actions";
import { EXCHANGE_TYPE_META, formatINR, formatRelativeTime } from "@/lib/utils";
import type { ExchangeRequest } from "@/types/database";
import { ReviewDialog } from "@/components/requests/review-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const STATUS_BADGE: Record<
  ExchangeRequest["status"],
  "amber" | "mint" | "destructive" | "outline" | "default"
> = {
  pending: "amber",
  accepted: "default",
  rejected: "destructive",
  cancelled: "outline",
  completed: "mint",
};

export function RequestCard({
  request,
  role,
  alreadyReviewed = false,
}: {
  request: ExchangeRequest;
  role: "owner" | "requester";
  alreadyReviewed?: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const otherPerson = role === "owner" ? request.requester : request.owner;
  const isRentalOrBorrow =
    request.request_type === "RENT" || request.request_type === "BORROW";

  const myReturnConfirmed =
    role === "owner"
      ? request.return_confirmed_by_owner
      : request.return_confirmed_by_requester;

  const myCompletionConfirmed =
    role === "owner"
      ? request.owner_confirmed_completion
      : request.requester_confirmed_completion;

  function runAction(fn: () => Promise<{ error?: string; success?: string }>) {
    startTransition(async () => {
      const res = await fn();
      if (res?.error) {
        toast.error(res.error);
      } else {
        if (res?.success) toast.success(res.success);
        router.refresh();
      }
    });
  }

  function handleOpenChat() {
    startTransition(async () => {
      const res = await startListingConversationAction(request.listing_id);
      if (res?.error) {
        toast.error(res.error);
        return;
      }
      if (res?.conversationId) {
        router.push(`/messages?c=${res.conversationId}`);
      }
    });
  }

  const typeMeta = EXCHANGE_TYPE_META[request.request_type];

  return (
    <Card>
      <CardContent className="p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${typeMeta.badgeClass}`}
              >
                {typeMeta.label}
              </span>
              <Badge variant={STATUS_BADGE[request.status]}>
                {request.status.toUpperCase()}
              </Badge>
              <span className="text-xs text-muted-foreground">
                {formatRelativeTime(request.created_at)}
              </span>
            </div>

            <Link
              href={`/listings/${request.listing_id}`}
              className="block text-lg font-extrabold hover:text-primary transition-colors"
            >
              {request.listing?.title ?? "Campus Listing"}
            </Link>

            <p className="text-xs text-muted-foreground">
              {role === "owner" ? "Requested by" : "Listing owner"}:{" "}
              <Link
                href={`/profile/${otherPerson?.id}`}
                className="font-semibold text-foreground hover:underline"
              >
                {otherPerson?.full_name ?? "RVCE Student"}
              </Link>
              {otherPerson?.department ? ` · ${otherPerson.department}` : ""}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={isPending}
              onClick={handleOpenChat}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              Chat
            </Button>
          </div>
        </div>

        <div className="rounded-xl bg-muted/50 p-3.5 text-sm">
          <p className="text-foreground">{request.message}</p>
          <div className="mt-2 flex flex-wrap gap-4 text-xs text-muted-foreground">
            {request.proposed_price !== null && (
              <span>
                Proposed Price:{" "}
                <strong className="font-mono text-foreground">
                  {formatINR(request.proposed_price)}
                </strong>
              </span>
            )}
            {request.proposed_duration && (
              <span>
                Duration: <strong className="text-foreground">{request.proposed_duration}</strong>
              </span>
            )}
            {request.expected_return_date && (
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                Return by:{" "}
                <strong className="text-foreground">
                  {new Date(request.expected_return_date).toLocaleDateString("en-IN")}
                </strong>
              </span>
            )}
          </div>
        </div>

        {request.status === "accepted" && isRentalOrBorrow && (
          <div className="rounded-xl border border-violet-200 bg-violet-50/70 p-3 text-xs dark:border-violet-900 dark:bg-violet-950/30 flex flex-wrap items-center justify-between gap-2">
            <span>
              Return tracking:{" "}
              {request.returned_at
                ? "Both students confirmed return!"
                : myReturnConfirmed
                ? "You confirmed return. Waiting for peer confirmation."
                : "Pending item return confirmation."}
            </span>
            {!request.returned_at && !myReturnConfirmed && (
              <Button
                size="sm"
                variant="outline"
                disabled={isPending}
                onClick={() => runAction(() => confirmReturnAction(request.id))}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Confirm Item Returned
              </Button>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="text-xs text-muted-foreground">
            {request.status === "accepted" &&
              !myCompletionConfirmed &&
              "Confirm completion only after physical handover on campus."}
            {request.status === "accepted" &&
              myCompletionConfirmed &&
              "Waiting for the other student to confirm handover completion."}
            {request.status === "completed" &&
              "Exchange completed & verified by both students."}
          </div>

          <div className="flex flex-wrap gap-2">
            {role === "owner" && request.status === "pending" && (
              <>
                <Button
                  size="sm"
                  variant="mint"
                  disabled={isPending}
                  onClick={() =>
                    runAction(() => respondToRequestAction(request.id, "accepted"))
                  }
                >
                  {isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  )}
                  Accept Request
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  disabled={isPending}
                  onClick={() =>
                    runAction(() => respondToRequestAction(request.id, "rejected"))
                  }
                >
                  <XCircle className="h-3.5 w-3.5" />
                  Reject
                </Button>
              </>
            )}

            {role === "requester" &&
              (request.status === "pending" || request.status === "accepted") && (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={isPending}
                  onClick={() => runAction(() => cancelRequestAction(request.id))}
                >
                  Cancel Request
                </Button>
              )}

            {request.status === "accepted" &&
              !myCompletionConfirmed &&
              (!isRentalOrBorrow || Boolean(request.returned_at)) && (
                <Button
                  size="sm"
                  disabled={isPending}
                  onClick={() =>
                    runAction(() => confirmExchangeCompletionAction(request.id))
                  }
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Confirm Completion
                </Button>
              )}

            {request.status === "completed" &&
              otherPerson &&
              !alreadyReviewed && (
                <ReviewDialog
                  requestId={request.id}
                  revieweeId={otherPerson.id}
                  revieweeName={otherPerson.full_name}
                />
              )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
