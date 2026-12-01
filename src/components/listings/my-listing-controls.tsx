"use client";

import { useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Edit3,
  EyeOff,
  Loader2,
  PauseCircle,
  PlayCircle,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  deleteListingAction,
  updateListingStatusAction,
} from "@/app/listings/actions";
import type { AvailabilityStatus } from "@/types/database";
import { Button } from "@/components/ui/button";

export function MyListingControls({
  listingId,
  status,
}: {
  listingId: string;
  status: AvailabilityStatus;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function changeStatus(next: AvailabilityStatus) {
    startTransition(async () => {
      const res = await updateListingStatusAction(listingId, next);
      if (res?.error) {
        toast.error(res.error);
      } else {
        toast.success(`Listing marked as ${next}`);
        router.refresh();
      }
    });
  }

  function handleDelete() {
    if (
      !window.confirm(
        "Delete this listing permanently? Active requests on it will also be removed."
      )
    ) {
      return;
    }
    startTransition(async () => {
      const res = await deleteListingAction(listingId);
      if (res?.error) {
        toast.error(res.error);
      } else {
        toast.success("Listing deleted");
        router.refresh();
      }
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button asChild size="sm" variant="outline">
        <Link href={`/listings/${listingId}/edit`}>
          <Edit3 className="h-3.5 w-3.5" />
          Edit
        </Link>
      </Button>

      {status === "available" ? (
        <Button
          size="sm"
          variant="outline"
          disabled={isPending}
          onClick={() => changeStatus("paused")}
        >
          <PauseCircle className="h-3.5 w-3.5" />
          Pause
        </Button>
      ) : (
        status !== "completed" && (
          <Button
            size="sm"
            variant="outline"
            disabled={isPending}
            onClick={() => changeStatus("available")}
          >
            <PlayCircle className="h-3.5 w-3.5" />
            Activate
          </Button>
        )
      )}

      {status !== "unavailable" && status !== "completed" && (
        <Button
          size="sm"
          variant="outline"
          disabled={isPending}
          onClick={() => changeStatus("unavailable")}
        >
          <EyeOff className="h-3.5 w-3.5" />
          Unavailable
        </Button>
      )}

      {status !== "completed" && (
        <Button
          size="sm"
          variant="mint"
          disabled={isPending}
          onClick={() => changeStatus("completed")}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          Mark Exchanged
        </Button>
      )}

      <Button
        size="sm"
        variant="ghost"
        className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40"
        disabled={isPending}
        onClick={handleDelete}
      >
        {isPending ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <Trash2 className="h-3.5 w-3.5" />
        )}
        Delete
      </Button>
    </div>
  );
}
