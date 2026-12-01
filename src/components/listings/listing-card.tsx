import Link from "next/link";
import Image from "next/image";
import { MapPin, Package, ShieldCheck, Sparkles } from "lucide-react";
import {
  cn,
  EXCHANGE_TYPE_META,
  formatListingPrice,
} from "@/lib/utils";
import type { Listing } from "@/types/database";
import { SaveListingButton } from "@/components/listings/save-listing-button";
import { Badge } from "@/components/ui/badge";

export function ListingCard({
  listing,
  isSaved = false,
  showSave = true,
  recommendationReason,
}: {
  listing: Listing;
  isSaved?: boolean;
  showSave?: boolean;
  recommendationReason?: string;
}) {
  const typeMeta = EXCHANGE_TYPE_META[listing.exchange_type];
  const coverImage = listing.images?.[0]?.public_url;
  const priceLabel = formatListingPrice(listing);

  return (
    <article className="group relative flex flex-col rounded-3xl border-[2.5px] border-[#151515] dark:border-[#FAF7EF] bg-card p-3.5 shadow-[6px_6px_0px_#151515] dark:shadow-[6px_6px_0px_#000000] transition-transform duration-150 hover:-translate-x-0.5 hover:-translate-y-1 hover:shadow-[8px_8px_0px_#151515]">
      {/* Framed Image Container (FoodScan POP card style) */}
      <Link
        href={`/listings/${listing.id}`}
        className={cn(
          "relative aspect-[4/3] w-full overflow-hidden rounded-2xl border-2 border-[#151515] dark:border-[#FAF7EF]",
          typeMeta.frameClass
        )}
      >
        {coverImage ? (
          <Image
            src={coverImage}
            alt={listing.title}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-[#151515]">
            <Package className="h-10 w-10" />
            <span className="text-xs font-extrabold">
              {listing.category?.name ?? "Campus Gear"}
            </span>
          </div>
        )}

        <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1">
          <span
            className={cn(
              "inline-flex items-center rounded-full border-2 px-2.5 py-0.5 text-[10px] sm:text-[11px] font-black uppercase tracking-wide shadow-[2px_2px_0px_#151515]",
              typeMeta.badgeClass
            )}
          >
            {typeMeta.shortLabel}
          </span>
        </div>

        {listing.availability_status !== "available" && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#151515]/65">
            <span className="rounded-full border-2 border-[#151515] bg-[#FFE500] px-3 py-1 text-[11px] font-black uppercase tracking-wider text-[#151515]">
              {listing.availability_status}
            </span>
          </div>
        )}
      </Link>

      {showSave && (
        <div className="absolute right-5 top-5 z-10">
          <SaveListingButton listingId={listing.id} initialSaved={isSaved} />
        </div>
      )}

      {/* Card Body */}
      <div className="flex flex-1 flex-col justify-between pt-3.5 space-y-3">
        <div className="space-y-1.5">
          {recommendationReason && (
            <div className="inline-flex items-center gap-1 rounded-full border border-[#151515] bg-[#FFE500] px-2.5 py-0.5 text-[10px] font-black text-[#151515]">
              <Sparkles className="h-3 w-3" />
              <span className="truncate max-w-[190px]">{recommendationReason}</span>
            </div>
          )}

          <p className="text-[11px] font-bold text-muted-foreground truncate">
            {listing.owner?.full_name ?? "RVCE Student"} ·{" "}
            {listing.category?.name ?? "Resource"}
          </p>

          <Link href={`/listings/${listing.id}`}>
            <h3 className="line-clamp-2 text-sm sm:text-base font-black leading-snug text-foreground group-hover:underline">
              {listing.title}
            </h3>
          </Link>

          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            <Badge variant="outline" className="text-[10px] sm:text-[11px]">
              {listing.condition}
            </Badge>
            {listing.department && (
              <Badge variant="cyan" className="text-[10px] sm:text-[11px]">
                {listing.department}
              </Badge>
            )}
          </div>
        </div>

        <div className="pt-2.5 border-t-2 border-border/20 flex items-end justify-between gap-2">
          <div className="min-w-0">
            <p className="font-mono text-lg sm:text-xl font-black text-foreground">
              {priceLabel}
            </p>
            <p className="flex items-center gap-1 text-[11px] font-semibold text-muted-foreground truncate max-w-[140px]">
              <MapPin className="h-3 w-3 shrink-0 text-[#FF438F]" />
              {listing.preferred_location}
            </p>
          </div>

          <span className="inline-flex items-center gap-1 rounded-full border-2 border-[#151515] bg-[#FAF7EF] dark:bg-muted px-2 py-0.5 text-[10px] font-extrabold text-foreground shrink-0">
            <ShieldCheck className="h-3 w-3 text-[#36DDA5]" />
            RVCE
          </span>
        </div>
      </div>
    </article>
  );
}
