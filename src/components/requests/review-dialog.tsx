"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Star } from "lucide-react";
import { toast } from "sonner";
import { submitReviewAction } from "@/app/reviews/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function ReviewDialog({
  requestId,
  revieweeId,
  revieweeName,
}: {
  requestId: string;
  revieweeId: string;
  revieweeName: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    startTransition(async () => {
      const res = await submitReviewAction(formData);
      if (res?.error) {
        toast.error(res.error);
        return;
      }
      toast.success(res.success ?? "Review posted!");
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <Star className="h-3.5 w-3.5 text-amber-500" />
          Leave Review
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Review {revieweeName}</DialogTitle>
          <DialogDescription>
            Share honest feedback on punctuality, item condition accuracy, and communication.
          </DialogDescription>
        </DialogHeader>

        <form action={handleSubmit} className="space-y-4">
          <input type="hidden" name="request_id" value={requestId} />
          <input type="hidden" name="reviewee_id" value={revieweeId} />
          <input type="hidden" name="rating" value={rating} />

          <div className="space-y-2">
            <Label>Rating</Label>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setRating(value)}
                  className="p-1 transition-transform hover:scale-110 cursor-pointer"
                  aria-label={`Rate ${value} stars`}
                >
                  <Star
                    className={`h-7 w-7 ${
                      value <= rating
                        ? "fill-amber-400 text-amber-400"
                        : "text-muted-foreground"
                    }`}
                  />
                </button>
              ))}
              <span className="ml-2 text-sm font-semibold">{rating} / 5</span>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="review-comment">Written Feedback (Optional)</Label>
            <Textarea
              id="review-comment"
              name="comment"
              maxLength={1000}
              placeholder="Smooth handover near Library Block, item worked exactly as described."
            />
          </div>

          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            Submit Review
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
