"use client";

import { useActionState } from "react";
import { updateMemberRoleAction } from "@/app/actions/members";
import type { Role } from "@/lib/supabase/database.types";

export function MemberRoleForm({
  memberId,
  currentRole,
  isCurrentUser,
}: {
  memberId: string;
  currentRole: Role;
  isCurrentUser: boolean;
}) {
  const [state, formAction, pending] = useActionState(
    updateMemberRoleAction,
    null,
  );

  return (
    <form
      action={formAction}
      className="flex flex-wrap items-center gap-2 sm:justify-end"
    >
      <input name="member_id" type="hidden" value={memberId} />
      <select
        aria-label="Member role"
        className="min-h-10 rounded-lg border border-[#dfe2dc] bg-white px-2.5 text-sm text-[#34463e] outline-none focus:border-[#638477] disabled:bg-[#f5f5f1] disabled:text-[#78827b]"
        defaultValue={currentRole}
        disabled={isCurrentUser}
        name="role"
      >
        <option value="member">Member</option>
        <option value="admin">Admin</option>
      </select>
      <button
        className="min-h-10 rounded-lg border border-[#dfe2dc] px-3 text-xs font-semibold text-[#45564c] hover:bg-[#f5f5f1] disabled:opacity-50"
        disabled={pending || isCurrentUser}
        type="submit"
      >
        {pending ? "Saving…" : "Save role"}
      </button>
      {state?.error && (
        <span className="basis-full text-xs text-red-700" role="alert">
          {state.error}
        </span>
      )}
      {state?.success && (
        <span className="basis-full text-xs text-[#28583d]" role="status">
          {state.success}
        </span>
      )}
    </form>
  );
}
