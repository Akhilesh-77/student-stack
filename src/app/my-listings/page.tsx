import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { Eye, Inbox, Package, PlusCircle } from "lucide-react";
import { requireCampusUser } from "@/lib/auth";
import { listUserListings } from "@/lib/data-store";
import { EXCHANGE_TYPE_META, formatListingPrice, formatRelativeTime } from "@/lib/utils";
import { MyListingControls } from "@/components/listings/my-listing-controls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export const metadata = {
  title: "My Listings",
};

async function MyListingsContent() {
  const ctx = await requireCampusUser("/my-listings");
  const { listings, requestStats } = await listUserListings(ctx.userId);

  if (listings.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-border bg-card p-12 text-center space-y-3">
        <Package className="mx-auto h-10 w-10 text-muted-foreground opacity-50" />
        <h2 className="text-lg font-bold">You haven&apos;t listed any items yet</h2>
        <p className="text-sm text-muted-foreground max-w-md mx-auto">
          Share unused calculators, engineering tools, or textbooks with fellow RVCE students.
        </p>
        <Button asChild>
          <Link href="/listings/new">
            <PlusCircle className="h-4 w-4" />
            Create Your First Listing
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {listings.map((item) => {
        const stats = requestStats[item.id] ?? { total: 0, pending: 0 };
        const cover = [...(item.images ?? [])].sort(
          (a, b) => a.sort_order - b.sort_order
        )[0]?.public_url;
        const typeMeta = EXCHANGE_TYPE_META[item.exchange_type];

        return (
          <Card key={item.id}>
            <CardContent className="p-5 flex flex-col md:flex-row gap-5 items-start md:items-center justify-between">
              <div className="flex items-start gap-4 min-w-0">
                <Link
                  href={`/listings/${item.id}`}
                  className="relative h-20 w-24 shrink-0 overflow-hidden rounded-xl border border-border bg-muted"
                >
                  {cover ? (
                    <Image
                      src={cover}
                      alt={item.title}
                      fill
                      sizes="96px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                      <Package className="h-6 w-6 opacity-40" />
                    </div>
                  )}
                </Link>

                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${typeMeta.badgeClass}`}
                    >
                      {typeMeta.label}
                    </span>
                    <Badge
                      variant={
                        item.availability_status === "available"
                          ? "mint"
                          : "outline"
                      }
                    >
                      {item.availability_status}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {formatRelativeTime(item.created_at)}
                    </span>
                  </div>

                  <Link
                    href={`/listings/${item.id}`}
                    className="block font-extrabold text-base hover:text-primary truncate"
                  >
                    {item.title}
                  </Link>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                    <span className="font-mono font-bold text-foreground">
                      {formatListingPrice(item)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Eye className="h-3.5 w-3.5" />
                      {item.views_count} views
                    </span>
                    <Link
                      href="/requests/received"
                      className="inline-flex items-center gap-1 hover:text-primary"
                    >
                      <Inbox className="h-3.5 w-3.5" />
                      {stats.total} requests
                      {stats.pending > 0 && (
                        <span className="rounded-full bg-electric px-1.5 text-[10px] font-bold text-white">
                          {stats.pending} pending
                        </span>
                      )}
                    </Link>
                  </div>
                </div>
              </div>

              <MyListingControls
                listingId={item.id}
                status={item.availability_status}
              />
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

export default function MyListingsPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-black tracking-tight">My Listings</h1>
          <p className="text-sm text-muted-foreground">
            Track views, pause or reactivate items, and manage incoming exchange requests.
          </p>
        </div>
        <Button asChild className="bg-gradient-to-r from-electric to-cyan text-white font-bold">
          <Link href="/listings/new">
            <PlusCircle className="h-4 w-4" />
            New Listing
          </Link>
        </Button>
      </div>

      <Suspense fallback={<div className="h-80 animate-pulse rounded-2xl bg-muted" />}>
        <MyListingsContent />
      </Suspense>
    </div>
  );
}
