import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { getCurrentProfile } from "@/lib/auth";
import { getPublicSupabaseConfig } from "@/lib/supabase/env";

type LoginPageProps = {
  searchParams: Promise<{ error?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const config = getPublicSupabaseConfig();
  if (!config) {
    return (
      <main className="flex min-h-screen items-center justify-center px-5 py-12">
        <section className="w-full max-w-lg rounded-3xl border border-[#e4e3dc] bg-white p-7 shadow-sm sm:p-10">
          <BrandMark />
          <p className="mt-8 text-xs font-bold uppercase tracking-[0.18em] text-[#78827b]">
            First-time setup
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#173a32]">
            Connect your Supabase project
          </h1>
          <p className="mt-3 leading-7 text-[#69746d]">
            Add the Supabase URL and publishable key to{" "}
            <code className="rounded bg-[#f2f1ec] px-1.5 py-0.5 text-sm text-[#173a32]">
              .env.local
            </code>{" "}
            then restart the development server.
          </p>
          <pre className="mt-5 overflow-x-auto rounded-2xl bg-[#f5f5f1] p-4 text-sm leading-6 text-[#34463e]">
            <code>
              NEXT_PUBLIC_SUPABASE_URL=...
              {"\n"}NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...
            </code>
          </pre>
          <p className="mt-5 text-sm text-[#69746d]">
            See the setup guide in README.md for the database migration and
            first admin account steps.
          </p>
        </section>
      </main>
    );
  }

  const current = await getCurrentProfile();
  if (current?.profile) {
    redirect("/dashboard");
  }
  if (current?.user) {
    redirect("/account/pending");
  }

  const { error } = await searchParams;

  return (
    <main className="grid min-h-screen lg:grid-cols-[1fr_0.85fr]">
      <section className="relative flex min-h-[38vh] flex-col justify-between overflow-hidden bg-[#173a32] px-6 py-7 text-white sm:px-10 lg:min-h-screen lg:px-14 lg:py-12">
        <div className="absolute -right-24 -top-20 h-80 w-80 rounded-full border border-white/10" />
        <div className="absolute -right-10 -top-6 h-52 w-52 rounded-full border border-[#d5aa52]/35" />
        <BrandMark inverse />
        <div className="relative z-10 max-w-xl pb-3 pt-10 lg:pb-12">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#e2c47e]">
            A creative home for your media team
          </p>
          <h1 className="mt-4 max-w-lg text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
            Share the good news beautifully.
          </h1>
          <p className="mt-5 max-w-md text-base leading-7 text-white/75">
            Bring your church identity, designs and everyday media work
            together in one calm, simple workspace.
          </p>
        </div>
        <p className="hidden text-sm text-white/50 lg:block">
          Made for the people behind the message.
        </p>
      </section>

      <section className="flex items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-md">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#78827b]">
            Team access
          </p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight text-[#173a32]">
            Welcome back
          </h2>
          <p className="mt-3 text-[#69746d]">
            Sign in with the account your admin invited.
          </p>
          {error === "invite" && (
            <p
              className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
              role="alert"
            >
              That invite link could not be verified. Ask your admin to send a
              new one.
            </p>
          )}
          <LoginForm />
          <p className="mt-7 text-center text-xs leading-5 text-[#78827b]">
            Herald AI is private to your church media team. New members are
            added by an admin.
          </p>
        </div>
      </section>
    </main>
  );
}

function BrandMark({ inverse = false }: { inverse?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <span
        aria-hidden="true"
        className={`flex h-11 w-11 items-center justify-center rounded-2xl text-lg font-bold ${
          inverse
            ? "bg-white/10 text-[#e2c47e]"
            : "bg-[#173a32] text-[#e2c47e]"
        }`}
      >
        H
      </span>
      <span
        className={`text-lg font-semibold tracking-tight ${
          inverse ? "text-white" : "text-[#173a32]"
        }`}
      >
        Herald AI
      </span>
    </div>
  );
}
