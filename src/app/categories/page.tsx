import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getActiveCategories, getExploreListings } from "@/lib/queries/marketplace";
import { CategoryIcon } from "@/components/listings/category-icon";
import { Card, CardContent } from "@/components/ui/card";

export const metadata = {
  title: "Categories",
};

const POP_ACCENTS = [
  "bg-[#FFE500] text-[#151515]",
  "bg-[#36DDA5] text-[#151515]",
  "bg-[#FF438F] text-white",
  "bg-[#20C5DC] text-[#151515]",
  "bg-[#8954F6] text-white",
];

async function CategoriesGrid() {
  const [categories, allRes] = await Promise.all([
    getActiveCategories(),
    getExploreListings({ pageSize: 200 }),
  ]);

  const counts = new Map<string, number>();
  for (const item of allRes.listings) {
    counts.set(item.category_id, (counts.get(item.category_id) ?? 0) + 1);
  }

  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {categories.map((cat, idx) => {
        const activeCount = counts.get(cat.id) ?? 0;
        const accent = POP_ACCENTS[idx % POP_ACCENTS.length];
        return (
          <Link key={cat.id} href={`/categories/${cat.slug}`} className="group">
            <Card className="h-full transition-transform group-hover:-translate-y-1">
              <CardContent className="p-6 flex flex-col justify-between h-full space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-[#151515] shadow-[3px_3px_0px_#151515] ${accent}`}
                    >
                      <CategoryIcon name={cat.icon_name} className="h-6 w-6" />
                    </div>
                    <span className="rounded-full border-2 border-[#151515] bg-[#FAF7EF] dark:bg-muted px-3 py-1 text-xs font-black text-foreground">
                      {activeCount} active
                    </span>
                  </div>
                  <div>
                    <h2 className="text-lg font-black tracking-tight group-hover:underline">
                      {cat.name}
                    </h2>
                    <p className="mt-1 text-sm font-medium text-muted-foreground line-clamp-2">
                      {cat.description}
                    </p>
                  </div>
                </div>

                <div className="inline-flex items-center gap-1 text-xs font-black text-foreground">
                  Browse {cat.name} <ArrowRight className="h-3.5 w-3.5" />
                </div>
              </CardContent>
            </Card>
          </Link>
        );
      })}
    </div>
  );
}

export default function CategoriesPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-8 py-8 space-y-6">
      <div className="space-y-1">
        <h1 className="text-3xl sm:text-4xl font-black tracking-tight">
          Resource Categories
        </h1>
        <p className="text-sm font-medium text-muted-foreground">
          Discover calculators, electronics, lab gear, and study materials organized by discipline.
        </p>
      </div>
      <Suspense
        fallback={
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-44 animate-pulse rounded-3xl border-2 border-[#151515] bg-card" />
            ))}
          </div>
        }
      >
        <CategoriesGrid />
      </Suspense>
    </div>
  );
}
