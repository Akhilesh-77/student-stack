"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Ban,
  BarChart3,
  CheckCircle2,
  FolderPlus,
  Loader2,
  PackageX,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  createCategoryAction,
  moderateListingStatusAction,
  toggleCategoryActiveAction,
  toggleUserSuspensionAction,
  updateReportStatusAction,
} from "@/app/admin/actions";
import { EXCHANGE_TYPES, formatListingPrice, formatRelativeTime } from "@/lib/utils";
import type {
  Category,
  ExchangeRequest,
  Listing,
  Profile,
  Report,
} from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface AdminDashboardClientProps {
  users: Profile[];
  listings: Listing[];
  reports: Report[];
  requests: ExchangeRequest[];
  categories: Category[];
}

export function AdminDashboardClient({
  users,
  listings,
  reports,
  requests,
  categories,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [catName, setCatName] = useState("");
  const [catSlug, setCatSlug] = useState("");

  function exec(fn: () => Promise<{ error?: string }>, okMsg: string) {
    startTransition(async () => {
      const res = await fn();
      if (res?.error) {
        toast.error(res.error);
      } else {
        toast.success(okMsg);
        router.refresh();
      }
    });
  }

  function handleCreateCategory(formData: FormData) {
    startTransition(async () => {
      const res = await createCategoryAction(formData);
      if (res?.error) {
        toast.error(res.error);
      } else {
        toast.success("Category created");
        setCatName("");
        setCatSlug("");
        router.refresh();
      }
    });
  }

  const openReports = reports.filter(
    (r) => r.status === "open" || r.status === "under_review"
  );

  // Analytics breakdowns
  const totalListings = Math.max(1, listings.length);
  const typeCounts = EXCHANGE_TYPES.map((type) => ({
    type,
    count: listings.filter((l) => l.exchange_type === type).length,
  }));

  const categoryCounts = categories
    .map((cat) => ({
      name: cat.name,
      count: listings.filter((l) => l.category_id === cat.id).length,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  return (
    <Tabs defaultValue="analytics">
      <TabsList>
        <TabsTrigger value="analytics">Analytics</TabsTrigger>
        <TabsTrigger value="listings">Listings ({listings.length})</TabsTrigger>
        <TabsTrigger value="users">Users ({users.length})</TabsTrigger>
        <TabsTrigger value="reports">
          Reports ({openReports.length} open)
        </TabsTrigger>
        <TabsTrigger value="categories">
          Categories ({categories.length})
        </TabsTrigger>
        <TabsTrigger value="exchanges">Exchanges ({requests.length})</TabsTrigger>
      </TabsList>

      {/* Marketplace Analytics */}
      <TabsContent value="analytics" className="grid gap-5 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BarChart3 className="h-4 w-4 text-primary" />
              Listings by Exchange Type
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {typeCounts.map((row) => {
              const pct = Math.round((row.count / totalListings) * 100);
              return (
                <div key={row.type} className="space-y-1">
                  <div className="flex justify-between text-xs font-bold">
                    <span>{row.type}</span>
                    <span className="font-mono">
                      {row.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-3.5 w-full overflow-hidden rounded-full border-2 border-[#151515] bg-[#FAF7EF] dark:bg-muted">
                    <div
                      className="h-full border-r-2 border-[#151515] bg-[#8954F6]"
                      style={{ width: `${Math.max(pct, row.count > 0 ? 8 : 0)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <BarChart3 className="h-4 w-4 text-lime-600 dark:text-lime" />
              Top Resource Categories
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {categoryCounts.map((row) => {
              const pct = Math.round((row.count / totalListings) * 100);
              return (
                <div key={row.name} className="space-y-1">
                  <div className="flex justify-between text-xs font-bold">
                    <span className="truncate">{row.name}</span>
                    <span className="font-mono">{row.count}</span>
                  </div>
                  <div className="h-3.5 w-full overflow-hidden rounded-full border-2 border-[#151515] bg-[#FAF7EF] dark:bg-muted">
                    <div
                      className="h-full border-r-2 border-[#151515] bg-[#36DDA5]"
                      style={{ width: `${Math.max(pct, row.count > 0 ? 8 : 0)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </TabsContent>

      {/* Listings */}
      <TabsContent value="listings" className="space-y-3">
        {listings.map((item) => (
          <Card key={item.id}>
            <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">{item.exchange_type}</Badge>
                  <Badge
                    variant={
                      item.availability_status === "removed"
                        ? "destructive"
                        : item.availability_status === "available"
                        ? "mint"
                        : "secondary"
                    }
                  >
                    {item.availability_status}
                  </Badge>
                  <span className="font-mono text-xs font-bold">
                    {formatListingPrice(item)}
                  </span>
                </div>
                <Link
                  href={`/listings/${item.id}`}
                  className="block truncate font-extrabold text-sm hover:text-primary"
                >
                  {item.title}
                </Link>
                <p className="text-xs text-muted-foreground">
                  Owner: {item.owner?.full_name ?? "Student"} ·{" "}
                  {formatRelativeTime(item.created_at)}
                </p>
              </div>

              <div className="flex gap-2 shrink-0">
                {item.availability_status !== "removed" ? (
                  <Button
                    size="sm"
                    variant="destructive"
                    disabled={isPending}
                    onClick={() =>
                      exec(
                        () => moderateListingStatusAction(item.id, "removed"),
                        "Listing removed by admin"
                      )
                    }
                  >
                    <PackageX className="h-3.5 w-3.5" />
                    Remove
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={isPending}
                    onClick={() =>
                      exec(
                        () => moderateListingStatusAction(item.id, "available"),
                        "Listing restored"
                      )
                    }
                  >
                    Restore
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </TabsContent>

      {/* Users */}
      <TabsContent value="users" className="space-y-3">
        {users.map((u) => (
          <Card key={u.id}>
            <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/profile/${u.id}`}
                    className="font-extrabold text-sm hover:text-primary"
                  >
                    {u.full_name}
                  </Link>
                  {u.is_suspended ? (
                    <Badge variant="destructive">Suspended</Badge>
                  ) : (
                    <Badge variant="mint">Active</Badge>
                  )}
                  {u.is_demo && <Badge variant="amber">Demo</Badge>}
                </div>
                <p className="font-mono text-xs text-muted-foreground">
                  {u.college_email}
                </p>
                <p className="text-xs text-muted-foreground">
                  {u.department ?? "Not set"}
                  {u.semester ? ` · Sem ${u.semester}` : ""} · Joined{" "}
                  {formatRelativeTime(u.created_at)}
                </p>
              </div>

              <Button
                size="sm"
                variant={u.is_suspended ? "outline" : "destructive"}
                disabled={isPending}
                onClick={() =>
                  exec(
                    () => toggleUserSuspensionAction(u.id, !u.is_suspended),
                    u.is_suspended ? "Account unsuspended" : "Account suspended"
                  )
                }
              >
                {u.is_suspended ? (
                  <>
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Reinstate
                  </>
                ) : (
                  <>
                    <Ban className="h-3.5 w-3.5" />
                    Suspend
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        ))}
      </TabsContent>

      {/* Reports */}
      <TabsContent value="reports" className="space-y-3">
        {reports.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center text-sm text-muted-foreground">
              No reports submitted yet. Any listing or user reports will appear here for moderation.
            </CardContent>
          </Card>
        ) : (
          reports.map((rep) => (
            <Card key={rep.id}>
              <CardContent className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant={
                        rep.status === "open"
                          ? "destructive"
                          : rep.status === "resolved"
                          ? "mint"
                          : "outline"
                      }
                    >
                      {rep.status}
                    </Badge>
                    <Badge variant="outline">{rep.reason}</Badge>
                    <span className="text-xs text-muted-foreground">
                      {formatRelativeTime(rep.created_at)}
                    </span>
                  </div>
                  <p className="text-sm font-medium">{rep.details}</p>
                  <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                    <span>
                      Reporter: <strong>{rep.reporter?.full_name ?? "Student"}</strong>
                    </span>
                    {rep.reported_listing && (
                      <Link
                        href={`/listings/${rep.reported_listing.id}`}
                        className="text-primary hover:underline"
                      >
                        Listing: {rep.reported_listing.title}
                      </Link>
                    )}
                    {rep.reported_user && (
                      <Link
                        href={`/profile/${rep.reported_user.id}`}
                        className="text-primary hover:underline"
                      >
                        User: {rep.reported_user.full_name}
                      </Link>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {rep.reported_listing_id &&
                    rep.reported_listing?.availability_status !== "removed" && (
                      <Button
                        size="sm"
                        variant="destructive"
                        disabled={isPending}
                        onClick={() =>
                          exec(
                            () =>
                              moderateListingStatusAction(
                                rep.reported_listing_id!,
                                "removed"
                              ),
                            "Listing removed"
                          )
                        }
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove Listing
                      </Button>
                    )}
                  {rep.status !== "resolved" && (
                    <Button
                      size="sm"
                      variant="mint"
                      disabled={isPending}
                      onClick={() =>
                        exec(
                          () => updateReportStatusAction(rep.id, "resolved"),
                          "Report marked resolved"
                        )
                      }
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Resolve
                    </Button>
                  )}
                  {rep.status !== "dismissed" && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={isPending}
                      onClick={() =>
                        exec(
                          () => updateReportStatusAction(rep.id, "dismissed"),
                          "Report dismissed"
                        )
                      }
                    >
                      Dismiss
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </TabsContent>

      {/* Categories */}
      <TabsContent value="categories" className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <FolderPlus className="h-4 w-4 text-primary" />
              Add New Category
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form
              action={handleCreateCategory}
              className="grid gap-3 sm:grid-cols-4 items-end"
            >
              <div className="space-y-1.5">
                <Label htmlFor="cat-name">Category Name</Label>
                <Input
                  id="cat-name"
                  name="name"
                  required
                  value={catName}
                  onChange={(e) => {
                    setCatName(e.target.value);
                    setCatSlug(
                      e.target.value
                        .toLowerCase()
                        .trim()
                        .replace(/[^a-z0-9]+/g, "-")
                        .replace(/^-|-$/g, "")
                    );
                  }}
                  placeholder="e.g., Robotics Parts"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cat-slug">Slug</Label>
                <Input
                  id="cat-slug"
                  name="slug"
                  required
                  value={catSlug}
                  onChange={(e) => setCatSlug(e.target.value)}
                  placeholder="robotics-parts"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cat-desc">Description</Label>
                <Input
                  id="cat-desc"
                  name="description"
                  placeholder="Servos, chassis, LiPo packs..."
                />
              </div>
              <Button type="submit" disabled={isPending}>
                {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                Create Category
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="grid gap-3 sm:grid-cols-2">
          {categories.map((cat) => (
            <Card key={cat.id}>
              <CardContent className="p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-bold text-sm truncate">{cat.name}</p>
                    <Badge variant={cat.is_active ? "mint" : "outline"}>
                      {cat.is_active ? "Active" : "Hidden"}
                    </Badge>
                  </div>
                  <p className="font-mono text-xs text-muted-foreground">
                    /{cat.slug}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={isPending}
                  onClick={() =>
                    exec(
                      () => toggleCategoryActiveAction(cat.id, !cat.is_active),
                      cat.is_active ? "Category hidden" : "Category activated"
                    )
                  }
                >
                  {cat.is_active ? "Hide" : "Show"}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </TabsContent>

      {/* Exchanges */}
      <TabsContent value="exchanges" className="space-y-3">
        {requests.map((req) => (
          <Card key={req.id}>
            <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{req.request_type}</Badge>
                  <Badge variant={req.status === "completed" ? "mint" : "secondary"}>
                    {req.status}
                  </Badge>
                </div>
                <p className="mt-1 font-bold text-sm">
                  {req.listing?.title ?? "Listing"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {req.requester?.full_name ?? "Requester"} →{" "}
                  {req.owner?.full_name ?? "Owner"} ·{" "}
                  {formatRelativeTime(req.created_at)}
                </p>
              </div>
            </CardContent>
          </Card>
        ))}
      </TabsContent>
    </Tabs>
  );
}

export function AdminAlertBanner({ openReportsCount }: { openReportsCount: number }) {
  if (openReportsCount === 0) return null;
  return (
    <div className="flex items-center gap-2.5 rounded-2xl border border-coral/50 bg-rose-50 px-4 py-3 text-sm text-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
      <ShieldAlert className="h-4 w-4 shrink-0" />
      <span>
        <strong>{openReportsCount}</strong> moderation report
        {openReportsCount === 1 ? "" : "s"} awaiting administrator review.
      </span>
    </div>
  );
}
