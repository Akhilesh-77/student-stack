import Link from "next/link";
import {
  Calendar,
  CheckCircle2,
  Edit3,
  Flag,
  GraduationCap,
  Settings,
  ShieldCheck,
  Star,
} from "lucide-react";
import type { Listing, PublicProfile, Review } from "@/types/database";
import { ListingCard } from "@/components/listings/listing-card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface ProfileViewProps {
  profile: PublicProfile;
  verifiedEmail?: string | null;
  isOwnProfile: boolean;
  activeListings: Listing[];
  completedExchangesCount: number;
  reviews: Review[];
  savedIds: Set<string>;
}

export function ProfileView({
  profile,
  verifiedEmail,
  isOwnProfile,
  activeListings,
  completedExchangesCount,
  reviews,
  savedIds,
}: ProfileViewProps) {
  const initials = profile.full_name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const avgRating =
    reviews.length > 0
      ? (
          reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
        ).toFixed(1)
      : null;

  return (
    <div className="space-y-8">
      <Card>
        <CardContent className="p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <Avatar className="h-20 w-20 border-2 border-primary/25">
              <AvatarImage src={profile.avatar_url ?? undefined} alt={profile.full_name} />
              <AvatarFallback className="text-xl">{initials}</AvatarFallback>
            </Avatar>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                  {profile.full_name}
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-mint/15 px-2.5 py-0.5 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                  <ShieldCheck className="h-3.5 w-3.5 text-mint" />
                  Verified RVCE Student
                </span>
              </div>

              {verifiedEmail && (
                <p className="font-mono text-xs text-muted-foreground">
                  {verifiedEmail}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1 font-semibold text-foreground">
                  <GraduationCap className="h-3.5 w-3.5 text-primary" />
                  {profile.department ?? "RVCE"}
                  {profile.academic_year ? ` · Year ${profile.academic_year}` : ""}
                  {profile.semester ? ` · Sem ${profile.semester}` : ""}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" />
                  Joined{" "}
                  {new Date(profile.created_at).toLocaleDateString("en-IN", {
                    month: "short",
                    year: "numeric",
                  })}
                </span>
              </div>

              {profile.bio && (
                <p className="max-w-xl text-sm text-muted-foreground">
                  {profile.bio}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {isOwnProfile ? (
              <>
                <Button asChild variant="outline">
                  <Link href="/profile/edit">
                    <Edit3 className="h-4 w-4" />
                    Edit Profile
                  </Link>
                </Button>
                <Button asChild variant="outline">
                  <Link href="/settings">
                    <Settings className="h-4 w-4" />
                    Settings
                  </Link>
                </Button>
              </>
            ) : (
              <Button asChild variant="outline" size="sm">
                <Link href={`/report?user=${profile.id}`}>
                  <Flag className="h-3.5 w-3.5" />
                  Report User
                </Link>
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Active Listings
              </p>
              <p className="mt-1 font-mono text-2xl font-extrabold">
                {activeListings.length}
              </p>
            </div>
            <Badge variant="outline">Marketplace</Badge>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Completed Exchanges
              </p>
              <p className="mt-1 font-mono text-2xl font-extrabold">
                {completedExchangesCount}
              </p>
            </div>
            <CheckCircle2 className="h-6 w-6 text-mint" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Peer Rating
              </p>
              <p className="mt-1 font-mono text-2xl font-extrabold">
                {avgRating ? `${avgRating} / 5` : "New"}
              </p>
            </div>
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
              <span>({reviews.length})</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Active Listings */}
      <section className="space-y-4">
        <h2 className="text-xl font-extrabold tracking-tight">
          Active Campus Listings ({activeListings.length})
        </h2>
        {activeListings.length > 0 ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {activeListings.map((item) => (
              <ListingCard
                key={item.id}
                listing={item}
                isSaved={savedIds.has(item.id)}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
            No active listings at the moment.
          </div>
        )}
      </section>

      {/* Reviews */}
      <Card>
        <CardHeader>
          <CardTitle>Student Reviews ({reviews.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {reviews.length > 0 ? (
            reviews.map((rev) => (
              <div
                key={rev.id}
                className="border-b border-border/60 pb-4 last:border-0 last:pb-0 space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold">
                    {rev.reviewer?.full_name ?? "RVCE Student"}
                  </p>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star
                        key={idx}
                        className="h-3.5 w-3.5 fill-amber-400 text-amber-400"
                      />
                    ))}
                  </div>
                </div>
                {rev.comment && (
                  <p className="text-sm text-muted-foreground">{rev.comment}</p>
                )}
                <p className="text-[11px] text-muted-foreground">
                  {new Date(rev.created_at).toLocaleDateString("en-IN")}
                </p>
              </div>
            ))
          ) : (
            <p className="text-sm text-muted-foreground">
              No reviews yet. Reviews are unlocked after a verified exchange is marked completed.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
