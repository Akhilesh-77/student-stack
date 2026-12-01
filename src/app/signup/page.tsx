import Link from "next/link";
import { Lock, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = {
  title: "Demo Access Only",
};

export default function SignupPage() {
  return (
    <div className="min-h-[calc(100vh-4rem)] py-12 px-4 flex items-center justify-center">
      <Card className="w-full max-w-md text-center">
        <CardHeader className="space-y-3">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#151515] bg-[#FFE500] text-[#151515] shadow-[4px_4px_0px_#151515]">
            <Lock className="h-6 w-6" />
          </div>
          <CardTitle className="text-2xl font-black">
            Public Registration Disabled
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <p className="text-sm font-medium text-muted-foreground leading-relaxed">
            For this campus demonstration, public signups are disabled. Use one of the predefined Student or Admin demonstration accounts on the login page.
          </p>
          <Button asChild size="lg" variant="yellow" className="w-full">
            <Link href="/login">
              <Zap className="h-4 w-4 fill-current" />
              Go to Demo Login
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
