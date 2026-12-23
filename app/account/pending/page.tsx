import Link from "next/link";
import { getCurrentProfile } from "@/lib/auth";
import { getPublicSupabaseConfig } from "@/lib/supabase/env";

export default async function PendingAccountPage() {
  if (!getPublicSupabaseConfig()) {
    return (
      <main className="flex min-h-screen items-center justify-center px-5 py-12">
        <section className="max-w-lg rounded-3xl border border-[#e4e3dc] bg-white p-7 shadow-sm">
          <h1 className="text-2xl font-semibold text-[#173a32]">
            Supabase setup is required
          </h1>
          <p className="mt-3 leading-7 text-[#69746d]">
            Add your Supabase URL and publishable key to .env.local, then
            restart Herald AI.
          </p>
          <Link className="mt-5 inline-flex text-sm font-semibold text-[#173a32] underline" href="/login">
            Open sign in
          </Link>
        </section>
      </main>
    );
  }

  const current = await getCurrentProfile();

  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-12">
      <section className="w-full max-w-lg rounded-3xl border border-[#e4e3dc] bg-white p-7 shadow-sm sm:p-10">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#173a32] text-lg font-bold text-[#e2c47e]">
          H
        </span>
        <p className="mt-8 text-xs font-bold uppercase tracking-[0.18em] text-[#78827b]">
          Account setup
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#173a32]">
          Your team profile is not ready yet
        </h1>
        <p className="mt-3 leading-7 text-[#69746d]">
          Your account is signed in, but it does not have a Herald AI team
          profile. Ask your church admin to check your invitation and profile
          setup.
        </p>
        {current?.user && (
          <p className="mt-4 rounded-xl bg-[#f5f5f1] px-4 py-3 text-sm text-[#59665e]">
            Signed in as {current.user.email}
          </p>
        )}
        <Link
          href="/login"
          className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl border border-[#d9ded9] px-4 text-sm font-semibold text-[#173a32] hover:bg-[#f5f5f1]"
        >
          Return to sign in
        </Link>
      </section>
    </main>
  );
}
