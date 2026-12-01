import { Suspense } from "react";
import { requireOnboardedUser } from "@/lib/auth";
import { EditProfileForm } from "@/components/profile/edit-profile-form";

export const metadata = {
  title: "Edit Profile",
};

async function EditProfileGate() {
  const ctx = await requireOnboardedUser("/profile/edit");
  return <EditProfileForm profile={ctx.profile} />;
}

export default function EditProfilePage() {
  return (
    <div className="mx-auto max-w-2xl px-4 sm:px-6 py-8 space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Edit Profile</h1>
        <p className="text-sm text-muted-foreground">
          Update your department, semester, bio, contact preference, or profile photo.
        </p>
      </div>

      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-muted" />}>
        <EditProfileGate />
      </Suspense>
    </div>
  );
}
