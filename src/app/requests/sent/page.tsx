import { Suspense } from "react";
import Link from "next/link";
import { Compass, Send } from "lucide-react";
import { requireCampusUser } from "@/lib/auth";
import { listUserRequests } from "@/lib/data-store";
import { RequestCard } from "@/components/requests/request-card";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "My Requests",
};

async function SentRequestsContent() {
  const ctx = await requireCampusUser("/requests/sent");
  const { requests, reviewedRequestIds } = await listUserRequests(
    ctx.userId,
    "sent"
  );
  const reviewedIds = new Set(reviewedRequestIds);

  if (requests.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-border bg-card p-12 text-center space-y-3">
        <Send className="mx-auto h-10 w-10 text-muted-foreground opacity-50" />
        <h2 className="text-lg font-bold">No requests sent yet</h2>
        <p className="text-sm text-muted-foreground max-w-md mx-auto">
          Browse calculators, electronics, or textbooks and send a buy, rent, borrow, swap, or donation request.
        </p>
        <Button asChild>
          <Link href="/explore">
            <Compass className="h-4 w-4" />
            Explore Resources
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {requests.map((req) => (
        <RequestCard
          key={req.id}
          request={req}
          role="requester"
          alreadyReviewed={reviewedIds.has(req.id)}
        />
      ))}
    </div>
  );
}

export default function SentRequestsPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-black tracking-tight">My Requests</h1>
          <p className="text-sm text-muted-foreground">
            Track outgoing requests, confirm returns, and verify completed exchanges.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/requests/received">View Received Requests</Link>
        </Button>
      </div>

      <Suspense fallback={<div className="h-80 animate-pulse rounded-2xl bg-muted" />}>
        <SentRequestsContent />
      </Suspense>
    </div>
  );
}
