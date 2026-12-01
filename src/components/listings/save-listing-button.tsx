"use client";

import { useState, useTransition } from "react";
import { Bookmark } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { toggleSaveListingAction } from "@/app/listings/actions";

export function SaveListingButton({
  listingId,
  initialSaved = false,
  className,
}: {
  listingId: string;
  initialSaved?: boolean;
  className?: string;
}) {
  const [saved, setSaved] = useState(initialSaved);
  const [isPending, startTransition] = useTransition();

  function handleClick(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();

    startTransition(async () => {
      const next = !saved;
      setSaved(next);
      const res = await toggleSaveListingAction(listingId);
      if (res?.error) {
        setSaved(!next);
        toast.error(res.error);
      } else if (typeof res?.saved === "boolean") {
        setSaved(res.saved);
        toast.success(
          res.saved ? "Saved to your bookmarks!" : "Removed from saved items"
        );
      }
    });
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isPending}
      aria-label={saved ? "Remove from saved items" : "Save listing"}
      className={cn(
        "flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#151515] shadow-[2px_2px_0px_#151515] transition-transform hover:-translate-y-0.5 cursor-pointer",
        saved
          ? "bg-[#FFE500] text-[#151515]"
          : "bg-white text-[#151515] hover:bg-[#FFE500]",
        className
      )}
    >
      <Bookmark className={cn("h-4 w-4", saved && "fill-current")} />
    </button>
  );
}
