import { Suspense } from "react";
import Link from "next/link";
import { KeyRound, LogOut, ShieldCheck, Smartphone, User } from "lucide-react";
import { requireOnboardedUser } from "@/lib/auth";
import { signOutAction } from "@/app/auth/actions";
import { InstallAppButton } from "@/components/pwa/pwa-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = {
  title: "Account Settings",
};

async function SettingsContent() {
  const ctx = await requireOnboardedUser("/settings");

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-mint" />
            Verified Campus Identity
          </CardTitle>
          <CardDescription>
            Your Student Stack account is bound to your verified RVCE email address.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 text-sm">
            <div className="rounded-2xl border-2 border-[#151515] bg-[#FAF7EF] dark:bg-muted p-3.5">
              <p className="text-xs font-bold text-muted-foreground">Name</p>
              <p className="font-black">{ctx.profile.full_name}</p>
            </div>
            <div className="rounded-2xl border-2 border-[#151515] bg-[#FAF7EF] dark:bg-muted p-3.5">
              <p className="text-xs font-bold text-muted-foreground">College Email</p>
              <p className="font-mono text-xs font-black mt-0.5">
                {ctx.profile.college_email}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link href="/profile/edit">
                <User className="h-4 w-4" />
                Edit Profile &amp; Contact Preference
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/auth/reset-password">
                <KeyRound className="h-4 w-4" />
                Change Password
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Smartphone className="h-5 w-5 text-primary" />
            Progressive Web App &amp; Alerts
          </CardTitle>
          <CardDescription>
            Install Student Stack on your phone or desktop for quick campus access.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-3">
          <InstallAppButton />
          <Button asChild variant="outline" size="sm">
            <Link href="/notifications">Manage Notification Alerts</Link>
          </Button>
        </CardContent>
      </Card>

      <Card className="bg-[#FFE500]/30">
        <CardHeader>
          <CardTitle>Session</CardTitle>
          <CardDescription>
            Sign out of Student Stack on this browser.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={signOutAction}>
            <Button type="submit" variant="destructive">
              <LogOut className="h-4 w-4" />
              Log Out
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-8 space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Manage security, profile visibility, PWA installation, and session preferences.
        </p>
      </div>

      <Suspense fallback={<div className="h-80 animate-pulse rounded-2xl bg-muted" />}>
        <SettingsContent />
      </Suspense>
    </div>
  );
}
