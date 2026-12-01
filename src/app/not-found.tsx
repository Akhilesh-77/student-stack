import Link from "next/link";
import { Compass, Home, SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center px-4 py-16">
      <div className="pop-card max-w-md w-full rounded-3xl bg-card p-8 text-center space-y-5">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#151515] bg-[#FF438F] text-white shadow-[4px_4px_0px_#151515]">
          <SearchX className="h-7 w-7" />
        </div>
        <div className="space-y-2">
          <p className="font-mono text-xs font-black uppercase tracking-wider text-[#8954F6]">
            404 · Not Found
          </p>
          <h1 className="text-2xl font-black tracking-tight">
            Resource Not Found
          </h1>
          <p className="text-sm font-medium text-muted-foreground">
            This listing or campus page may have been removed, completed, or moved.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
          <Button asChild variant="yellow">
            <Link href="/">
              <Home className="h-4 w-4" />
              Back Home
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/explore">
              <Compass className="h-4 w-4" />
              Explore Listings
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
