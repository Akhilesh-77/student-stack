import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { requireOnboardedUser } from "@/lib/auth";
import {
  getActiveCategories,
  getListingById,
} from "@/lib/queries/marketplace";
import { ListingForm } from "@/components/listings/listing-form";

export const metadata = {
  title: "Edit Listing",
};

async function EditListingContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ctx = await requireOnboardedUser(`/listings/${id}/edit`);
  const [{ listing }, categories] = await Promise.all([
    getListingById(id),
    getActiveCategories(),
  ]);

  if (!listing) {
    notFound();
  }
  if (listing.owner_id !== ctx.userId) {
    redirect(`/listings/${id}`);
  }

  return <ListingForm categories={categories} listing={listing} />;
}

export default function EditListingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8 space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Edit Listing</h1>
        <p className="text-sm text-muted-foreground">
          Update pricing, availability status, campus meetup location, or photos.
        </p>
      </div>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-muted" />}>
        <EditListingContent params={params} />
      </Suspense>
    </div>
  );
}
