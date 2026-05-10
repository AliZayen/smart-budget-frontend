"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { clearSession, getAccessToken } from "@/lib/auth-storage";

type NavItem = {
  href: string;
  label: string;
  icon: string;
};

const NAV: NavItem[] = [
  { href: "/", label: "Home", icon: "🏠" },
  { href: "/transactions", label: "Transactions", icon: "💳" },
  { href: "/categories", label: "Categories", icon: "🏷" },
  { href: "/budget", label: "Budgets", icon: "📊" },
  { href: "/reports", label: "Reports", icon: "📈" },
  { href: "/user", label: "Account", icon: "👤" },
];

function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(href + "/");
}

function SidebarContent({
  pathname,
  onNavigate,
  onLogout,
}: {
  pathname: string;
  onNavigate?: () => void;
  onLogout: () => void;
}) {
  return (
    <div className="flex h-full flex-col bg-white">
      <div className="border-b border-neutral-200 px-5 py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2166E8] text-white shadow-sm">
            SB
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-extrabold tracking-tight text-[#111827]">
              Smart Budget
            </p>
            <p className="truncate text-xs font-medium text-neutral-500">Dashboard</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4">
        <ul className="space-y-1">
          {NAV.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold transition ${
                    active
                      ? "bg-[#eff6ff] text-[#1d4ed8] ring-1 ring-[#2166E8]/20"
                      : "text-neutral-700 hover:bg-neutral-50"
                  }`}
                >
                  <span className="text-base" aria-hidden>
                    {item.icon}
                  </span>
                  <span className="truncate">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-neutral-200 p-3">
        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-100"
        >
          <span aria-hidden>⎋</span>
          LOGOUT
        </button>
      </div>
    </div>
  );
}

export default function ConnectedLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const pathname = usePathname() ?? "/";
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    // If not authenticated, bounce to sign in.
    if (!getAccessToken()) {
      router.push("/auth/sign-in");
    }
  }, [pathname, router]);

  function handleLogout() {
    clearSession();
    router.push("/auth/sign-in");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-[#f3f4f6] text-neutral-900">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-72 border-r border-neutral-200 bg-white lg:block">
        <SidebarContent pathname={pathname} onLogout={handleLogout} />
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-neutral-200 bg-white px-4 py-3 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-neutral-200 bg-white text-xl text-neutral-700 shadow-sm"
          aria-label="Ouvrir le menu"
        >
          ☰
        </button>
        <div className="min-w-0 text-center">
          <p className="truncate text-sm font-extrabold text-[#111827]">Smart Budget</p>
          <p className="truncate text-[11px] font-medium text-neutral-500">Menu</p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex h-10 items-center justify-center rounded-xl border border-neutral-200 bg-white px-3 text-xs font-bold text-red-700 shadow-sm"
          aria-label="Logout"
        >
          LOGOUT
        </button>
      </header>

      {/* Mobile drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <button
            type="button"
            className="absolute inset-0 bg-black/30"
            aria-label="Fermer le menu"
            onClick={() => setMobileOpen(false)}
          />
          <div className="absolute left-0 top-0 h-full w-[82%] max-w-xs overflow-hidden rounded-r-2xl border-r border-neutral-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4">
              <p className="text-sm font-extrabold text-[#111827]">Navigation</p>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="text-2xl text-neutral-400 hover:text-neutral-700"
                aria-label="Fermer"
              >
                ×
              </button>
            </div>
            <SidebarContent
              pathname={pathname}
              onNavigate={() => setMobileOpen(false)}
              onLogout={handleLogout}
            />
          </div>
        </div>
      ) : null}

      {/* Main content */}
      <div className="lg:pl-72">
        <div className="min-h-[calc(100vh-56px)] lg:min-h-screen">{children}</div>
      </div>
    </div>
  );
}
