import { Suspense } from "react";
import Link from "next/link";
import { requireCampusUser } from "@/lib/auth";
import { getListingDetail, getPublicProfileData } from "@/lib/data-store";
import { ReportForm } from "@/components/report/report-form";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "Report Content or User",
};

async function ReportContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireCampusUser("/report");
  const params = await searchParams;
  const listingId = typeof params.listing === "string" ? params.listing : null;
  const userId = typeof params.user === "string" ? params.user : null;

  if (!listingId && !userId) {
    return (
      <div className="rounded-2xl border border-border bg-card p-8 text-center space-y-3">
        <p className="font-bold">Select a listing or profile to report</p>
        <p className="text-sm text-muted-foreground">
          Use the Report button on any listing details page or student profile.
        </p>
        <Button asChild variant="outline">
          <Link href="/explore">Explore Listings</Link>
        </Button>
      </div>
    );
  }

  let listingTitle: string | null = null;
  let userName: string | null = null;

  if (listingId) {
    const { listing } = await getListingDetail(listingId);
    listingTitle = listing?.title ?? null;
  }

  if (userId) {
    const { profile } = await getPublicProfileData(userId);
    userName = profile?.full_name ?? null;
  }

  return (
    <ReportForm
      listingId={listingId}
      listingTitle={listingTitle}
      userId={userId}
      userName={userName}
    />
  );
}

export default function ReportPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div className="mx-auto max-w-2xl px-4 sm:px-6 py-8">
      <Suspense fallback={<div className="h-72 animate-pulse rounded-2xl bg-muted" />}>
        <ReportContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
