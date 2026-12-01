import Link from "next/link";
import { Leaf, ShieldCheck, Zap } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t-[2.5px] border-[#151515] dark:border-[#FAF7EF] bg-card mt-16 pb-24 lg:pb-8">
      <div className="mx-auto max-w-6xl px-4 sm:px-8 py-10">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#151515] bg-[#FFE500] text-[#151515] shadow-[3px_3px_0px_#151515]">
                <Zap className="h-5 w-5 fill-current" />
              </div>
              <div>
                <p className="font-black text-base">
                  Student <span className="text-[#FF438F]">Stack</span>
                </p>
                <p className="text-xs font-bold text-muted-foreground">
                  Share More. Waste Less.
                </p>
              </div>
            </div>
            <p className="text-sm text-muted-foreground max-w-md leading-relaxed">
              Campus Resource Exchange for RVCE students. Extending the lifecycle of textbooks, scientific calculators, lab instruments, and electronics under SDG 12.
            </p>
            <div className="inline-flex items-center gap-2 rounded-full border-2 border-[#151515] bg-[#36DDA5] px-3.5 py-1 text-xs font-extrabold text-[#151515] shadow-[3px_3px_0px_#151515]">
              <Leaf className="h-3.5 w-3.5" />
              EVS Experiential Learning · SDG 12
            </div>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-black uppercase tracking-wider text-foreground">
              Marketplace
            </p>
            <ul className="space-y-2 text-sm font-semibold">
              <li>
                <Link href="/explore" className="text-muted-foreground hover:text-foreground">
                  Explore Resources
                </Link>
              </li>
              <li>
                <Link href="/categories" className="text-muted-foreground hover:text-foreground">
                  Browse Categories
                </Link>
              </li>
              <li>
                <Link href="/listings/new" className="text-muted-foreground hover:text-foreground">
                  List an Item
                </Link>
              </li>
              <li>
                <Link href="/impact" className="text-muted-foreground hover:text-foreground">
                  Sustainability Impact
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-black uppercase tracking-wider text-foreground">
              Campus Trust
            </p>
            <ul className="space-y-2 text-sm font-semibold">
              <li>
                <Link href="/privacy" className="text-muted-foreground hover:text-foreground">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="text-muted-foreground hover:text-foreground">
                  Terms &amp; Conditions
                </Link>
              </li>
              <li>
                <Link href="/settings" className="text-muted-foreground hover:text-foreground">
                  Account Settings
                </Link>
              </li>
              <li className="flex items-center gap-1.5 text-xs font-bold text-foreground pt-1">
                <ShieldCheck className="h-4 w-4 text-[#36DDA5]" />
                RVCE Demo Edition
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t-2 border-border/25 pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs font-semibold text-muted-foreground">
          <p>Student Stack · RVCE Campus Resource Exchange</p>
          <p>Every resource reused is an opportunity to reduce unnecessary consumption and waste.</p>
        </div>
      </div>
    </footer>
  );
}
