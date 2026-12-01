import { Suspense } from "react";
import Link from "next/link";
import {
  Activity,
  Bell,
  Bookmark,
  CheckCircle2,
  Clock,
  Inbox,
  MessageSquare,
  Package,
  PlusCircle,
  Send,
  Sparkles,
  TrendingUp,
  Zap,
} from "lucide-react";
import { requireCampusUser } from "@/lib/auth";
import {
  getHomepageSections,
  getRecommendedListings,
  getSavedListingIds,
  listCategories,
  listNotifications,
  listSavedListings,
  listUserConversations,
  listUserListings,
  listUserRequests,
} from "@/lib/data-store";
import { formatListingPrice, formatRelativeTime } from "@/lib/utils";
import { ListingCard } from "@/components/listings/listing-card";
import { CategoryIcon } from "@/components/listings/category-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const metadata = {
  title: "Student Dashboard",
};

async function DashboardContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [ctx, params] = await Promise.all([
    requireCampusUser("/dashboard"),
    searchParams,
  ]);
  const adminBlocked = params.error === "admin_only";

  const [
    myListingsData,
    sentData,
    receivedData,
    savedListings,
    savedIdsArr,
    notifications,
    convData,
    homeSections,
    recommended,
    categories,
  ] = await Promise.all([
    listUserListings(ctx.userId),
    listUserRequests(ctx.userId, "sent"),
    listUserRequests(ctx.userId, "received"),
    listSavedListings(ctx.userId),
    getSavedListingIds(ctx.userId),
    listNotifications(ctx.userId),
    listUserConversations(ctx.userId),
    getHomepageSections(),
    getRecommendedListings(ctx.userId, ctx.profile.department, 4),
    listCategories(false),
  ]);

  const savedIds = new Set(savedIdsArr);
  const myListings = myListingsData.listings;
  const sentRequests = sentData.requests;
  const receivedRequests = receivedData.requests;
  const allRequests = [...sentRequests, ...receivedRequests];

  const exchangeHistory = allRequests.filter(
    (r) => r.status === "completed" || r.status === "cancelled" || r.status === "rejected"
  );

  const stats = [
    { label: "My Listings", value: myListings.length, icon: Package, bg: "bg-[#FFE500] text-[#151515]" },
    {
      label: "Active Items",
      value: myListings.filter((l) => l.availability_status === "available").length,
      icon: CheckCircle2,
      bg: "bg-[#36DDA5] text-[#151515]",
    },
    {
      label: "Pending Requests",
      value: allRequests.filter((r) => r.status === "pending").length,
      icon: Clock,
      bg: "bg-[#FF438F] text-white",
    },
    {
      label: "Unread Messages",
      value: convData.unreadTotal,
      icon: MessageSquare,
      bg: "bg-[#20C5DC] text-[#151515]",
    },
    {
      label: "Completed",
      value: allRequests.filter((r) => r.status === "completed").length,
      icon: Activity,
      bg: "bg-[#8954F6] text-white",
    },
  ];

  return (
    <div className="space-y-9">
      {adminBlocked && (
        <div
          role="alert"
          className="rounded-2xl border-2 border-[#151515] bg-[#FF438F] px-4 py-3 text-sm font-extrabold text-white shadow-[4px_4px_0px_#151515]"
        >
          Access denied: Student accounts cannot access Administrator routes or moderation controls.
        </div>
      )}

      {/* Bright Yellow Welcome Hero */}
      <section className="pop-card rounded-3xl bg-[#FFE500] p-6 sm:p-8 text-[#151515]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#151515] bg-white px-3 py-1 text-xs font-black">
              <Zap className="h-3.5 w-3.5 fill-current text-[#FF438F]" />
              {ctx.profile.department ?? "RVCE"} · Semester {ctx.profile.semester ?? "-"} ·{" "}
              {ctx.isAdmin ? "ADMIN" : "STUDENT"}
            </div>
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight">
              Welcome back, {ctx.profile.full_name}!
            </h1>
            <p className="text-sm font-bold text-[#151515]/85 max-w-xl">
              Manage your campus listings, track borrow/rent requests, message peers, and explore AI-matched resources.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg" variant="default">
              <Link href="/listings/new">
                <PlusCircle className="h-4 w-4" />
                List Resource
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="bg-white text-[#151515]">
              <Link href="/explore">Explore Catalog</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Colorful Stats Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {stats.map((s) => (
          <div
            key={s.label}
            className={`pop-card-sm rounded-2xl ${s.bg} p-4 flex items-center justify-between`}
          >
            <div>
              <p className="text-xs font-extrabold opacity-90">{s.label}</p>
              <p className="mt-1 font-mono text-2xl font-black">{s.value}</p>
            </div>
            <s.icon className="h-6 w-6 shrink-0" />
          </div>
        ))}
      </div>

      {/* Smart Recommendations */}
      {recommended.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-2xl font-black tracking-tight flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-[#8954F6]" />
                Recommended for You
              </h2>
              <p className="text-xs sm:text-sm font-medium text-muted-foreground">
                Curated from your branch, saved items, and recent search activity.
              </p>
            </div>
            <Link
              href="/explore"
              className="text-xs sm:text-sm font-black underline underline-offset-4"
            >
              See all →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
            {recommended.map(({ listing, reason }) => (
              <ListingCard
                key={listing.id}
                listing={listing}
                isSaved={savedIds.has(listing.id)}
                recommendationReason={reason}
              />
            ))}
          </div>
        </section>
      )}

      {/* Workspace Tabs */}
      <Tabs defaultValue="listings">
        <TabsList>
          <TabsTrigger value="listings">
            My Listings ({myListings.length})
          </TabsTrigger>
          <TabsTrigger value="received">
            Received ({receivedRequests.length})
          </TabsTrigger>
          <TabsTrigger value="sent">
            My Requests ({sentRequests.length})
          </TabsTrigger>
          <TabsTrigger value="saved">
            Saved ({savedListings.length})
          </TabsTrigger>
          <TabsTrigger value="messages">
            Messages ({convData.conversations.length})
          </TabsTrigger>
          <TabsTrigger value="notifications">
            Alerts ({notifications.length})
          </TabsTrigger>
          <TabsTrigger value="history">
            History ({exchangeHistory.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="listings" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black">Your Listed Resources</h2>
            <Link
              href="/my-listings"
              className="text-xs font-black underline underline-offset-4"
            >
              Open full manager →
            </Link>
          </div>
          {myListings.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {myListings.slice(0, 6).map((item) => (
                <Card key={item.id}>
                  <CardContent className="p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="default">{item.exchange_type}</Badge>
                      <Badge
                        variant={
                          item.availability_status === "available"
                            ? "mint"
                            : "outline"
                        }
                      >
                        {item.availability_status}
                      </Badge>
                    </div>
                    <Link
                      href={`/listings/${item.id}`}
                      className="block font-black hover:underline truncate"
                    >
                      {item.title}
                    </Link>
                    <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
                      <span className="font-mono font-black text-foreground">
                        {formatListingPrice(item)}
                      </span>
                      <span>{item.views_count} views</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <p className="text-sm font-medium text-muted-foreground">No listings yet.</p>
          )}
        </TabsContent>

        <TabsContent value="received" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black">Received Requests</h2>
            <Link
              href="/requests/received"
              className="text-xs font-black underline underline-offset-4"
            >
              Manage incoming →
            </Link>
          </div>
          {receivedRequests.length > 0 ? (
            <div className="space-y-2.5">
              {receivedRequests.slice(0, 6).map((r) => (
                <Card key={r.id}>
                  <CardContent className="p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-black text-sm truncate">
                        {r.listing?.title ?? "Listing"}
                      </p>
                      <p className="text-xs font-medium text-muted-foreground">
                        From {r.requester?.full_name ?? "Student"} ·{" "}
                        {formatRelativeTime(r.created_at)}
                      </p>
                    </div>
                    <Badge variant="cyan">{r.status}</Badge>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Inbox className="h-4 w-4" />
              <span>No incoming requests yet.</span>
            </div>
          )}
        </TabsContent>

        <TabsContent value="sent" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black">My Sent Requests</h2>
            <Link
              href="/requests/sent"
              className="text-xs font-black underline underline-offset-4"
            >
              Track requests →
            </Link>
          </div>
          {sentRequests.length > 0 ? (
            <div className="space-y-2.5">
              {sentRequests.slice(0, 6).map((r) => (
                <Card key={r.id}>
                  <CardContent className="p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-black text-sm truncate">
                        {r.listing?.title ?? "Listing"}
                      </p>
                      <p className="text-xs font-medium text-muted-foreground">
                        Owner: {r.owner?.full_name ?? "Student"} ·{" "}
                        {formatRelativeTime(r.created_at)}
                      </p>
                    </div>
                    <Badge variant="default">{r.status}</Badge>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Send className="h-4 w-4" />
              <span>You haven&apos;t sent any exchange requests yet.</span>
            </div>
          )}
        </TabsContent>

        <TabsContent value="saved" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black">Saved Items</h2>
            <Link
              href="/saved"
              className="text-xs font-black underline underline-offset-4"
            >
              View all saved →
            </Link>
          </div>
          {savedListings.length > 0 ? (
            <div className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
              {savedListings.slice(0, 4).map((item) => (
                <ListingCard key={item.id} listing={item} isSaved={true} />
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Bookmark className="h-4 w-4" />
              <span>No saved items yet.</span>
            </div>
          )}
        </TabsContent>

        <TabsContent value="messages" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black">Recent Messages</h2>
            <Link
              href="/messages"
              className="text-xs font-black underline underline-offset-4"
            >
              Open Messenger →
            </Link>
          </div>
          {convData.conversations.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {convData.conversations.slice(0, 6).map((conv) => (
                <Link key={conv.id} href={`/messages?c=${conv.id}`}>
                  <Card className="hover:-translate-y-0.5 transition-transform">
                    <CardContent className="p-4 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-black text-sm truncate">
                          {conv.other_participant?.full_name ?? "Campus Peer"}
                        </p>
                        <p className="text-xs font-bold text-[#8954F6] truncate">
                          {conv.listing?.title ?? "Resource Chat"}
                        </p>
                        <p className="text-xs text-muted-foreground truncate mt-0.5">
                          {conv.last_message?.body ?? ""}
                        </p>
                      </div>
                      {(conv.unread_count ?? 0) > 0 && (
                        <Badge variant="destructive">{conv.unread_count}</Badge>
                      )}
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No conversations yet.</p>
          )}
        </TabsContent>

        <TabsContent value="notifications" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black">Latest Alerts</h2>
            <Link
              href="/notifications"
              className="text-xs font-black underline underline-offset-4"
            >
              Notification center →
            </Link>
          </div>
          <Card>
            <CardContent className="p-4 space-y-3">
              {notifications.length > 0 ? (
                notifications.slice(0, 6).map((n) => (
                  <div
                    key={n.id}
                    className="flex items-start justify-between gap-3 border-b-2 border-border/20 pb-3 last:border-0 last:pb-0"
                  >
                    <div className="flex items-start gap-2.5">
                      <Bell className="mt-0.5 h-4 w-4 text-[#FF438F] shrink-0" />
                      <div>
                        <p className="text-sm font-extrabold">{n.title}</p>
                        <p className="text-xs text-muted-foreground">{n.body}</p>
                      </div>
                    </div>
                    <span className="text-[11px] font-semibold text-muted-foreground shrink-0">
                      {formatRelativeTime(n.created_at)}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">No notifications yet.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history">
          <Card>
            <CardHeader>
              <CardTitle>Exchange History</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {exchangeHistory.length > 0 ? (
                exchangeHistory.map((r) => (
                  <div
                    key={r.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b-2 border-border/20 pb-3 last:border-0 last:pb-0"
                  >
                    <div>
                      <Link
                        href={`/listings/${r.listing_id}`}
                        className="font-extrabold text-sm hover:underline"
                      >
                        {r.listing?.title ?? "Campus Listing"}
                      </Link>
                      <p className="text-xs font-medium text-muted-foreground">
                        {r.request_type} · {formatRelativeTime(r.updated_at)}
                      </p>
                    </div>
                    <Badge variant={r.status === "completed" ? "mint" : "outline"}>
                      {r.status.toUpperCase()}
                    </Badge>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">
                  Completed, cancelled, and archived exchanges appear here.
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Trending & Recently Added */}
      <div className="grid gap-10">
        <section className="space-y-4">
          <h2 className="text-2xl font-black tracking-tight flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-[#FF438F]" />
            Trending Resources
          </h2>
          <div className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
            {homeSections.popular.map((item) => (
              <ListingCard
                key={item.id}
                listing={item}
                isSaved={savedIds.has(item.id)}
              />
            ))}
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-black tracking-tight">
            Recently Added Resources
          </h2>
          <div className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
            {homeSections.recent.slice(0, 4).map((item) => (
              <ListingCard
                key={item.id}
                listing={item}
                isSaved={savedIds.has(item.id)}
              />
            ))}
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-black tracking-tight">Categories</h2>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {categories.slice(0, 5).map((cat) => (
              <Link
                key={cat.id}
                href={`/categories/${cat.slug}`}
                className="pop-card-sm flex items-center gap-2.5 rounded-2xl bg-card p-3 hover:bg-[#FFE500] hover:text-[#151515] transition-colors"
              >
                <CategoryIcon name={cat.icon_name} className="h-4 w-4 shrink-0" />
                <span className="truncate text-xs font-extrabold">{cat.name}</span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

export default function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-8 py-6 sm:py-8">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl border-2 border-[#151515] bg-card" />}>
        <DashboardContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
