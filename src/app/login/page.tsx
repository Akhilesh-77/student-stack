import { Suspense } from "react";
import { Cpu, Recycle, ShieldCheck, Zap } from "lucide-react";
import { AuthForm } from "@/components/auth/auth-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const errorCode = typeof params.error === "string" ? params.error : undefined;
  const nextPath = typeof params.next === "string" ? params.next : "";

  let initialError: string | null = null;
  if (errorCode === "admin_only") {
    initialError =
      "Administrator access required. Student accounts cannot access /admin.";
  }

  return <AuthForm initialError={initialError} nextPath={nextPath} />;
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div className="min-h-[calc(100vh-4rem)] py-8 sm:py-12 px-4 sm:px-8 flex items-center justify-center">
      <div className="w-full max-w-5xl grid gap-6 lg:grid-cols-12 items-stretch">
        {/* Bright Yellow Neo-Pop Hero Block */}
        <div className="lg:col-span-6 pop-card rounded-3xl bg-[#FFE500] p-7 sm:p-9 text-[#151515] flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border-2 border-[#151515] bg-white px-3.5 py-1 text-xs font-black shadow-[3px_3px_0px_#151515]">
              <Zap className="h-4 w-4 fill-current text-[#FF438F]" />
              Student Stack · Demo Mode
            </div>

            <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-[1.05]">
              Share More.
              <br />
              Waste Less.
            </h1>

            <p className="text-sm sm:text-base font-bold text-[#151515]/85 leading-relaxed">
              Sign in with a predefined campus demo account to buy, sell, rent, borrow, swap, or donate academic resources across RVCE.
            </p>
          </div>

          {/* Playful Pop-Comic Feature Badges */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-2xl border-2 border-[#151515] bg-[#36DDA5] p-3.5 shadow-[4px_4px_0px_#151515]">
              <Recycle className="h-5 w-5 mb-1.5" />
              <p className="text-xs font-black">6 Exchange Modes</p>
            </div>
            <div className="rounded-2xl border-2 border-[#151515] bg-[#FF438F] text-white p-3.5 shadow-[4px_4px_0px_#151515]">
              <Cpu className="h-5 w-5 mb-1.5" />
              <p className="text-xs font-black">StackMate AI</p>
            </div>
            <div className="rounded-2xl border-2 border-[#151515] bg-[#20C5DC] p-3.5 shadow-[4px_4px_0px_#151515]">
              <ShieldCheck className="h-5 w-5 mb-1.5" />
              <p className="text-xs font-black">DB Role Guard</p>
            </div>
          </div>
        </div>

        {/* Colorful Login Card */}
        <div className="lg:col-span-6">
          <Card className="h-full">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-[#151515] bg-[#FFE500] text-[#151515] shadow-[3px_3px_0px_#151515]">
                  <Zap className="h-5 w-5 fill-current" />
                </div>
                <div>
                  <CardTitle className="text-2xl font-black">
                    Welcome Back!
                  </CardTitle>
                  <CardDescription>
                    Enter demo credentials or tap a quick-login role button.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Suspense
                fallback={
                  <div className="h-80 animate-pulse rounded-2xl bg-muted" />
                }
              >
                <LoginContent searchParams={searchParams} />
              </Suspense>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
