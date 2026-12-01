import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, PlusCircle } from "lucide-react";
import {
  getActiveCategories,
  getExploreListings,
  getUserSavedListingIds,
} from "@/lib/queries/marketplace";
import { getCurrentAuthContext } from "@/lib/auth";
import { CategoryIcon } from "@/components/listings/category-icon";
import { ListingCard } from "@/components/listings/listing-card";
import { Button } from "@/components/ui/button";

async function CategoryDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const categories = await getActiveCategories();
  const category = categories.find((c) => c.slug === slug);

  if (!category) {
    notFound();
  }

  const [result, authCtx] = await Promise.all([
    getExploreListings({ category: slug, pageSize: 24 }),
    getCurrentAuthContext(),
  ]);

  const savedIds = new Set(
    authCtx ? await getUserSavedListingIds(authCtx.userId) : []
  );

  return (
    <div className="space-y-8">
      <div className="pop-card rounded-3xl bg-[#FFE500] p-6 sm:p-8 text-[#151515] flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-2 border-[#151515] bg-white shadow-[4px_4px_0px_#151515]">
            <CategoryIcon name={category.icon_name} className="h-7 w-7" />
          </div>
          <div className="space-y-1">
            <Link
              href="/categories"
              className="inline-flex items-center gap-1 text-xs font-extrabold hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              All Categories
            </Link>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              {category.name}
            </h1>
            <p className="text-sm font-bold text-[#151515]/85 max-w-2xl">
              {category.description}
            </p>
          </div>
        </div>

        <Button asChild variant="default">
          <Link href="/listings/new">
            <PlusCircle className="h-4 w-4" />
            List in {category.name}
          </Link>
        </Button>
      </div>

      {result.listings.length > 0 ? (
        <div className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
          {result.listings.map((item) => (
            <ListingCard
              key={item.id}
              listing={item}
              isSaved={savedIds.has(item.id)}
            />
          ))}
        </div>
      ) : (
        <div className="pop-card rounded-3xl bg-card p-12 text-center space-y-3">
          <p className="text-base font-black">No items in {category.name} yet</p>
          <p className="text-sm font-medium text-muted-foreground">
            Have something in this category gathering dust? Share it with campus peers.
          </p>
          <Button asChild variant="yellow">
            <Link href="/listings/new">Create Listing</Link>
          </Button>
        </div>
      )}
    </div>
  );
}

export default function CategorySlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-8 py-8">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl border-2 border-[#151515] bg-card" />}>
        <CategoryDetailContent params={params} />
      </Suspense>
    </div>
  );
}
