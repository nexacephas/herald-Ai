import Link from "next/link";
import type { ReactNode } from "react";
import { signOutAction } from "@/app/actions/auth";
import type { Profile } from "@/lib/supabase/database.types";

const navigation = [
  { href: "/dashboard", label: "Workspace", adminOnly: false },
  { href: "/settings/brand", label: "Brand kit", adminOnly: true },
  { href: "/settings/members", label: "Team", adminOnly: true },
];

export function AppShell({
  children,
  profile,
}: {
  children: ReactNode;
  profile: Profile;
}) {
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-[#e7e6df] bg-[#f9f8f5]/95 backdrop-blur">
        <div className="mx-auto flex min-h-[4.5rem] max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link className="flex shrink-0 items-center gap-2.5" href="/dashboard">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#173a32] text-base font-bold text-[#e2c47e]">
              H
            </span>
            <span className="text-base font-semibold tracking-tight text-[#173a32]">
              Herald AI
            </span>
          </Link>

          <nav
            aria-label="Main navigation"
            className="flex min-w-0 items-center gap-1 overflow-x-auto"
          >
            {navigation
              .filter(
                (item) =>
                  !item.adminOnly || profile.role === "admin",
              )
              .map((item) => (
                <Link
                  className="shrink-0 rounded-lg px-3 py-2 text-sm font-medium text-[#59665e] transition-colors hover:bg-white hover:text-[#173a32]"
                  href={item.href}
                  key={item.href}
                >
                  {item.label}
                </Link>
              ))}
          </nav>

          <div className="hidden items-center gap-3 sm:flex">
            <div className="text-right">
              <p className="max-w-40 truncate text-sm font-medium text-[#34463e]">
                {profile.display_name || profile.email}
              </p>
              <p className="text-[11px] capitalize text-[#78827b]">
                {profile.role}
              </p>
            </div>
            <form action={signOutAction}>
              <button
                className="min-h-10 rounded-xl border border-[#dfe2dc] bg-white px-3 text-xs font-semibold text-[#45564c] hover:bg-[#f4f4ef]"
                type="submit"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
        <div className="flex items-center justify-between border-t border-[#eeede7] px-4 py-2 sm:hidden">
          <span className="truncate text-xs text-[#78827b]">
            {profile.display_name || profile.email}
          </span>
          <form action={signOutAction}>
            <button className="px-2 py-1 text-xs font-semibold text-[#45564c]" type="submit">
              Sign out
            </button>
          </form>
        </div>
      </header>
      <main className="px-4 py-7 pb-12 sm:px-6 sm:py-9">{children}</main>
      <footer className="px-4 pb-6 text-center text-xs text-[#929a94]">
        Herald AI · Your church media workspace
      </footer>
    </div>
  );
}
