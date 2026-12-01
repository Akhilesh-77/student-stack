"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Flag, Loader2 } from "lucide-react";
import { submitReportAction } from "@/app/report/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

export function ReportForm({
  listingId,
  listingTitle,
  userId,
  userName,
}: {
  listingId?: string | null;
  listingTitle?: string | null;
  userId?: string | null;
  userName?: string | null;
}) {
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    setError(null);
    setSuccess(null);
    startTransition(async () => {
      const res = await submitReportAction(formData);
      if (res?.error) setError(res.error);
      if (res?.success) setSuccess(res.success);
    });
  }

  return (
    <Card>
      <CardHeader>
        <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400 mb-2">
          <Flag className="h-5 w-5" />
        </div>
        <CardTitle>Submit a Safety or Moderation Report</CardTitle>
        <CardDescription>
          {listingTitle
            ? `Reporting listing: ${listingTitle}`
            : userName
            ? `Reporting user: ${userName}`
            : "Flag inappropriate campus listings or student conduct."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {error && (
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-rose-300 bg-rose-50 p-3 text-sm text-rose-900 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {success ? (
          <div className="space-y-4">
            <div className="flex items-start gap-2 rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <p>{success}</p>
            </div>
            <Button asChild variant="outline">
              <Link href="/explore">Return to Explore</Link>
            </Button>
          </div>
        ) : (
          <form action={handleSubmit} className="space-y-4">
            {listingId && (
              <input type="hidden" name="reported_listing_id" value={listingId} />
            )}
            {userId && (
              <input type="hidden" name="reported_user_id" value={userId} />
            )}

            <div className="space-y-2">
              <Label htmlFor="reason">Reason *</Label>
              <Select id="reason" name="reason" required defaultValue="misleading_info">
                <option value="prohibited_item">Prohibited or unsafe item</option>
                <option value="misleading_info">Misleading description or price</option>
                <option value="spam_or_scam">Spam or suspicious activity</option>
                <option value="harassment">Harassment or disrespectful conduct</option>
                <option value="unsafe_exchange">Unsafe exchange behavior</option>
                <option value="impersonation">Impersonation</option>
                <option value="other">Other policy violation</option>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="details">Details *</Label>
              <Textarea
                id="details"
                name="details"
                required
                minLength={10}
                maxLength={2000}
                placeholder="Explain clearly what happened so campus moderators can review it..."
              />
            </div>

            <Button type="submit" variant="destructive" disabled={isPending}>
              {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Submit Report
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
