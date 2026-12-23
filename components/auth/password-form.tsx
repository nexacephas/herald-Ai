"use client";

import { useActionState } from "react";
import { updatePasswordAction } from "@/app/actions/auth";

export function PasswordForm() {
  const [state, formAction, pending] = useActionState(
    updatePasswordAction,
    null,
  );

  return (
    <form
      action={formAction}
      className="mt-7 rounded-2xl border border-[#e4e3dc] bg-white p-5 shadow-sm sm:p-7"
    >
      <label className="block">
        <span className="mb-2 block text-sm font-semibold text-[#34463e]">
          New password
        </span>
        <input
          autoComplete="new-password"
          className="min-h-12 w-full rounded-xl border border-[#dfe2dc] px-4 outline-none focus:border-[#638477] focus:ring-4 focus:ring-[#173a32]/10"
          minLength={10}
          name="password"
          required
          type="password"
        />
      </label>
      <label className="mt-5 block">
        <span className="mb-2 block text-sm font-semibold text-[#34463e]">
          Confirm password
        </span>
        <input
          autoComplete="new-password"
          className="min-h-12 w-full rounded-xl border border-[#dfe2dc] px-4 outline-none focus:border-[#638477] focus:ring-4 focus:ring-[#173a32]/10"
          minLength={10}
          name="confirmation"
          required
          type="password"
        />
      </label>
      {state?.error && (
        <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
          {state.error}
        </p>
      )}
      <button
        className="mt-6 min-h-12 w-full rounded-xl bg-[#173a32] px-5 text-sm font-semibold text-white hover:bg-[#245146] disabled:opacity-60"
        disabled={pending}
        type="submit"
      >
        {pending ? "Saving password…" : "Save password"}
      </button>
    </form>
  );
}
