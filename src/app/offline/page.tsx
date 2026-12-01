"use client";

import Link from "next/link";
import { RefreshCw, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function OfflinePage() {
  return (
    <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center px-4 py-12">
      <div className="pop-card max-w-md w-full rounded-3xl bg-card p-8 text-center space-y-5">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#151515] bg-[#FFE500] text-[#151515] shadow-[4px_4px_0px_#151515]">
          <WifiOff className="h-7 w-7" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-black tracking-tight">
            You&apos;re Currently Offline
          </h1>
          <p className="text-sm font-medium text-muted-foreground leading-relaxed">
            Student Stack requires an active internet connection for messaging, exchange requests, authentication, and live campus listings.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
          <Button variant="yellow" onClick={() => window.location.reload()}>
            <RefreshCw className="h-4 w-4" />
            Retry Connection
          </Button>
          <Button asChild variant="outline">
            <Link href="/">Try Home</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
