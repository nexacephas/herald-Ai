"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  BookOpen,
  Clock3,
  Home,
  Image as ImageIcon,
  LogOut,
  Music2,
  Palette,
  Plus,
  Sparkles,
  Sun,
  UserRound,
  UsersRound,
  X,
  Moon,
  type LucideIcon,
} from "lucide-react";
import { useTheme } from "next-themes";
import { signOutAction } from "@/app/actions/auth";
import type { Profile } from "@/lib/supabase/database.types";

type Sheet = "account" | "create" | null;

const createTools = [
  {
    label: "Flyer",
    description: "Design a church event flyer",
    icon: ImageIcon,
    href: "/create/flyer",
  },
  {
    label: "Lyric slides",
    description: "Prepare lyrics for projection",
    icon: Music2,
    href: "/create/lyrics",
  },
  {
    label: "Verse graphic",
    description: "Create a scripture graphic",
    icon: BookOpen,
    href: "/create/verse",
  },
  {
    label: "AI backgrounds",
    description: "Generate a reusable visual background",
    icon: Sparkles,
    href: "/create/backgrounds",
  },
  {
    label: "AI writing",
    description: "Draft captions and announcements",
    icon: Sparkles,
    href: "/create/writing",
  },
] satisfies Array<{
  label: string;
  description: string;
  icon: LucideIcon;
  href?: string;
}>;

