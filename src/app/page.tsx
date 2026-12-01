import { Suspense } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Compass,
  Gift,
  HandHelping,
  Leaf,
  PlusCircle,
  Repeat,
  Search,
  ShoppingBag,
  Sparkles,
  Tag,
  Timer,
  Zap,
} from "lucide-react";
import {
  getHomepageData,
  getSmartRecommendations,
  getUserSavedListingIds,
} from "@/lib/queries/marketplace";
import { getCurrentAuthContext } from "@/lib/auth";
import type { Listing } from "@/types/database";
import { ListingCard } from "@/components/listings/listing-card";
import { Button } from "@/components/ui/button";

function SectionGrid({
  title,
  subtitle,
  href,
  listings,
  savedIds,
  reasonsMap,
}: {
  title: string;
  subtitle: string;
  href: string;
  listings: Listing[];
  savedIds: Set<string>;
  reasonsMap?: Map<string, string>;
}) {
  return (
    <section className="space-y-4">
      <div className="flex items-end justify-between gap-2">
        <div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-foreground">
            {title}
          </h2>
          <p className="text-xs sm:text-sm font-medium text-muted-foreground">
            {subtitle}
          </p>
        </div>
        <Link
          href={href}
          className="inline-flex items-center gap-1 text-xs sm:text-sm font-black text-foreground underline underline-offset-4 hover:text-[#8954F6] shrink-0"
        >
          View all <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {listings.length > 0 ? (
        <div className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
          {listings.map((item) => (
            <ListingCard
              key={item.id}
              listing={item}
              isSaved={savedIds.has(item.id)}
              recommendationReason={reasonsMap?.get(item.id)}
            />
          ))}
        </div>
      ) : (
        <div className="pop-card-sm rounded-3xl bg-card p-8 text-center space-y-3">
          <p className="text-sm font-extrabold">No items in this section yet</p>
          <Button asChild size="sm" variant="yellow">
            <Link href="/listings/new">List an Item</Link>
          </Button>
        </div>
      )}
    </section>
  );
}

