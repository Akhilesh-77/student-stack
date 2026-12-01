import { Suspense } from "react";
import Link from "next/link";
import {
  Cpu,
  Gift,
  Leaf,
  PackageCheck,
  Recycle,
  Repeat,
  ShieldAlert,
  Users,
} from "lucide-react";
import { getPlatformImpactMetrics } from "@/lib/queries/marketplace";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = {
  title: "Sustainability Insights — SDG 12",
};

async function ImpactMetricsGrid() {
  const metrics = await getPlatformImpactMetrics();

  const cards = [
    {
      label: "Resources Reused",
      value: metrics.items_reused,
      icon: Recycle,
      desc: "Distinct academic items that completed a peer handover.",
      bg: "bg-[#FFE500] text-[#151515]",
    },
    {
      label: "Items Donated",
      value: metrics.items_donated,
      icon: Gift,
      desc: "Completed free donations keeping supplies in student hands.",
      bg: "bg-[#FF438F] text-white",
    },
    {
      label: "Exchanges Completed",
      value: metrics.completed_exchanges,
      icon: PackageCheck,
      desc: "Total mutually confirmed exchanges across all six modes.",
      bg: "bg-[#36DDA5] text-[#151515]",
    },
    {
      label: "Rented or Borrowed",
      value: metrics.items_rented_or_borrowed,
      icon: Repeat,
      desc: "Short-term shared resources reducing duplicate purchases.",
      bg: "bg-[#20C5DC] text-[#151515]",
    },
    {
      label: "Electronics Recirculated",
      value: metrics.electronic_items_recirculated,
      icon: Cpu,
      desc: "Calculators, lab gear, kits, and hardware kept out of e-waste.",
      bg: "bg-[#8954F6] text-white",
    },
    {
      label: "Active Campus Listings",
      value: metrics.active_listings,
      icon: Users,
      desc: "Resources currently available across RVCE departments.",
      bg: "bg-card text-foreground",
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {cards.map((item) => (
        <Card key={item.label}>
          <CardContent className="p-6 space-y-3">
            <div className="flex items-center justify-between">
              <div
                className={`flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-[#151515] shadow-[3px_3px_0px_#151515] ${item.bg}`}
              >
                <item.icon className="h-5 w-5" />
              </div>
              <span className="rounded-full border border-[#151515] bg-[#FAF7EF] dark:bg-muted px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider">
                Live DB Metric
              </span>
            </div>
            <div>
              <p className="font-mono text-3xl font-black">{item.value}</p>
              <p className="mt-0.5 text-sm font-black">{item.label}</p>
              <p className="mt-1 text-xs font-medium text-muted-foreground">
                {item.desc}
              </p>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export default function ImpactPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-8 py-8 space-y-10">
      <section className="pop-card rounded-3xl bg-[#36DDA5] p-8 sm:p-10 text-[#151515] space-y-5">
        <div className="inline-flex items-center gap-2 rounded-full border-2 border-[#151515] bg-white px-3.5 py-1 text-xs font-black">
          <Leaf className="h-4 w-4 text-[#151515]" />
          EVS Experiential Learning · UN SDG 12
        </div>
        <h1 className="text-3xl sm:text-5xl font-black tracking-tight max-w-3xl leading-[1.06]">
          &ldquo;Every resource reused is an opportunity to reduce unnecessary consumption and waste.&rdquo;
        </h1>
        <p className="max-w-2xl text-sm sm:text-base font-bold text-[#151515]/85 leading-relaxed">
          Student Stack advances <strong>SDG 12 — Responsible Consumption and Production</strong> across RVCE by helping students reuse, borrow, rent, swap, and donate academic gear instead of buying new items for single-semester use.
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <Button asChild size="lg" variant="default">
            <Link href="/listings/new">Donate or List Unused Gear</Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="bg-white text-[#151515]">
            <Link href="/explore">Browse Pre-Owned Resources</Link>
          </Button>
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-2xl font-black tracking-tight">
            Sustainability Insights (Platform Activity)
          </h2>
          <p className="text-sm font-medium text-muted-foreground">
            Real-time counters queried directly from completed exchanges in the database.
          </p>
        </div>

        <Suspense
          fallback={
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-40 animate-pulse rounded-3xl border-2 border-[#151515] bg-card" />
              ))}
            </div>
          }
        >
          <ImpactMetricsGrid />
        </Suspense>

        <div className="pop-card-sm flex items-start gap-3 rounded-2xl bg-[#FFE500] p-4 text-xs font-bold text-[#151515]">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            <strong>Measurement Integrity Notice:</strong> These metrics strictly report verified platform activity counts. Student Stack intentionally avoids inventing unverified CO₂e or carbon-offset statistics.
          </p>
        </div>
      </section>

      <section className="grid gap-5 md:grid-cols-2">
        {[
          {
            title: "Reuse of Academic Resources",
            body: "Textbooks, lab coats, drafters, and scientific calculators stay functional long after a single semester ends. Peer-to-peer handovers keep them in active circulation.",
          },
          {
            title: "Responsible Consumption & Conservation",
            body: "Borrowing or renting before buying brand new lowers aggregate campus demand for virgin paper, plastics, and electronic components.",
          },
          {
            title: "Waste Prevention",
            body: "Graduating batches often discard usable notes and drawing instruments during hostel move-outs. Donations convert potential waste into immediate value.",
          },
          {
            title: "Premature Electronic Waste Reduction",
            body: "Multimeters, breadboards, Arduino Unos, ESP32s, and Raspberry Pis frequently sit idle after mini-projects. Recirculating hardware extends useful lifespan.",
          },
        ].map((pillar) => (
          <Card key={pillar.title}>
            <CardHeader>
              <CardTitle className="text-lg font-black">{pillar.title}</CardTitle>
            </CardHeader>
            <CardContent className="text-sm font-medium text-muted-foreground leading-relaxed">
              {pillar.body}
            </CardContent>
          </Card>
        ))}
      </section>
    </div>
  );
}
