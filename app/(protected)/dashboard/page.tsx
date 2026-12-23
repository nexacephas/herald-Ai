import Link from "next/link";
import { requireCurrentProfile } from "@/lib/auth";

export default async function DashboardPage() {
  const { profile, supabase } = await requireCurrentProfile();
  const { data: settings, error } = await supabase
    .from("church_settings")
    .select("name, primary_color, secondary_color")
    .eq("id", true)
    .maybeSingle();

  if (error) {
    throw new Error(`Could not load church settings: ${error.message}`);
  }

  return (
    <div className="mx-auto max-w-6xl">
      <section className="overflow-hidden rounded-3xl bg-[#173a32] px-6 py-8 text-white sm:px-9 sm:py-10">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#e2c47e]">
          Your creative workspace
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
          {settings?.name ? `Welcome to ${settings.name}` : "Welcome to Herald AI"}
        </h1>
        <p className="mt-3 max-w-xl leading-7 text-white/75">
          Set up your church identity once. Your team will be able to create
          consistent media from it as we build out your workspace.
        </p>
        {settings && (
          <div className="mt-6 flex items-center gap-3">
            <span
              className="h-7 w-7 rounded-full border border-white/30"
              style={{ backgroundColor: settings.primary_color }}
              title="Primary brand colour"
            />
            <span
              className="h-7 w-7 rounded-full border border-white/30"
              style={{ backgroundColor: settings.secondary_color }}
              title="Secondary brand colour"
            />
            <span className="text-sm text-white/75">Your brand colours</span>
          </div>
        )}
      </section>

      <section className="mt-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#78827b]">
              Your workspace
            </p>
            <h2 className="mt-1 text-xl font-semibold text-[#173a32]">
              Make something for your community
            </h2>
          </div>
          {settings?.name ? (
            <span className="rounded-full bg-[#e6efe9] px-3 py-1.5 text-xs font-semibold text-[#24523e]">
              Brand kit saved
            </span>
          ) : (
            <span className="rounded-full bg-[#f6edd7] px-3 py-1.5 text-xs font-semibold text-[#765b1d]">
              Brand kit not set up
            </span>
          )}
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {settings?.name ? (
            <SetupCard
              number="01"
              title="Create a flyer"
              description="Choose a church event template, add your details and export a ready-to-share PNG."
              href="/create/flyer"
              action="Open flyer studio"
            />
          ) : profile.role === "admin" ? (
            <SetupCard
              number="01"
              title="Set up your brand kit"
              description="Add your church name, logo, colours, service times and contact details."
              href="/settings/brand"
              action="Open brand kit"
            />
          ) : (
            <div className="rounded-2xl border border-[#e4e3dc] bg-white p-5 shadow-sm sm:p-6">
              <span className="text-xs font-bold tracking-[0.15em] text-[#80652a]">
                ADMIN SETUP
              </span>
              <h3 className="mt-3 font-semibold text-[#173a32]">
                Your brand kit is being prepared
              </h3>
              <p className="mt-2 text-sm leading-6 text-[#69746d]">
                An admin needs to add your church identity before the flyer
                studio is ready to use.
              </p>
            </div>
          )}
          {settings?.name ? (
            <div className="rounded-2xl border border-dashed border-[#d7d9d2] bg-white/50 p-5 sm:p-6">
              <span className="text-xs font-bold tracking-[0.15em] text-[#9aa19b]">
                COMING NEXT
              </span>
              <h3 className="mt-3 font-semibold text-[#536159]">
                More tools for your team
              </h3>
              <p className="mt-2 text-sm leading-6 text-[#7b857e]">
                Lyric slides, verse graphics, reusable design history and more
                are planned for upcoming phases.
              </p>
            </div>
          ) : profile.role === "admin" ? (
            <div className="rounded-2xl border border-dashed border-[#d7d9d2] bg-white/50 p-5 sm:p-6">
              <span className="text-xs font-bold tracking-[0.15em] text-[#9aa19b]">
                NEXT STEP
              </span>
              <h3 className="mt-3 font-semibold text-[#536159]">
                Invite your media team
              </h3>
              <p className="mt-2 text-sm leading-6 text-[#7b857e]">
                Once your brand kit is ready, invite members from the Team tab.
              </p>
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}

function SetupCard({
  number,
  title,
  description,
  href,
  action,
}: {
  number: string;
  title: string;
  description: string;
  href: string;
  action: string;
}) {
  return (
    <article className="rounded-2xl border border-[#e4e3dc] bg-white p-5 shadow-sm sm:p-6">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#f4efdf] text-sm font-bold text-[#80652a]">
        {number}
      </span>
      <h3 className="mt-4 text-lg font-semibold text-[#173a32]">{title}</h3>
      <p className="mt-2 min-h-12 text-sm leading-6 text-[#69746d]">
        {description}
      </p>
      <Link
        href={href}
        className="mt-5 inline-flex min-h-11 items-center justify-center rounded-xl bg-[#173a32] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#245146] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d5aa52]"
      >
        {action}
      </Link>
    </article>
  );
}
