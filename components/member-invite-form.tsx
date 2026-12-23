"use client";

import { useActionState } from "react";
import { inviteMemberAction } from "@/app/actions/members";

export function MemberInviteForm() {
  const [state, formAction, pending] = useActionState(inviteMemberAction, null);

  return (
    <form
      action={formAction}
      className="rounded-2xl border border-[#e4e3dc] bg-white p-5 shadow-sm sm:p-6"
    >
      <h2 className="font-semibold text-[#173a32]">Invite a team member</h2>
      <p className="mt-1 text-sm leading-6 text-[#78827b]">
        They’ll receive an email link to activate their private account.
      </p>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        <label className="min-w-0 flex-1">
          <span className="sr-only">Member email address</span>
          <input
            autoComplete="email"
            className="min-h-12 w-full rounded-xl border border-[#dfe2dc] px-3.5 outline-none focus:border-[#638477] focus:ring-4 focus:ring-[#173a32]/10"
            name="email"
            placeholder="member@example.com"
            required
            type="email"
          />
        </label>
        <button
          className="min-h-12 shrink-0 rounded-xl bg-[#173a32] px-5 text-sm font-semibold text-white hover:bg-[#245146] disabled:opacity-60"
          disabled={pending}
          type="submit"
        >
          {pending ? "Sending invite…" : "Send invite"}
        </button>
      </div>
      {state?.error && (
        <p className="mt-3 text-sm text-red-700" role="alert">
          {state.error}
        </p>
      )}
      {state?.success && (
        <p className="mt-3 text-sm text-[#28583d]" role="status">
          {state.success}
        </p>
      )}
    </form>
  );
}
