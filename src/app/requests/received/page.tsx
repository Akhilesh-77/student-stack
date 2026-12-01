import { Suspense } from "react";
import Link from "next/link";
import { Inbox } from "lucide-react";
import { requireCampusUser } from "@/lib/auth";
import { listUserRequests } from "@/lib/data-store";
import { RequestCard } from "@/components/requests/request-card";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "Received Requests",
};

async function ReceivedRequestsContent() {
  const ctx = await requireCampusUser("/requests/received");
  const { requests, reviewedRequestIds } = await listUserRequests(
    ctx.userId,
    "received"
  );
  const reviewedIds = new Set(reviewedRequestIds);

  if (requests.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-border bg-card p-12 text-center space-y-3">
        <Inbox className="mx-auto h-10 w-10 text-muted-foreground opacity-50" />
        <h2 className="text-lg font-bold">No incoming requests yet</h2>
        <p className="text-sm text-muted-foreground max-w-md mx-auto">
          When fellow students request to buy, rent, borrow, swap, or claim your listed items, they appear here.
        </p>
        <Button asChild>
          <Link href="/my-listings">Manage My Listings</Link>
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
          role="owner"
          alreadyReviewed={reviewedIds.has(req.id)}
        />
      ))}
    </div>
  );
}

export default function ReceivedRequestsPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-black tracking-tight">
            Received Requests
          </h1>
          <p className="text-sm text-muted-foreground">
            Accept or decline requests from RVCE peers and confirm completed handovers.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/requests/sent">View My Sent Requests</Link>
        </Button>
      </div>

      <Suspense fallback={<div className="h-80 animate-pulse rounded-2xl bg-muted" />}>
        <ReceivedRequestsContent />
      </Suspense>
    </div>
  );
}
