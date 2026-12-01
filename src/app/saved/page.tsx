import { Suspense } from "react";
import Link from "next/link";
import { Bookmark, Compass } from "lucide-react";
import { requireCampusUser } from "@/lib/auth";
import { listSavedListings } from "@/lib/data-store";
import { ListingCard } from "@/components/listings/listing-card";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "Saved Items",
};

async function SavedItemsContent() {
  const ctx = await requireCampusUser("/saved");
  const listings = await listSavedListings(ctx.userId);

  if (listings.length === 0) {
    return (
      <div className="pop-card rounded-3xl bg-card p-12 text-center space-y-3">
        <Bookmark className="mx-auto h-10 w-10 text-[#FF438F]" />
        <h2 className="text-lg font-black">No saved listings yet</h2>
        <p className="text-sm font-medium text-muted-foreground max-w-md mx-auto">
          Bookmark calculators, textbooks, or lab kits while exploring so you can compare and request them later.
        </p>
        <Button asChild variant="yellow">
          <Link href="/explore">
            <Compass className="h-4 w-4" />
            Explore Marketplace
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
      {listings.map((item) => (
        <ListingCard key={item.id} listing={item} isSaved={true} />
      ))}
    </div>
  );
}

export default function SavedPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-3xl font-black tracking-tight">Saved Items</h1>
        <p className="text-sm font-medium text-muted-foreground">
          Your bookmarked campus academic resources.
        </p>
      </div>
      <Suspense fallback={<div className="h-72 animate-pulse rounded-3xl border-2 border-[#151515] bg-card" />}>
        <SavedItemsContent />
      </Suspense>
    </div>
  );
}
