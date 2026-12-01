import { Suspense } from "react";
import { requireCampusUser } from "@/lib/auth";
import { getPublicProfileData, getSavedListingIds } from "@/lib/data-store";
import { ProfileView } from "@/components/profile/profile-view";

export const metadata = {
  title: "My Profile",
};

async function OwnProfileContent() {
  const ctx = await requireCampusUser("/profile");
  const [data, savedIds] = await Promise.all([
    getPublicProfileData(ctx.userId),
    getSavedListingIds(ctx.userId),
  ]);

  return (
    <ProfileView
      profile={data.profile ?? ctx.profile}
      verifiedEmail={ctx.profile.college_email}
      isOwnProfile={true}
      activeListings={data.activeListings}
      completedExchangesCount={data.completedExchangesCount}
      reviews={data.reviews}
      savedIds={new Set(savedIds)}
    />
  );
}

export default function ProfilePage() {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-muted" />}>
        <OwnProfileContent />
      </Suspense>
    </div>
  );
}
