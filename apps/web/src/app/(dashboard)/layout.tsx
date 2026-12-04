"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { apiRequest } from "@/services/api";

const navigation = [
  { name: "Dashboard", href: "/dashboard", icon: "▦" },
  { name: "Projects", href: "/projects", icon: "▣" },
  { name: "Tasks", href: "/tasks", icon: "✓" },
  { name: "Teams", href: "/teams", icon: "♧" },
  { name: "Analytics", href: "/analytics", icon: "▤" },
  { name: "Organizations", href: "/organizations", icon: "⌂" },
  { name: "Audit Logs", href: "/audit-logs", icon: "◷" },
  { name: "Settings", href: "/settings", icon: "⚙" },
];

export default function DashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const router = useRouter();
  const pathname = usePathname();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    if (!sessionStorage.getItem("accessToken")) {
      router.replace("/login");
    } else {
      setChecking(false);
    }
  }, [router]);

  async function handleLogout() {
    const refreshToken = sessionStorage.getItem("refreshToken");

    try {
      if (refreshToken) {
        await apiRequest("/auth/logout", {
          method: "POST",
          body: JSON.stringify({ refreshToken }),
        });
      }
    } catch {
      // Clear local session even if the API request fails.
    }

    sessionStorage.clear();
    router.replace("/login");
  }

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center text-slate-500">
        Loading workspace...
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-slate-100">
      <aside className="flex w-64 shrink-0 flex-col bg-slate-950 p-5 text-white">
        <div className="mb-10">
          <h1 className="text-2xl font-bold">WorkSpace.</h1>
          <p className="mt-1 text-xs text-slate-400">Management Platform</p>
        </div>

        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Workspace
        </p>

        <nav className="flex-1 space-y-2">
          {navigation.map((item) => {
            const active = pathname === item.href;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-lg px-4 py-3 text-sm transition ${
                  active
                    ? "bg-indigo-600 text-white"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <span>{item.icon}</span>
                {item.name}
              </Link>
            );
          })}
        </nav>

        <button
          onClick={handleLogout}
          className="mt-6 rounded-lg border border-slate-700 px-4 py-3 text-left text-sm text-slate-300 hover:bg-slate-800 hover:text-white"
        >
          ↪ Sign out
        </button>
      </aside>

      <main className="min-w-0 flex-1">
        <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-8">
          <h2 className="font-semibold text-slate-800">Workspace</h2>
          <span className="text-sm text-slate-500">Project Management</span>
        </header>

        <div className="p-6 md:p-8">{children}</div>
      </main>
    </div>
  );
}