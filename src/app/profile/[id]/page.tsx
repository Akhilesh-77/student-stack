import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getCurrentAuthContext } from "@/lib/auth";
import { getPublicProfileData, getSavedListingIds } from "@/lib/data-store";
import { ProfileView } from "@/components/profile/profile-view";

async function PublicProfileContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [authCtx, data] = await Promise.all([
    getCurrentAuthContext(),
    getPublicProfileData(id),
  ]);

  if (!data.profile) {
    notFound();
  }

  const savedIds = authCtx ? await getSavedListingIds(authCtx.userId) : [];
  const isOwn = authCtx?.userId === id;

  return (
    <ProfileView
      profile={data.profile}
      verifiedEmail={isOwn ? authCtx?.email : null}
      isOwnProfile={isOwn}
      activeListings={data.activeListings}
      completedExchangesCount={data.completedExchangesCount}
      reviews={data.reviews}
      savedIds={new Set(savedIds)}
    />
  );
}

export default function PublicProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-muted" />}>
        <PublicProfileContent params={params} />
      </Suspense>
    </div>
  );
}