async function HomepageDynamic() {
  const [data, authCtx] = await Promise.all([
    getHomepageData(),
    getCurrentAuthContext(),
  ]);

  const savedIds = new Set(
    authCtx ? await getUserSavedListingIds(authCtx.userId) : []
  );

  let recommendedListings: Listing[] = [];
  const reasonsMap = new Map<string, string>();
  if (authCtx) {
    const recs = await getSmartRecommendations(
      authCtx.userId,
      authCtx.profile.department,
      4
    );
    recommendedListings = recs.map((r) => {
      reasonsMap.set(r.listing.id, r.reason);
      return r.listing;
    });
  } else {
    recommendedListings = [...data.borrow, ...data.donated, ...data.recent]
      .filter((v, i, arr) => arr.findIndex((x) => x.id === v.id) === i)
      .slice(0, 4);
    for (const item of recommendedListings) {
      reasonsMap.set(
        item.id,
        item.exchange_type === "BORROW" || item.exchange_type === "DONATE"
          ? "Zero-cost campus pick"
          : "Popular across RVCE"
      );
    }
  }

  const maxMetric = Math.max(
    1,
    data.metrics.active_listings,
    data.metrics.completed_exchanges,
    data.metrics.items_reused,
    5
  );

  const impactBars = [
    {
      label: "Resources Reused",
      value: data.metrics.items_reused,
      color: "bg-[#FFE500]",
    },
    {
      label: "Items Donated",
      value: data.metrics.items_donated,
      color: "bg-[#FF438F]",
    },
    {
      label: "Rented / Borrowed",
      value: data.metrics.items_rented_or_borrowed,
      color: "bg-[#36DDA5]",
    },
    {
      label: "Electronics Recirculated",
      value: data.metrics.electronic_items_recirculated,
      color: "bg-[#8954F6]",
    },
  ];

  return (
    <div className="space-y-10">
      {/* Top Greeting Bar (FoodScan POP style) */}
      <div className="flex items-center gap-3.5">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-[#151515] bg-[#FFE500] text-[#151515] shadow-[4px_4px_0px_#151515]">
          <Zap className="h-6 w-6 fill-current" />
        </div>
        <div>
          <p className="text-xs font-bold text-muted-foreground">
            RVCE Campus Resource Exchange · Share More. Waste Less.
          </p>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
            {authCtx
              ? `Hey there, ${authCtx.profile.full_name.split(" ")[0]}!`
              : "Hey RVCE Campus!"}
          </h2>
        </div>
      </div>

      {/* Hero Bento Grid (Yellow Hero Left + Search & Colorful Shortcuts Right) */}
      <div className="grid gap-5 lg:grid-cols-12 items-stretch">
        {/* Large Bright Yellow Hero Card */}
        <div className="lg:col-span-7 pop-card rounded-3xl bg-[#FFE500] p-6 sm:p-9 text-[#151515] flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#151515] bg-white px-3 py-1 text-xs font-black">
              <Sparkles className="h-3.5 w-3.5 text-[#FF438F]" />
              SDG 12 · Peer Resource Exchange
            </span>
            <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-[1.04]">
              Your Campus.
              <br />
              Your Resources.
            </h1>
            <p className="max-w-md text-sm sm:text-base font-bold text-[#151515]/85 leading-relaxed">
              Find what you need. Share what you don&apos;t. Buy, sell, rent, borrow, swap, or donate textbooks, calculators, and lab kits across campus.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button asChild size="lg" variant="default">
              <Link href="/explore">
                <Compass className="h-4 w-4" />
                Explore Marketplace
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="bg-white text-[#151515]">
              <Link href="/listings/new">
                <PlusCircle className="h-4 w-4" />
                List an Item
              </Link>
            </Button>
          </div>
        </div>

        {/* Right Column: Search Card + 6 Colorful Exchange Shortcuts */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          <div className="pop-card rounded-3xl bg-card p-5 space-y-3">
            <p className="text-base font-black tracking-tight">
              Search Resources
            </p>
            <form action="/explore" method="GET" className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground" />
                <input
                  type="search"
                  name="q"
                  placeholder='Try "Calculator under ₹500"...'
                  className="h-11 w-full rounded-2xl border-2 border-[#151515] dark:border-[#FAF7EF] bg-[#FAF7EF] dark:bg-muted pl-10 pr-3 text-sm font-bold text-foreground focus:outline-none focus:bg-white"
                />
              </div>
              <Button type="submit" variant="yellow" className="px-4 shrink-0">
                Go
              </Button>
            </form>
            <div className="flex flex-wrap gap-1.5">
              {["Multimeter for borrow", "Arduino rent", "Textbooks"].map((hint) => (
                <Link
                  key={hint}
                  href={`/explore?q=${encodeURIComponent(hint)}`}
                  className="rounded-full border border-[#151515] bg-[#FAF7EF] dark:bg-muted px-2.5 py-0.5 text-[11px] font-bold hover:bg-[#FFE500] hover:text-[#151515] transition-colors"
                >
                  {hint}
                </Link>
              ))}
            </div>
          </div>

          {/* Colorful Shortcut Cards for Buy, Sell, Rent, Borrow, Exchange, Donate */}
          <div className="grid grid-cols-3 gap-3 flex-1">
            {[
              {
                label: "Buy",
                sub: "Needed",
                type: "BUY",
                icon: ShoppingBag,
                bg: "bg-[#20C5DC] text-[#151515]",
              },
              {
                label: "Sell",
                sub: "Pre-owned",
                type: "SELL",
                icon: Tag,
                bg: "bg-[#FFE500] text-[#151515]",
              },
              {
                label: "Rent",
                sub: "Weekly",
                type: "RENT",
                icon: Timer,
                bg: "bg-[#8954F6] text-white",
              },
              {
                label: "Borrow",
                sub: "Free loan",
                type: "BORROW",
                icon: HandHelping,
                bg: "bg-[#36DDA5] text-[#151515]",
              },
              {
                label: "Exchange",
                sub: "1v1 Swap",
                type: "EXCHANGE",
                icon: Repeat,
                bg: "bg-[#FF438F] text-white",
              },
              {
                label: "Donate",
                sub: "Giveaway",
                type: "DONATE",
                icon: Gift,
                bg: "bg-card text-foreground",
              },
            ].map((tile) => (
              <Link
                key={tile.type}
                href={`/explore?exchange_type=${tile.type}`}
                className={`pop-card-sm rounded-2xl ${tile.bg} p-3 flex flex-col justify-between gap-2 transition-transform hover:-translate-y-0.5`}
              >
                <tile.icon className="h-5 w-5" />
                <div>
                  <p className="text-sm font-black leading-tight">{tile.label}</p>
                  <p className="text-[10px] font-bold opacity-85">{tile.sub}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Sustainability Impact Overview Card (Screenshot 2 bar style) */}
      <section className="pop-card rounded-3xl bg-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-black tracking-tight flex items-center gap-2">
              <Leaf className="h-5 w-5 text-[#36DDA5]" />
              Sustainability Impact Overview
            </h2>
            <p className="text-xs font-semibold text-muted-foreground">
              Every resource reused is an opportunity to reduce unnecessary consumption and waste · Live DB activity
            </p>
          </div>
          <Link
            href="/impact"
            className="text-xs sm:text-sm font-black text-[#8954F6] underline underline-offset-4"
          >
            View full impact →
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {impactBars.map((bar) => {
            const pct = Math.min(100, Math.max(12, Math.round((bar.value / maxMetric) * 100)));
            return (
              <div key={bar.label} className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-extrabold text-foreground">
                    {bar.label}
                  </span>
                  <span className="font-mono text-sm font-black">
                    {bar.value}
                  </span>
                </div>
                <div className="h-4 w-full overflow-hidden rounded-full border-2 border-[#151515] bg-[#FAF7EF] dark:bg-muted">
                  <div
                    className={`h-full ${bar.color} border-r-2 border-[#151515]`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <SectionGrid
        title="Recently Added"
        subtitle="Fresh calculators, electronics, and books posted on campus."
        href="/explore?sort=latest"
        listings={data.recent.slice(0, 4)}
        savedIds={savedIds}
      />

      <SectionGrid
        title="Popular on Campus"
        subtitle="Most viewed academic resources right now."
        href="/explore"
        listings={data.popular}
        savedIds={savedIds}
      />

      <SectionGrid
        title="Free to Borrow"
        subtitle="Need lab gear or instruments for a couple of weeks? Borrow free."
        href="/explore?exchange_type=BORROW"
        listings={data.borrow}
        savedIds={savedIds}
      />

      <SectionGrid
        title="Recommended for You"
        subtitle="Smart picks matched to campus needs and saving behavior."
        href="/explore"
        listings={recommendedListings}
        savedIds={savedIds}
        reasonsMap={reasonsMap}
      />
    </div>
  );
}

export default function HomePage() {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-8 py-6 sm:py-8">
      <Suspense
        fallback={
          <div className="space-y-6">
            <div className="h-64 animate-pulse rounded-3xl border-2 border-[#151515] bg-[#FFE500]/40" />
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="h-64 animate-pulse rounded-3xl border-2 border-[#151515] bg-card"
                />
              ))}
            </div>
          </div>
        }
      >
        <HomepageDynamic />
      </Suspense>
    </div>
  );
}
