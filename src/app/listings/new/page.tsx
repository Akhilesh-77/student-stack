import { Suspense } from "react";
import { requireOnboardedUser } from "@/lib/auth";
import { getActiveCategories } from "@/lib/queries/marketplace";
import { ListingForm } from "@/components/listings/listing-form";

export const metadata = {
  title: "List an Academic Resource",
};

async function CreateListingContent() {
  await requireOnboardedUser("/listings/new");
  const categories = await getActiveCategories();

  if (categories.length === 0) {
    return (
      <div className="rounded-2xl border border-amber-300 bg-amber-50 p-6 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
        Categories are not seeded yet. Run <code className="font-mono">supabase/seed.sql</code> in Supabase SQL Editor first.
      </div>
    );
  }

  return <ListingForm categories={categories} />;
}

export default function NewListingPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8 space-y-6">
      <div className="space-y-1">
        <h1 className="text-3xl font-extrabold tracking-tight">
          List a Campus Resource
        </h1>
        <p className="text-sm text-muted-foreground">
          Sell, rent, lend, swap, donate, or post a request for academic tools and textbooks.
        </p>
      </div>

      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-muted" />}>
        <CreateListingContent />
      </Suspense>
    </div>
  );
}
