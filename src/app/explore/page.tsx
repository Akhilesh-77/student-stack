import { Suspense } from "react";
import Link from "next/link";
import {
  Compass,
  FilterX,
  PlusCircle,
  Search,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import {
  getActiveCategories,
  getExploreListings,
  getUserSavedListingIds,
} from "@/lib/queries/marketplace";
import { getCurrentAuthContext } from "@/lib/auth";
import { recordSearchQuery } from "@/lib/data-store";
import { parseNaturalLanguageSearch } from "@/lib/ai/smart-search";
import {
  DEPARTMENTS,
  EXCHANGE_TYPE_META,
  EXCHANGE_TYPES,
  ITEM_CONDITIONS,
  type ExchangeType,
  type ItemCondition,
} from "@/lib/utils";
import { ListingCard } from "@/components/listings/listing-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export const metadata = {
  title: "Explore Resources",
};

const SUGGESTIONS = [
  "Calculator under ₹500",
  "Multimeter available for borrowing",
  "Arduino kit for rent",
  "Second-hand engineering textbooks",
];

async function ExploreResults({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const rawQ = typeof params.q === "string" ? params.q : "";
  const smart = rawQ ? parseNaturalLanguageSearch(rawQ) : null;

  const explicitExchange =
    typeof params.exchange_type === "string" &&
    EXCHANGE_TYPES.includes(params.exchange_type as ExchangeType)
      ? (params.exchange_type as ExchangeType)
      : "";
  const exchangeType = explicitExchange || smart?.exchange_type || "";

  const explicitCategory =
    typeof params.category === "string" ? params.category : "";
  const category = explicitCategory || smart?.category || "";

  const condition =
    typeof params.condition === "string" &&
    ITEM_CONDITIONS.includes(params.condition as ItemCondition)
      ? (params.condition as ItemCondition)
      : "";
  const department = typeof params.department === "string" ? params.department : "";

  const explicitMin =
    typeof params.minPrice === "string" && params.minPrice !== ""
      ? Number(params.minPrice)
      : undefined;
  const minPrice = explicitMin ?? smart?.minPrice;

  const explicitMax =
    typeof params.maxPrice === "string" && params.maxPrice !== ""
      ? Number(params.maxPrice)
      : undefined;
  const maxPrice = explicitMax ?? smart?.maxPrice;

  const availability =
    params.availability === "all" ? "all" : ("available" as const);
  const sort =
    params.sort === "oldest" ||
    params.sort === "price_asc" ||
    params.sort === "price_desc"
      ? params.sort
      : "latest";
  const page =
    typeof params.page === "string" ? Math.max(1, Number(params.page) || 1) : 1;

  const effectiveQ = smart ? smart.cleanQuery : rawQ;

  const authCtx = await getCurrentAuthContext();
  if (authCtx && rawQ.trim().length >= 2) {
    await recordSearchQuery(authCtx.userId, rawQ).catch(() => null);
  }

  const [categories, result] = await Promise.all([
    getActiveCategories(),
    getExploreListings({
      q: effectiveQ,
      exchange_type: exchangeType,
      category,
      condition,
      minPrice,
      maxPrice,
      availability,
      department,
      sort,
      page,
      pageSize: 12,
    }),
  ]);

  const savedIds = new Set(
    authCtx ? await getUserSavedListingIds(authCtx.userId) : []
  );

  const totalPages = Math.max(1, Math.ceil(result.total / result.pageSize));
  const hasFilters = Boolean(
    rawQ ||
      exchangeType ||
      category ||
      condition ||
      department ||
      minPrice !== undefined ||
      maxPrice !== undefined ||
      availability === "all" ||
      sort !== "latest"
  );

  function buildPageHref(nextPage: number) {
    const sp = new URLSearchParams();
    if (rawQ) sp.set("q", rawQ);
    if (explicitExchange) sp.set("exchange_type", explicitExchange);
    if (explicitCategory) sp.set("category", explicitCategory);
    if (condition) sp.set("condition", condition);
    if (department) sp.set("department", department);
    if (explicitMin !== undefined) sp.set("minPrice", String(explicitMin));
    if (explicitMax !== undefined) sp.set("maxPrice", String(explicitMax));
    if (availability === "all") sp.set("availability", "all");
    if (sort !== "latest") sp.set("sort", sort);
    sp.set("page", String(nextPage));
    return `/explore?${sp.toString()}`;
  }

  return (
    <div className="space-y-8">
      {/* Neo-Pop Search & Filter Panel */}
      <form
        action="/explore"
        method="GET"
        className="pop-card rounded-3xl bg-card p-5 space-y-4"
      >
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground" />
            <Input
              name="q"
              defaultValue={rawQ}
              placeholder='Try "Calculator under ₹500" or "Multimeter for borrowing"...'
              className="pl-10"
            />
          </div>
          <Button type="submit" variant="yellow" className="md:w-40">
            <SlidersHorizontal className="h-4 w-4" />
            Smart Filter
          </Button>
          {hasFilters && (
            <Button asChild variant="outline">
              <Link href="/explore">
                <FilterX className="h-4 w-4" />
                Reset
              </Link>
            </Button>
          )}
        </div>

        {/* Smart Suggestions */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-black text-foreground inline-flex items-center gap-1">
            <Sparkles className="h-3.5 w-3.5 text-[#8954F6]" />
            Try:
          </span>
          {SUGGESTIONS.map((s) => (
            <Link
              key={s}
              href={`/explore?q=${encodeURIComponent(s)}`}
              className="rounded-full border-2 border-[#151515] bg-[#FAF7EF] dark:bg-muted px-2.5 py-0.5 text-[11px] font-bold hover:bg-[#FFE500] hover:text-[#151515] transition-colors"
            >
              {s}
            </Link>
          ))}
        </div>

        {smart && smart.detectedTags.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border-2 border-[#151515] bg-[#36DDA5] px-3.5 py-2 text-xs text-[#151515]">
            <span className="font-black inline-flex items-center gap-1">
              <Sparkles className="h-3.5 w-3.5" />
              Smart Filters Applied:
            </span>
            {smart.detectedTags.map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-[#151515] bg-white px-2.5 py-0.5 text-[11px] font-extrabold"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* Six Exchange Mode Pills */}
        <div className="flex flex-wrap gap-2">
          <Link
            href="/explore"
            className={`rounded-full border-2 border-[#151515] px-3.5 py-1 text-xs font-black transition-all ${
              !exchangeType
                ? "bg-[#151515] text-[#FFE500] shadow-[3px_3px_0px_#8954F6]"
                : "bg-card hover:bg-[#FAF7EF]"
            }`}
          >
            All 6 Modes
          </Link>
          {EXCHANGE_TYPES.map((type) => {
            const sp = new URLSearchParams();
            if (effectiveQ) sp.set("q", effectiveQ);
            if (category) sp.set("category", category);
            sp.set("exchange_type", type);
            const meta = EXCHANGE_TYPE_META[type];
            return (
              <Link
                key={type}
                href={`/explore?${sp.toString()}`}
                className={`rounded-full border-2 border-[#151515] px-3.5 py-1 text-xs font-black transition-all ${
                  exchangeType === type
                    ? `${meta.tileClass} shadow-[3px_3px_0px_#151515]`
                    : "bg-card hover:bg-[#FAF7EF] dark:hover:bg-muted"
                }`}
              >
                {meta.label}
              </Link>
            );
          })}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <Select name="exchange_type" defaultValue={exchangeType}>
            <option value="">All Exchange Types</option>
            {EXCHANGE_TYPES.map((type) => (
              <option key={type} value={type}>
                {EXCHANGE_TYPE_META[type].label}
              </option>
            ))}
          </Select>

          <Select name="category" defaultValue={category}>
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.slug}>
                {cat.name}
              </option>
            ))}
          </Select>

          <Select name="condition" defaultValue={condition}>
            <option value="">Any Condition</option>
            {ITEM_CONDITIONS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>

          <Select name="department" defaultValue={department}>
            <option value="">All Departments</option>
            {DEPARTMENTS.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </Select>

          <div className="grid grid-cols-2 gap-2">
            <Input
              name="minPrice"
              type="number"
              min={0}
              defaultValue={minPrice ?? ""}
              placeholder="Min ₹"
            />
            <Input
              name="maxPrice"
              type="number"
              min={0}
              defaultValue={maxPrice ?? ""}
              placeholder="Max ₹"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Select name="availability" defaultValue={availability}>
              <option value="available">Available Only</option>
              <option value="all">Include Completed</option>
            </Select>
            <Select name="sort" defaultValue={sort}>
              <option value="latest">Latest</option>
              <option value="oldest">Oldest</option>
              <option value="price_asc">Lowest Price</option>
              <option value="price_desc">Highest Price</option>
            </Select>
          </div>
        </div>
      </form>

      {/* Results Header */}
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm font-bold text-muted-foreground">
          Showing{" "}
          <strong className="text-foreground">{result.listings.length}</strong> of{" "}
          <strong className="text-foreground">{result.total}</strong> resources
        </p>
        <Button asChild size="sm" variant="mint">
          <Link href="/listings/new">
            <PlusCircle className="h-4 w-4" />
            Post Resource
          </Link>
        </Button>
      </div>

      {/* 2-col Mobile / 4-col Desktop Marketplace Grid */}
      {result.listings.length > 0 ? (
        <div className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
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
          <Compass className="mx-auto h-11 w-11 text-[#8954F6]" />
          <h2 className="text-xl font-black">No matching resources found</h2>
          <p className="mx-auto max-w-md text-sm font-medium text-muted-foreground">
            Try resetting filters, asking StackMate AI in the bottom right corner, or posting a Looking to Buy listing.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            {hasFilters && (
              <Button asChild variant="outline">
                <Link href="/explore">Reset All Filters</Link>
              </Button>
            )}
            <Button asChild variant="yellow">
              <Link href="/listings/new">Post a Listing</Link>
            </Button>
          </div>
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-4">
          <Button
            asChild
            variant="outline"
            size="sm"
            className={page <= 1 ? "pointer-events-none opacity-50" : ""}
          >
            <Link href={buildPageHref(Math.max(1, page - 1))}>Previous</Link>
          </Button>
          <span className="px-3 text-xs font-black text-foreground">
            Page {page} of {totalPages}
          </span>
          <Button
            asChild
            variant="outline"
            size="sm"
            className={page >= totalPages ? "pointer-events-none opacity-50" : ""}
          >
            <Link href={buildPageHref(Math.min(totalPages, page + 1))}>Next</Link>
          </Button>
        </div>
      )}
    </div>
  );
}

export default function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-8 py-6 sm:py-8 space-y-6">
      <div className="space-y-1">
        <h1 className="text-3xl sm:text-4xl font-black tracking-tight">
          Explore Campus Marketplace
        </h1>
        <p className="text-sm font-medium text-muted-foreground">
          Use Smart Natural-Language Search or filter across all six exchange modes.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="h-96 animate-pulse rounded-3xl border-2 border-[#151515] bg-card" />
        }
      >
        <ExploreResults searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