export function AppShell({
  children,
  profile,
}: {
  children: ReactNode;
  profile: Profile;
}) {
  const pathname = usePathname();
  const [sheet, setSheet] = useState<Sheet>(null);
  const { resolvedTheme, setTheme } = useTheme();
  const isAdmin = profile.role === "admin";
  const pageTitle = getPageTitle(pathname);
  const activeTab = getActiveTab(pathname);

  useEffect(() => {
    if (!sheet) {
      return;
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setSheet(null);
      }
    }

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [sheet]);

  return (
    <div className="mx-auto min-h-dvh max-w-[80rem] bg-[#f6f5f1]">
      <header className="sticky top-0 z-30 border-b border-[#e7e6df] bg-[#f9f8f5]/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-[80rem] items-center gap-3 px-4 sm:px-6">
          <Link
            aria-label="Herald AI home"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d5aa52]"
            href="/dashboard"
          >
            <span
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-[0.65rem] bg-[#173a32] text-sm font-bold text-[#e2c47e]"
            >
              H
            </span>
          </Link>
          <p className="min-w-0 flex-1 truncate text-base font-semibold tracking-tight text-[#173a32]">
            {pageTitle}
          </p>
          <button
            aria-expanded={sheet === "account"}
            aria-label="Open profile menu"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#dfe2dc] bg-white text-sm font-semibold text-[#173a32] transition hover:bg-[#f1f3ee] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d5aa52]"
            onClick={() => setSheet("account")}
            type="button"
          >
            {getInitial(profile.display_name || profile.email)}
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[80rem] px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-4 sm:px-6 sm:pt-6 sm:pb-[calc(6.5rem+env(safe-area-inset-bottom))]">
        {children}
      </main>

      <nav
        aria-label="Primary navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#e5e5de] bg-[#fbfaf7]/95 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1 backdrop-blur"
      >
        <div
          className={`mx-auto grid h-16 max-w-2xl items-center px-2 ${
            isAdmin ? "grid-cols-5" : "grid-cols-3"
          }`}
        >
          <TabLink
            active={activeTab === "home"}
            href="/dashboard"
            icon={Home}
            label="Home"
          />
          <TabLink
            active={activeTab === "history"}
            href="/history"
            icon={Clock3}
            label="History"
          />
          <TabAction
            active={activeTab === "create"}
            expanded={sheet === "create"}
            icon={Plus}
            label="Create"
            onClick={() => setSheet("create")}
            raised
          />
          {isAdmin && (
            <>
              <TabLink
                active={activeTab === "brand"}
                href="/settings/brand"
                icon={Palette}
                label="Brand"
              />
              <TabLink
                active={activeTab === "team"}
                href="/settings/members"
                icon={UsersRound}
                label="Team"
              />
            </>
          )}
        </div>
      </nav>

      {sheet && (
        <div className="fixed inset-0 z-50 flex items-end justify-center">
          <button
            aria-label="Close sheet"
            className="absolute inset-0 bg-[#14221d]/45"
            onClick={() => setSheet(null)}
            type="button"
          />
          <section
            aria-labelledby="bottom-sheet-title"
            aria-modal="true"
            className="relative max-h-[85dvh] w-full max-w-xl overflow-y-auto rounded-t-3xl border border-[#e7e6df] bg-[#fbfaf7] px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-4 shadow-2xl animate-sheet-rise sm:px-7"
            role="dialog"
          >
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-[#d6d8d1]" />
            <div className="mb-5 flex items-center justify-between gap-4">
              <h2
                className="text-lg font-semibold text-[#173a32]"
                id="bottom-sheet-title"
              >
                {sheet === "account"
                  ? "Your profile"
                  : "Create something"}
              </h2>
              <button
                aria-label="Close sheet"
                className="flex h-11 w-11 items-center justify-center rounded-full text-[#59665e] hover:bg-[#eeeee8] focus-visible:outline-2 focus-visible:outline-[#d5aa52]"
                onClick={() => setSheet(null)}
                type="button"
              >
                <X aria-hidden="true" size={20} />
              </button>
            </div>

            {sheet === "account" && (
              <div>
                <div className="rounded-2xl bg-white p-4">
                  <p className="break-words font-semibold text-[#273831]">
                    {profile.display_name || profile.email}
                  </p>
                  <p className="mt-1 text-sm capitalize text-[#78827b]">
                    {profile.role}
                  </p>
                </div>
                <button
                  className="mt-2 flex min-h-12 w-full items-center gap-3 rounded-xl px-4 text-left font-semibold text-[#45564c] hover:bg-[#eeeee8] focus-visible:outline-2 focus-visible:outline-[#d5aa52]"
                  onClick={() =>
                    setTheme(resolvedTheme === "dark" ? "light" : "dark")
                  }
                  type="button"
                >
                  {resolvedTheme === "dark" ? (
                    <Sun aria-hidden="true" size={19} />
                  ) : (
                    <Moon aria-hidden="true" size={19} />
                  )}
                  Switch to {resolvedTheme === "dark" ? "light" : "dark"} mode
                </button>
                <form action={signOutAction} className="mt-3">
                  <button
                    className="flex min-h-12 w-full items-center gap-3 rounded-xl px-4 text-left font-semibold text-[#7b3d34] hover:bg-[#f5eae7] focus-visible:outline-2 focus-visible:outline-[#d5aa52]"
                    type="submit"
                  >
                    <LogOut aria-hidden="true" size={19} />
                    Sign out
                  </button>
                </form>
              </div>
            )}

            {sheet === "create" && (
              <div className="space-y-2">
                {createTools.map((tool) => {
                  const Icon = tool.icon;
                  const itemContent = (
                    <>
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#edf3ef] text-[#173a32]">
                        <Icon aria-hidden="true" size={20} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold text-[#273831]">
                          {tool.label}
                        </span>
                        <span className="mt-0.5 block text-sm text-[#78827b]">
                          {tool.description}
                        </span>
                      </span>
                      {tool.href ? (
                        <span aria-hidden="true" className="text-sm font-bold text-[#173a32]">
                          Open
                        </span>
                      ) : (
                        <span className="shrink-0 rounded-full bg-[#f2eedf] px-2.5 py-1 text-[11px] font-semibold text-[#75602c]">
                          Coming soon
                        </span>
                      )}
                    </>
                  );

                  return tool.href ? (
                    <Link
                      className="flex min-h-[4.25rem] items-center gap-3 rounded-2xl bg-white p-3 transition hover:bg-[#f2f4ef] focus-visible:outline-2 focus-visible:outline-[#d5aa52]"
                      href={tool.href}
                      key={tool.label}
                      onClick={() => setSheet(null)}
                    >
                      {itemContent}
                    </Link>
                  ) : (
                    <div
                      className="flex min-h-[4.25rem] items-center gap-3 rounded-2xl bg-white p-3"
                      key={tool.label}
                    >
                      {itemContent}
                    </div>
                  );
                })}
              </div>
            )}

          </section>
        </div>
      )}
    </div>
  );
}

function getPageTitle(pathname: string) {
  if (pathname.startsWith("/create/flyer")) {
    return "Flyer";
  }
  if (pathname.startsWith("/create/lyrics")) {
    return "Lyric slides";
  }
  if (pathname.startsWith("/create/verse")) {
    return "Verse graphic";
  }
  if (pathname.startsWith("/create/backgrounds")) {
    return "AI backgrounds";
  }
  if (pathname.startsWith("/create/writing")) {
    return "AI writing";
  }
  if (pathname.startsWith("/settings/brand")) {
    return "Brand kit";
  }
  if (pathname.startsWith("/settings/members")) {
    return "Team";
  }
  if (pathname.startsWith("/history")) {
    return "History";
  }
  if (pathname.startsWith("/account/password")) {
    return "Password";
  }
  return "Home";
}

function getActiveTab(pathname: string) {
  if (pathname.startsWith("/create")) {
    return "create";
  }
  if (pathname.startsWith("/settings/brand")) {
    return "brand";
  }
  if (pathname.startsWith("/settings/members")) {
    return "team";
  }
  if (pathname.startsWith("/history")) {
    return "history";
  }
  return "home";
}

function getInitial(value: string) {
  return value.trim().charAt(0).toUpperCase() || <UserRound aria-hidden="true" size={19} />;
}

function TabLink({
  active,
  href,
  icon: Icon,
  label,
}: {
  active: boolean;
  href: string;
  icon: LucideIcon;
  label: string;
}) {
  return (
    <Link
      aria-current={active ? "page" : undefined}
      className={`flex min-h-16 touch-manipulation flex-col items-center justify-center gap-1 rounded-xl px-1 text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#d5aa52] ${
        active ? "text-[#173a32]" : "text-[#7a837c] hover:text-[#34463e]"
      }`}
      href={href}
    >
      <Icon aria-hidden="true" size={20} strokeWidth={active ? 2.4 : 1.9} />
      <span>{label}</span>
    </Link>
  );
}

function TabAction({
  active,
  expanded,
  icon: Icon,
  label,
  onClick,
  raised = false,
}: {
  active: boolean;
  expanded?: boolean;
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  raised?: boolean;
}) {
  return (
    <button
      aria-expanded={expanded}
      aria-haspopup={label === "Create" ? "dialog" : undefined}
      className={`flex min-h-16 touch-manipulation flex-col items-center justify-center gap-1 rounded-xl px-1 text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#d5aa52] ${
        raised ? "-translate-y-1.5" : ""
      } ${active ? "text-[#173a32]" : "text-[#7a837c] hover:text-[#34463e]"}`}
      onClick={onClick}
      type="button"
    >
      <span
        className={
          raised
            ? "flex h-11 w-11 items-center justify-center rounded-full bg-[#173a32] text-white shadow-lg shadow-[#173a32]/20"
            : "flex h-5 items-center justify-center"
        }
      >
        <Icon
          aria-hidden="true"
          size={raised ? 23 : 20}
          strokeWidth={active || raised ? 2.4 : 1.9}
        />
      </span>
      <span>{label}</span>
    </button>
  );
}
