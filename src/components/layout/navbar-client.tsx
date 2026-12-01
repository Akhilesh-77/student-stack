"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore, useState } from "react";
import { useTheme } from "next-themes";
import {
  Bell,
  Bookmark,
  Compass,
  Grid2x2,
  Home,
  Inbox,
  LayoutDashboard,
  Leaf,
  LogIn,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Package,
  PlusCircle,
  Shield,
  Sun,
  User,
  X,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { signOutAction } from "@/app/auth/actions";
import { InstallAppButton } from "@/components/pwa/pwa-provider";

export interface NavbarUser {
  id: string;
  full_name: string;
  avatar_url: string | null;
  isAdmin: boolean;
  unreadNotifications: number;
  unreadMessages: number;
}

export function NavbarClient({ user }: { user: NavbarUser | null }) {
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const mainNav = [
    { href: "/", label: "Home", icon: Home },
    { href: "/explore", label: "Explore", icon: Compass },
    { href: "/categories", label: "Categories", icon: Grid2x2 },
    ...(user
      ? [
          { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
          { href: "/my-listings", label: "My Listings", icon: Package },
          { href: "/requests/sent", label: "Requests", icon: Inbox },
          {
            href: "/messages",
            label: "Messages",
            icon: MessageSquare,
            badge: user.unreadMessages,
          },
        ]
      : []),
    { href: "/impact", label: "Impact", icon: Leaf },
    ...(user?.isAdmin
      ? [{ href: "/admin", label: "Admin Console", icon: Shield }]
      : []),
  ];

  const toolsNav = user
    ? [
        { href: "/listings/new", label: "List an Item", icon: PlusCircle },
        { href: "/saved", label: "Saved Items", icon: Bookmark },
        {
          href: "/notifications",
          label: "Notifications",
          icon: Bell,
          badge: user.unreadNotifications,
        },
      ]
    : [
        { href: "/listings/new", label: "List an Item", icon: PlusCircle },
        { href: "/login", label: "Demo Login", icon: LogIn },
      ];

  function isActive(href: string) {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  }

  return (
    <>
      {/* DESKTOP FIXED LEFT SIDEBAR */}
      <aside className="hidden lg:flex lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:w-64 lg:flex-col lg:justify-between border-r-[2.5px] border-[#151515] dark:border-[#FAF7EF] bg-card px-4 py-5 overflow-y-auto">
        <div className="space-y-6">
          {/* Logo Header */}
          <div className="flex items-center justify-between gap-2 px-1">
            <Link href="/" className="flex items-center gap-2.5 group">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#151515] bg-[#FFE500] text-[#151515] shadow-[3px_3px_0px_#151515] transition-transform group-hover:-rotate-6">
                <Zap className="h-5 w-5 fill-current" />
              </div>
              <div className="leading-none">
                <span className="text-lg font-black tracking-tight text-foreground">
                  Student
                </span>
                <span className="ml-1 text-lg font-black tracking-tight text-[#FF438F]">
                  Stack
                </span>
              </div>
            </Link>

            <button
              type="button"
              onClick={() =>
                setTheme(resolvedTheme === "dark" ? "light" : "dark")
              }
              aria-label="Toggle color theme"
              className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#151515] dark:border-[#FAF7EF] bg-[#FAF7EF] dark:bg-muted text-foreground hover:bg-[#FFE500] hover:text-[#151515] cursor-pointer transition-colors"
            >
              {mounted && resolvedTheme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
          </div>

          {/* Primary Nav */}
          <nav className="space-y-1.5" aria-label="Main Navigation">
            {mainNav.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5 text-sm font-extrabold transition-all",
                    active
                      ? "bg-[#FFE500] text-[#151515] border-2 border-[#151515] shadow-[4px_4px_0px_#151515]"
                      : "text-foreground/85 hover:bg-muted border-2 border-transparent"
                  )}
                >
                  <span className="flex items-center gap-3">
                    <item.icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.badge && item.badge > 0 ? (
                    <span className="rounded-full border border-[#151515] bg-[#FF438F] px-2 py-0.5 text-[10px] font-black text-white">
                      {item.badge > 99 ? "99+" : item.badge}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </nav>

          {/* Tools Section */}
          <div className="border-t-2 border-border/30 pt-4 space-y-1.5">
            <p className="px-3 text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground">
              Tools
            </p>
            {toolsNav.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center justify-between gap-2 rounded-2xl px-3.5 py-2 text-sm font-bold transition-all",
                    active
                      ? "bg-[#36DDA5] text-[#151515] border-2 border-[#151515] shadow-[3px_3px_0px_#151515]"
                      : "text-foreground/80 hover:bg-muted border-2 border-transparent"
                  )}
                >
                  <span className="flex items-center gap-3">
                    <item.icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {"badge" in item && item.badge && item.badge > 0 ? (
                    <span className="rounded-full border border-[#151515] bg-[#FFE500] px-2 py-0.5 text-[10px] font-black text-[#151515]">
                      {item.badge > 9 ? "9+" : item.badge}
                    </span>
                  ) : null}
                </Link>
              );
            })}
            <div className="px-2 pt-1">
              <InstallAppButton className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border-2 border-[#151515] bg-[#20C5DC] px-3 py-2 text-xs font-black text-[#151515] shadow-[3px_3px_0px_#151515] cursor-pointer" />
            </div>
          </div>
        </div>

        {/* Bottom Profile Box (FoodScan POP reference style) */}
        <div className="pt-4">
          {user ? (
            <div className="rounded-2xl border-2 border-[#151515] dark:border-[#FAF7EF] bg-[#FAF7EF] dark:bg-muted p-3 shadow-[4px_4px_0px_#151515] dark:shadow-[4px_4px_0px_#000000] flex items-center justify-between gap-2">
              <Link href="/profile" className="flex items-center gap-2.5 min-w-0 flex-1">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#151515] bg-[#FFE500] text-[#151515]">
                  <Zap className="h-5 w-5 fill-current" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-black text-foreground">
                    {user.full_name.split(" ")[0]}
                  </p>
                  <p className="truncate text-[11px] font-semibold text-muted-foreground">
                    Profile &amp; settings
                  </p>
                </div>
              </Link>
              <form action={signOutAction}>
                <button
                  type="submit"
                  title="Sign out"
                  aria-label="Sign out"
                  className="flex h-8 w-8 items-center justify-center rounded-xl border-2 border-[#151515] bg-card text-foreground hover:bg-[#FF438F] hover:text-white cursor-pointer transition-colors"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </form>
            </div>
          ) : (
            <Link
              href="/login"
              className="flex items-center gap-3 rounded-2xl border-2 border-[#151515] bg-[#FFE500] p-3 text-[#151515] shadow-[4px_4px_0px_#151515] hover:-translate-y-0.5 transition-transform"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#151515] bg-white">
                <LogIn className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-black">Demo Login</p>
                <p className="text-[11px] font-bold opacity-80">
                  Admin &amp; Student accounts
                </p>
              </div>
            </Link>
          )}
        </div>
      </aside>

      {/* MOBILE TOP BAR (App-like header, NOT shrunk desktop sidebar) */}
      <header className="sticky top-0 z-40 border-b-[2.5px] border-[#151515] dark:border-[#FAF7EF] bg-card lg:hidden">
        <div className="flex h-15 items-center justify-between gap-2 px-4">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#151515] bg-[#FFE500] text-[#151515] shadow-[3px_3px_0px_#151515]">
              <Zap className="h-4 w-4 fill-current" />
            </div>
            <div className="leading-none">
              <span className="text-base font-black text-foreground">Student</span>
              <span className="ml-1 text-base font-black text-[#FF438F]">Stack</span>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setTheme(resolvedTheme === "dark" ? "light" : "dark")
              }
              aria-label="Toggle color theme"
              className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#151515] dark:border-[#FAF7EF] bg-[#FAF7EF] dark:bg-muted cursor-pointer"
            >
              {mounted && resolvedTheme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            {user ? (
              <Link
                href="/notifications"
                aria-label="Notifications"
                className="relative flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#151515] dark:border-[#FAF7EF] bg-[#FAF7EF] dark:bg-muted"
              >
                <Bell className="h-4 w-4" />
                {user.unreadNotifications > 0 && (
                  <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full border border-[#151515] bg-[#FF438F] px-1 text-[10px] font-black text-white">
                    {user.unreadNotifications}
                  </span>
                )}
              </Link>
            ) : (
              <Link
                href="/login"
                className="rounded-full border-2 border-[#151515] bg-[#FFE500] px-3.5 py-1.5 text-xs font-black text-[#151515] shadow-[3px_3px_0px_#151515]"
              >
                Login
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle menu"
              className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#151515] dark:border-[#FAF7EF] bg-card cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="border-t-2 border-[#151515] bg-card px-4 py-4 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              {mainNav.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    "flex items-center gap-2 rounded-xl border-2 border-[#151515] px-3 py-2 text-xs font-extrabold",
                    isActive(link.href)
                      ? "bg-[#FFE500] text-[#151515] shadow-[3px_3px_0px_#151515]"
                      : "bg-[#FAF7EF] dark:bg-muted text-foreground"
                  )}
                >
                  <link.icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{link.label}</span>
                </Link>
              ))}
              {user && (
                <Link
                  href="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 rounded-xl border-2 border-[#151515] bg-[#FAF7EF] dark:bg-muted px-3 py-2 text-xs font-extrabold"
                >
                  <User className="h-4 w-4 shrink-0" />
                  Profile
                </Link>
              )}
              <Link
                href="/saved"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 rounded-xl border-2 border-[#151515] bg-[#FAF7EF] dark:bg-muted px-3 py-2 text-xs font-extrabold"
              >
                <Bookmark className="h-4 w-4 shrink-0" />
                Saved
              </Link>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-border/30">
              <InstallAppButton className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#151515] bg-[#36DDA5] px-3 py-1.5 text-xs font-black text-[#151515] shadow-[3px_3px_0px_#151515] cursor-pointer" />
              {user && (
                <form action={signOutAction}>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#151515] bg-[#FF438F] px-3 py-1.5 text-xs font-black text-white shadow-[3px_3px_0px_#151515] cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign Out
                  </button>
                </form>
              )}
            </div>
          </div>
        )}
      </header>

      {/* MOBILE BOTTOM APP NAVIGATION */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="fixed bottom-0 inset-x-0 z-40 border-t-[2.5px] border-[#151515] dark:border-[#FAF7EF] bg-card lg:hidden pb-safe"
      >
        <div className="mx-auto grid max-w-md grid-cols-5 px-2 pt-2">
          <Link
            href="/"
            className={cn(
              "flex flex-col items-center gap-0.5 py-1 text-[11px] font-extrabold",
              pathname === "/" ? "text-[#151515] dark:text-[#FFE500]" : "text-muted-foreground"
            )}
          >
            <div className={cn("rounded-xl px-2.5 py-1", pathname === "/" && "bg-[#FFE500] border-2 border-[#151515] text-[#151515]")}>
              <Home className="h-4 w-4" />
            </div>
            Home
          </Link>
          <Link
            href="/explore"
            className={cn(
              "flex flex-col items-center gap-0.5 py-1 text-[11px] font-extrabold",
              pathname.startsWith("/explore") ? "text-[#151515] dark:text-[#FFE500]" : "text-muted-foreground"
            )}
          >
            <div className={cn("rounded-xl px-2.5 py-1", pathname.startsWith("/explore") && "bg-[#FFE500] border-2 border-[#151515] text-[#151515]")}>
              <Compass className="h-4 w-4" />
            </div>
            Explore
          </Link>
          <Link
            href={user ? "/listings/new" : "/login"}
            className="flex flex-col items-center gap-0.5 py-1 text-[11px] font-black text-foreground"
          >
            <div className="rounded-xl border-2 border-[#151515] bg-[#36DDA5] px-2.5 py-1 text-[#151515] shadow-[2px_2px_0px_#151515]">
              <PlusCircle className="h-4 w-4" />
            </div>
            List
          </Link>
          <Link
            href={user ? "/messages" : "/categories"}
            className={cn(
              "relative flex flex-col items-center gap-0.5 py-1 text-[11px] font-extrabold",
              pathname.startsWith("/messages") ? "text-[#151515] dark:text-[#FFE500]" : "text-muted-foreground"
            )}
          >
            <div className={cn("rounded-xl px-2.5 py-1", pathname.startsWith("/messages") && "bg-[#FFE500] border-2 border-[#151515] text-[#151515]")}>
              <MessageSquare className="h-4 w-4" />
            </div>
            {user ? "Chat" : "Topics"}
            {user && user.unreadMessages > 0 && (
              <span className="absolute right-3 top-0.5 h-2.5 w-2.5 rounded-full border border-[#151515] bg-[#FF438F]" />
            )}
          </Link>
          <Link
            href={user ? (user.isAdmin ? "/admin" : "/dashboard") : "/login"}
            className={cn(
              "flex flex-col items-center gap-0.5 py-1 text-[11px] font-extrabold",
              pathname.startsWith("/dashboard") || pathname.startsWith("/admin")
                ? "text-[#151515] dark:text-[#FFE500]"
                : "text-muted-foreground"
            )}
          >
            <div
              className={cn(
                "rounded-xl px-2.5 py-1",
                (pathname.startsWith("/dashboard") || pathname.startsWith("/admin")) &&
                  "bg-[#FFE500] border-2 border-[#151515] text-[#151515]"
              )}
            >
              <LayoutDashboard className="h-4 w-4" />
            </div>
            {user ? (user.isAdmin ? "Admin" : "Hub") : "Login"}
          </Link>
        </div>
      </nav>
    </>
  );
}
