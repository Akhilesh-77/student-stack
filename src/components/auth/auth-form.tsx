"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Eye,
  EyeOff,
  GraduationCap,
  Info,
  KeyRound,
  Loader2,
  Mail,
  Shield,
  UserCheck,
  Zap,
} from "lucide-react";
import { loginDemoAction } from "@/app/auth/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const DEMO_ACCOUNTS = [
  {
    key: "admin",
    label: "Login as Admin",
    email: "admin@rvc.edu.in",
    password: "Admin@12345",
    variant: "cyan" as const,
    icon: Shield,
  },
  {
    key: "student1",
    label: "Login as Student 1",
    email: "student1@rvc.edu.in",
    password: "Student@12345",
    variant: "yellow" as const,
    icon: GraduationCap,
  },
  {
    key: "student2",
    label: "Login as Student 2",
    email: "student2@rvc.edu.in",
    password: "Student@12345",
    variant: "mint" as const,
    icon: UserCheck,
  },
];

export function AuthForm({
  initialError,
  nextPath = "",
}: {
  initialError?: string | null;
  nextPath?: string;
}) {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(initialError ?? null);
  const [activeQuick, setActiveQuick] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function submitCredentials(emailVal: string, passVal: string) {
    setError(null);
    const fd = new FormData();
    fd.set("identifier", emailVal);
    fd.set("password", passVal);
    fd.set("next", nextPath);

    startTransition(async () => {
      const res = await loginDemoAction(fd);
      if (res?.error) {
        setError(res.error);
        setActiveQuick(null);
      }
    });
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    setActiveQuick("manual");
    submitCredentials(identifier, password);
  }

  function handleQuickLogin(account: (typeof DEMO_ACCOUNTS)[number]) {
    setIdentifier(account.email);
    setPassword(account.password);
    setActiveQuick(account.key);
    submitCredentials(account.email, account.password);
  }

  return (
    <div className="space-y-5">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border-2 border-[#151515] bg-[#FF438F] p-4 text-sm text-white shadow-[4px_4px_0px_#151515]"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-black">Login Failed</p>
            <p className="text-xs font-semibold mt-0.5">{error}</p>
          </div>
        </div>
      )}

      <form onSubmit={handleFormSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="identifier" className="font-extrabold">
            Email or Username
          </Label>
          <div className="relative">
            <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground" />
            <Input
              id="identifier"
              name="identifier"
              type="text"
              required
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="student1@rvc.edu.in or student1"
              className="pl-10"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="password" className="font-extrabold">
            Password
          </Label>
          <div className="relative">
            <KeyRound className="absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground" />
            <Input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="pl-10 pr-11"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-3 top-2.5 rounded-xl border border-[#151515] bg-[#FAF7EF] p-1 text-[#151515] hover:bg-[#FFE500] cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        <Button
          type="submit"
          size="lg"
          variant="default"
          disabled={isPending}
          className="w-full"
        >
          {isPending && activeQuick === "manual" ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Zap className="h-4 w-4 fill-current" />
          )}
          Login to Student Stack
        </Button>
      </form>

      {/* Quick Demo Buttons */}
      <div className="space-y-2.5 pt-1">
        <p className="text-center text-xs font-black uppercase tracking-wider text-muted-foreground">
          Quick Demo Login
        </p>

        <div className="grid gap-2.5 sm:grid-cols-3">
          {DEMO_ACCOUNTS.map((acc) => (
            <Button
              key={acc.key}
              type="button"
              variant={acc.variant}
              size="sm"
              disabled={isPending}
              onClick={() => handleQuickLogin(acc)}
              className="w-full"
            >
              {isPending && activeQuick === acc.key ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <acc.icon className="h-3.5 w-3.5" />
              )}
              {acc.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Demo Credentials Box */}
      <div className="rounded-2xl border-2 border-[#151515] bg-[#FAF7EF] dark:bg-muted p-4 space-y-2.5 text-xs">
        <div className="flex items-center justify-between gap-2">
          <p className="font-black uppercase tracking-wider flex items-center gap-1.5">
            <Info className="h-4 w-4 text-[#8954F6]" />
            Demo Credentials
          </p>
          <span className="rounded-full border border-[#151515] bg-[#FFE500] px-2.5 py-0.5 text-[10px] font-black text-[#151515]">
            Temporary Demo Only
          </span>
        </div>

        <div className="grid gap-1.5 font-mono text-[11px]">
          <div className="flex items-center justify-between rounded-xl border border-[#151515] bg-card px-2.5 py-1.5">
            <span className="font-bold">admin@rvc.edu.in</span>
            <span>Admin@12345 · ADMIN</span>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-[#151515] bg-card px-2.5 py-1.5">
            <span className="font-bold">student1@rvc.edu.in</span>
            <span>Student@12345 · STUDENT</span>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-[#151515] bg-card px-2.5 py-1.5">
            <span className="font-bold">student2@rvc.edu.in</span>
            <span>Student@12345 · STUDENT</span>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-[#151515] bg-card px-2.5 py-1.5">
            <span className="font-bold">student3@rvc.edu.in</span>
            <span>Student@12345 · STUDENT</span>
          </div>
        </div>

        <p className="text-[11px] font-medium text-muted-foreground leading-relaxed">
          Public registration is disabled for this demonstration. Passwords are stored as salted scrypt hashes and roles come strictly from the database. Replace temporary credentials before public deployment.
        </p>
      </div>

      <p className="text-center text-xs font-semibold text-muted-foreground">
        <Link href="/terms" className="underline hover:text-foreground">
          Terms
        </Link>{" "}
        ·{" "}
        <Link href="/privacy" className="underline hover:text-foreground">
          Privacy Policy
        </Link>
      </p>
    </div>
  );
}
