"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, Loader2, Save, Upload } from "lucide-react";
import { DEPARTMENTS } from "@/lib/utils";
import { MAX_AVATAR_IMAGE_BYTES, validateImageFile } from "@/lib/validation";
import { updateProfileAction } from "@/app/profile/actions";
import type { Profile } from "@/types/database";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

export function EditProfileForm({ profile }: { profile: Profile }) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(profile.avatar_url);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    const err = validateImageFile(file, MAX_AVATAR_IMAGE_BYTES);
    if (err) {
      setError(err);
      return;
    }
    setPreviewUrl(URL.createObjectURL(file));
  }

  function handleSubmit(formData: FormData) {
    setError(null);
    startTransition(async () => {
      const res = await updateProfileAction(formData);
      if (res?.error) setError(res.error);
    });
  }

  const initials = profile.full_name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Campus Member Details</CardTitle>
          <Link
            href="/profile"
            className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Profile
          </Link>
        </div>
      </CardHeader>
      <CardContent>
        {error && (
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-rose-300 bg-rose-50 p-3 text-sm text-rose-900 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        <form action={handleSubmit} className="space-y-5">
          <div className="flex items-center gap-4">
            <Avatar className="h-16 w-16">
              <AvatarImage src={previewUrl ?? undefined} alt={profile.full_name} />
              <AvatarFallback>{initials}</AvatarFallback>
            </Avatar>
            <label className="inline-flex items-center gap-2 rounded-xl border border-border bg-background px-3.5 py-2 text-xs font-semibold hover:bg-muted cursor-pointer">
              <Upload className="h-3.5 w-3.5" />
              Upload Photo (max 2 MB)
              <input
                type="file"
                name="avatar"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={handleAvatarChange}
              />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="full_name">Full Name</Label>
              <Input
                id="full_name"
                name="full_name"
                required
                defaultValue={profile.full_name}
              />
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Label>Verified College Email (Read-only)</Label>
              <Input value={profile.college_email} disabled className="font-mono text-xs" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="department">Department / Branch</Label>
              <Select
                id="department"
                name="department"
                defaultValue={profile.department ?? "CSE"}
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="academic_year">Academic Year</Label>
              <Select
                id="academic_year"
                name="academic_year"
                defaultValue={String(profile.academic_year ?? 2)}
              >
                <option value="1">1st Year</option>
                <option value="2">2nd Year</option>
                <option value="3">3rd Year</option>
                <option value="4">4th Year</option>
                <option value="5">5th Year / PG</option>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="semester">Semester</Label>
              <Select
                id="semester"
                name="semester"
                defaultValue={String(profile.semester ?? 3)}
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                  <option key={s} value={s}>
                    Semester {s}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="contact_preference">Contact Preference</Label>
              <Select
                id="contact_preference"
                name="contact_preference"
                defaultValue={profile.contact_preference}
              >
                <option value="in_app">In-App Chat Only</option>
                <option value="email_and_in_app">
                  In-App Chat &amp; College Email
                </option>
              </Select>
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="bio">Bio</Label>
              <Textarea
                id="bio"
                name="bio"
                maxLength={400}
                defaultValue={profile.bio ?? ""}
              />
            </div>
          </div>

          <Button type="submit" disabled={isPending}>
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Save Profile Changes
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
