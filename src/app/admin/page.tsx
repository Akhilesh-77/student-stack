import { Suspense } from "react";
import Link from "next/link";
import {
  Activity,
  Clock,
  Flag,
  LogOut,
  Package,
  PackageCheck,
  Shield,
  Users,
} from "lucide-react";
import { requireAdminUser } from "@/lib/auth";
import { getAdminDashboardData } from "@/lib/data-store";
import { signOutAction } from "@/app/auth/actions";
import {
  AdminAlertBanner,
  AdminDashboardClient,
} from "@/components/admin/admin-dashboard-client";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "Admin Command Center",
};

async function AdminContent() {
  const ctx = await requireAdminUser();
  const { users, listings, reports, requests, categories } =
    await getAdminDashboardData();

  const activeListingsCount = listings.filter(
    (l) => l.availability_status === "available"
  ).length;
  const completedCount = requests.filter((r) => r.status === "completed").length;
  const pendingCount = requests.filter((r) => r.status === "pending").length;
  const openReportsCount = reports.filter(
    (r) => r.status === "open" || r.status === "under_review"
  ).length;

  const kpis = [
    { label: "Demo Users", value: users.length, icon: Users, bg: "bg-[#20C5DC] text-[#151515]" },
    { label: "Total Listings", value: listings.length, icon: Package, bg: "bg-[#FFE500] text-[#151515]" },
    { label: "Active Listings", value: activeListingsCount, icon: PackageCheck, bg: "bg-[#36DDA5] text-[#151515]" },
    { label: "Completed", value: completedCount, icon: Activity, bg: "bg-[#8954F6] text-white" },
    { label: "Pending Requests", value: pendingCount, icon: Clock, bg: "bg-card text-foreground" },
    { label: "Reports", value: reports.length, icon: Flag, bg: "bg-[#FF438F] text-white" },
  ];

  return (
    <div className="space-y-8">
      {/* Bold Neo-Pop Admin Header */}
      <section className="pop-card rounded-3xl bg-[#20C5DC] p-6 sm:p-8 text-[#151515]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border-2 border-[#151515] bg-white px-3 py-1 text-xs font-black">
              <Shield className="h-3.5 w-3.5 text-[#8954F6]" />
              Role-Protected Admin Console · {ctx.email}
            </div>
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight">
              Admin Command Center
            </h1>
            <p className="text-sm font-bold text-[#151515]/85 max-w-xl">
              Moderate campus listings, manage demo accounts, resolve safety reports, organize categories, and monitor platform analytics.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Button asChild variant="outline" className="bg-white text-[#151515]">
              <Link href="/explore">View Marketplace</Link>
            </Button>
            <form action={signOutAction}>
              <Button type="submit" variant="destructive">
                <LogOut className="h-4 w-4" />
                Sign Out
              </Button>
            </form>
          </div>
        </div>
      </section>

      <AdminAlertBanner openReportsCount={openReportsCount} />

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        {kpis.map((stat) => (
          <div
            key={stat.label}
            className={`pop-card-sm rounded-2xl ${stat.bg} p-4 space-y-2`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-extrabold opacity-90">
                {stat.label}
              </span>
              <stat.icon className="h-4 w-4 shrink-0" />
            </div>
            <p className="font-mono text-2xl font-black">{stat.value}</p>
          </div>
        ))}
      </div>

      <AdminDashboardClient
        users={users}
        listings={listings}
        reports={reports}
        requests={requests}
        categories={categories}
      />
    </div>
  );
}

export default function AdminPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-8 py-8">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl border-2 border-[#151515] bg-card" />}>
        <AdminContent />
      </Suspense>
    </div>
  );
}
