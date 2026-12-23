"use client";

import { useActionState } from "react";
import { signInAction } from "@/app/actions/auth";

export function LoginForm() {
  const [state, formAction, pending] = useActionState(signInAction, null);

  return (
    <form action={formAction} className="mt-8 space-y-5">
      <label className="block">
        <span className="mb-2 block text-sm font-semibold text-[#34463e]">
          Email address
        </span>
        <input
          autoComplete="email"
          className="min-h-12 w-full rounded-xl border border-[#dfe2dc] bg-white px-4 text-base text-[#202b26] outline-none transition focus:border-[#638477] focus:ring-4 focus:ring-[#173a32]/10"
          name="email"
          placeholder="you@example.com"
          required
          type="email"
        />
      </label>
      <label className="block">
        <span className="mb-2 block text-sm font-semibold text-[#34463e]">
          Password
        </span>
        <input
          autoComplete="current-password"
          className="min-h-12 w-full rounded-xl border border-[#dfe2dc] bg-white px-4 text-base text-[#202b26] outline-none transition focus:border-[#638477] focus:ring-4 focus:ring-[#173a32]/10"
          name="password"
          required
          type="password"
        />
      </label>

      {state?.error && (
        <p
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          role="alert"
        >
          {state.error}
        </p>
      )}

      <button
        className="flex min-h-12 w-full items-center justify-center rounded-xl bg-[#173a32] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#245146] disabled:cursor-not-allowed disabled:opacity-60"
        disabled={pending}
        type="submit"
      >
        {pending ? "Signing you in…" : "Sign in"}
      </button>
    </form>
  );
}
