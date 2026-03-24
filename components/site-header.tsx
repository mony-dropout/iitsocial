"use client";

import { useAppShell } from "@/components/providers";
import { Bell, LogOut, Menu, Search, TrendingUp } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const links = [
  { href: "/", label: "iitsocial.com" },
  { href: "/search", label: "search for a student", icon: Search },
  { href: "/trending", label: "trending profiles", icon: TrendingUp },
  { href: "/all-posts", label: "all posts" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, unreadCount, openAuthModal, logout } = useAppShell();

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[--line] bg-[--glass] backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4 px-4 py-3 lg:px-8">
          <div className="flex items-center gap-3 md:hidden">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-2xl border border-[--line] bg-white/80 shadow-sm"
              aria-label="Open navigation"
            >
              <Image src="/logo.png" alt="IITSocial logo" width={42} height={42} className="h-9 w-9 rounded-xl object-cover" />
            </button>
          </div>

          <nav className="hidden items-center gap-2 md:flex">
            {links.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                    active
                      ? "bg-[--foreground] text-white shadow-sm"
                      : "text-[--foreground] hover:bg-white/80"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            {user ? (
              <>
                <Link
                  href="/notifications"
                  className="relative flex h-11 w-11 items-center justify-center rounded-full border border-[--line] bg-white/85 text-[--foreground] transition hover:border-[--gold]"
                  aria-label="Notifications"
                >
                  <Bell className="h-5 w-5" />
                  {unreadCount > 0 ? (
                    <span className="absolute right-0 top-0 min-w-5 rounded-full bg-[--gold] px-1.5 py-0.5 text-[10px] font-bold text-black">
                      {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                  ) : null}
                </Link>
                <Link
                  href={`/u/${user.username}`}
                  className="rounded-full border border-[--line] bg-white/85 px-4 py-2 text-sm font-semibold text-[--foreground] transition hover:border-[--gold]"
                >
                  {user.username}
                </Link>
              </>
            ) : (
              <button
                type="button"
                onClick={() => void openAuthModal("signup")}
                className="rounded-full border border-[--line] bg-white/85 px-4 py-2 text-sm font-semibold uppercase tracking-[0.12em] text-[--foreground] transition hover:border-[--gold]"
              >
                LOGIN/SIGN UP
              </button>
            )}
          </div>
        </div>
      </header>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm md:hidden">
          <div className="h-full w-[84%] max-w-sm border-r border-[--line] bg-[--card] px-5 py-5 shadow-2xl">
            <div className="mb-8 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-3 rounded-full border border-[--line] bg-white/85 px-3 py-2"
              >
                <Image src="/logo.png" alt="IITSocial logo" width={36} height={36} className="h-9 w-9 rounded-xl object-cover" />
                <span className="font-semibold text-[--foreground]">menu</span>
              </button>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-full border border-[--line] p-2 text-[--muted]"
                aria-label="Close menu"
              >
                <Menu className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3">
              {links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-[1.3rem] border border-[--line] bg-white/80 px-4 py-4 text-lg font-semibold text-[--foreground]"
                >
                  {link.label}
                </Link>
              ))}

              {user ? (
                <>
                  <Link
                    href={`/u/${user.username}`}
                    onClick={() => setMobileOpen(false)}
                    className="block rounded-[1.3rem] border border-[--line] bg-white/80 px-4 py-4 text-lg font-semibold text-[--foreground]"
                  >
                    {user.username}
                  </Link>
                  <Link
                    href="/notifications"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-between rounded-[1.3rem] border border-[--line] bg-white/80 px-4 py-4 text-lg font-semibold text-[--foreground]"
                  >
                    <span>notifications</span>
                    <span className="inline-flex items-center gap-2">
                      <Bell className="h-5 w-5" />
                      {unreadCount > 0 ? <span className="text-sm text-[--gold-deep]">{unreadCount}</span> : null}
                    </span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      void logout();
                    }}
                    className="flex w-full items-center justify-between rounded-[1.3rem] border border-[--line] bg-white/80 px-4 py-4 text-left text-lg font-semibold text-[--foreground]"
                  >
                    <span>logout</span>
                    <LogOut className="h-5 w-5" />
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    void openAuthModal("signup");
                  }}
                  className="w-full rounded-[1.3rem] border border-[--line] bg-white/80 px-4 py-4 text-left text-lg font-semibold text-[--foreground]"
                >
                  LOGIN/SIGN UP
                </button>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
