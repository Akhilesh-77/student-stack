import { Suspense } from "react";
import Link from "next/link";
import { Zap } from "lucide-react";
import { getCurrentAuthContext } from "@/lib/auth";
import {
  getUnreadNotificationCount,
  listUserConversations,
} from "@/lib/data-store";
import { NavbarClient, type NavbarUser } from "@/components/layout/navbar-client";

function NavbarFallback() {
  return (
    <aside className="hidden lg:flex lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:w-64 lg:flex-col border-r-[2.5px] border-[#151515] bg-card px-4 py-5">
      <Link href="/" className="flex items-center gap-2.5 px-1">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#151515] bg-[#FFE500] text-[#151515] shadow-[3px_3px_0px_#151515]">
          <Zap className="h-5 w-5 fill-current" />
        </div>
        <div className="leading-none">
          <span className="text-lg font-black text-foreground">Student</span>
          <span className="ml-1 text-lg font-black text-[#FF438F]">Stack</span>
        </div>
      </Link>
    </aside>
  );
}

async function NavbarWithUser() {
  const ctx = await getCurrentAuthContext();
  if (!ctx) {
    return <NavbarClient user={null} />;
  }

  const [unreadNotifications, convData] = await Promise.all([
    getUnreadNotificationCount(ctx.userId),
    listUserConversations(ctx.userId),
  ]);

  const navUser: NavbarUser = {
    id: ctx.userId,
    full_name: ctx.profile.full_name,
    avatar_url: ctx.profile.avatar_url,
    isAdmin: ctx.isAdmin,
    unreadNotifications,
    unreadMessages: convData.unreadTotal,
  };

  return <NavbarClient user={navUser} />;
}

export function Navbar() {
  return (
    <Suspense fallback={<NavbarFallback />}>
      <NavbarWithUser />
    </Suspense>
  );
}
