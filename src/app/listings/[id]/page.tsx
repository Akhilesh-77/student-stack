import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  Eye,
  Flag,
  Layers,
  MapPin,
  ShieldCheck,
  Star,
} from "lucide-react";
import {
  getListingById,
  getUserSavedListingIds,
} from "@/lib/queries/marketplace";
import { getCurrentAuthContext } from "@/lib/auth";
import {
  EXCHANGE_TYPE_META,
  formatListingPrice,
  formatRelativeTime,
} from "@/lib/utils";
import { ListingGallery } from "@/components/listings/listing-gallery";
import { SaveListingButton } from "@/components/listings/save-listing-button";
import { RequestExchangeControls } from "@/components/requests/request-exchange-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

async function ListingDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const authCtx = await getCurrentAuthContext();
  const { listing, ownerRating } = await getListingById(id, authCtx?.userId);

  if (!listing) {
    notFound();
  }

  const savedIds = authCtx
    ? await getUserSavedListingIds(authCtx.userId)
    : [];
  const isSaved = savedIds.includes(listing.id);
  const isOwner = authCtx?.userId === listing.owner_id;

  const typeMeta = EXCHANGE_TYPE_META[listing.exchange_type];
  const priceText = formatListingPrice(listing);
  const ownerName = listing.owner?.full_name ?? "RVCE Student";
  const ownerInitials = ownerName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/explore"
          className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#151515] bg-card px-4 py-2 text-xs font-black shadow-[3px_3px_0px_#151515] hover:bg-[#FFE500] hover:text-[#151515] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Explore
        </Link>

        <div className="flex items-center gap-2">
          <SaveListingButton listingId={listing.id} initialSaved={isSaved} />
          {authCtx && !isOwner && (
            <Link
              href={`/report?listing=${listing.id}`}
              className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#151515] bg-card px-3.5 py-2 text-xs font-extrabold shadow-[3px_3px_0px_#151515] hover:bg-[#FF438F] hover:text-white transition-colors"
            >
              <Flag className="h-3.5 w-3.5" />
              Report
            </Link>
          )}
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-6">
          <ListingGallery images={listing.images ?? []} title={listing.title} />

          <Card>
            <CardContent className="p-6 space-y-4">
              <h2 className="text-lg font-black">Description</h2>
              <p className="whitespace-pre-line text-sm font-medium leading-relaxed text-muted-foreground">
                {listing.description}
              </p>

              {listing.exchange_wishlist && (
                <div className="rounded-2xl border-2 border-[#151515] bg-[#FF438F]/15 p-4">
                  <p className="text-xs font-black uppercase tracking-wider text-[#FF438F]">
                    Looking to Exchange For
                  </p>
                  <p className="mt-1 text-sm font-bold">
                    {listing.exchange_wishlist}
                  </p>
                </div>
              )}

              {listing.additional_instructions && (
                <div className="rounded-2xl border-2 border-[#151515] bg-[#FAF7EF] dark:bg-muted p-4">
                  <p className="text-xs font-black uppercase tracking-wider text-muted-foreground">
                    Pickup &amp; Additional Instructions
                  </p>
                  <p className="mt-1 text-sm font-semibold">
                    {listing.additional_instructions}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-5 space-y-5">
          <Card>
            <CardContent className="p-6 space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center rounded-full border-2 px-3 py-1 text-xs font-black ${typeMeta.badgeClass}`}
                >
                  {typeMeta.label}
                </span>
                <Badge variant="outline">{listing.condition}</Badge>
                <Badge
                  variant={
                    listing.availability_status === "available"
                      ? "mint"
                      : "secondary"
                  }
                >
                  {listing.availability_status}
                </Badge>
              </div>

              <div>
                <p className="text-xs font-black uppercase tracking-wider text-[#8954F6]">
                  {listing.category?.name}
                  {listing.subcategory ? ` · ${listing.subcategory}` : ""}
                </p>
                <h1 className="mt-1 text-2xl sm:text-3xl font-black tracking-tight">
                  {listing.title}
                </h1>
                <div className="mt-3 inline-block rounded-2xl border-2 border-[#151515] bg-[#FFE500] px-4 py-1.5 font-mono text-2xl sm:text-3xl font-black text-[#151515] shadow-[3px_3px_0px_#151515]">
                  {priceText}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 rounded-2xl border-2 border-[#151515] bg-[#FAF7EF] dark:bg-muted p-4 text-xs">
                <div className="space-y-1">
                  <span className="text-muted-foreground font-bold flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-[#FF438F]" /> Meetup
                  </span>
                  <p className="font-extrabold text-foreground">
                    {listing.preferred_location}
                  </p>
                </div>
                <div className="space-y-1">
                  <span className="text-muted-foreground font-bold flex items-center gap-1">
                    <Layers className="h-3.5 w-3.5 text-[#8954F6]" /> Quantity
                  </span>
                  <p className="font-extrabold text-foreground">
                    {listing.quantity} available
                  </p>
                </div>
                <div className="space-y-1">
                  <span className="text-muted-foreground font-bold flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-[#20C5DC]" /> Listed
                  </span>
                  <p className="font-extrabold text-foreground">
                    {formatRelativeTime(listing.created_at)}
                  </p>
                </div>
                <div className="space-y-1">
                  <span className="text-muted-foreground font-bold flex items-center gap-1">
                    <Eye className="h-3.5 w-3.5 text-[#36DDA5]" /> Views
                  </span>
                  <p className="font-extrabold text-foreground">
                    {listing.views_count}
                  </p>
                </div>
              </div>

              <RequestExchangeControls
                listingId={listing.id}
                listingTitle={listing.title}
                exchangeType={listing.exchange_type}
                defaultPrice={listing.rental_price ?? listing.price}
                isOwner={isOwner}
                isAuthenticated={Boolean(authCtx)}
                isAvailable={listing.availability_status === "available"}
              />
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-black uppercase tracking-wider text-muted-foreground">
                  Campus Member
                </p>
                <span className="inline-flex items-center gap-1 rounded-full border-2 border-[#151515] bg-[#36DDA5] px-2.5 py-0.5 text-[11px] font-black text-[#151515]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Verified RVCE Student
                </span>
              </div>

              <Link
                href={`/profile/${listing.owner_id}`}
                className="flex items-center gap-3.5 group"
              >
                <Avatar className="h-12 w-12 border-2 border-[#151515]">
                  <AvatarImage
                    src={listing.owner?.avatar_url ?? undefined}
                    alt={ownerName}
                  />
                  <AvatarFallback className="bg-[#FFE500] text-[#151515] font-black">
                    {ownerInitials}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="font-black group-hover:underline truncate">
                    {ownerName}
                  </p>
                  <p className="text-xs font-semibold text-muted-foreground">
                    {listing.owner?.department ?? "RVCE"}
                    {listing.owner?.academic_year
                      ? ` · Year ${listing.owner.academic_year}`
                      : ""}
                    {listing.owner?.semester
                      ? ` · Sem ${listing.owner.semester}`
                      : ""}
                  </p>
                  <div className="mt-1 flex items-center gap-1 text-xs font-extrabold">
                    <Star className="h-3.5 w-3.5 fill-[#FFE500] text-[#151515]" />
                    {ownerRating.average !== null ? (
                      <span>
                        {ownerRating.average} ({ownerRating.count} reviews)
                      </span>
                    ) : (
                      <span className="text-muted-foreground font-semibold">
                        No reviews yet
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function ListingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-8 py-8">
      <Suspense fallback={<div className="h-[520px] animate-pulse rounded-3xl border-2 border-[#151515] bg-card" />}>
        <ListingDetailContent params={params} />
      </Suspense>
    </div>
  );
}
