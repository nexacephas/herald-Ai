"use server";

import { revalidatePath } from "next/cache";
import type { FormActionState } from "@/app/actions/auth";
import { requireCurrentProfile } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { Role } from "@/lib/supabase/database.types";

export async function inviteMemberAction(
  _previousState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  await requireAdmin();

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "Enter a valid email address." };
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const redirectTo = new URL("/auth/callback", siteUrl).toString();
  const admin = createSupabaseAdminClient();
  const { error } = await admin.auth.admin.inviteUserByEmail(email, {
    redirectTo,
  });

  if (error) {
    return { error: `Could not send the invitation: ${error.message}` };
  }

  revalidatePath("/settings/members");
  return { success: `An invitation has been sent to ${email}.` };
}

export async function updateMemberRoleAction(
  _previousState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const current = await requireAdmin();
  const memberId = String(formData.get("member_id") ?? "");
  const requestedRole = String(formData.get("role") ?? "");

  if (!memberId || (requestedRole !== "admin" && requestedRole !== "member")) {
    return { error: "Choose a valid team member and role." };
  }
  if (memberId === current.user.id) {
    return { error: "You cannot change your own admin role." };
  }

  const role = requestedRole as Role;
  const { data: target, error: targetError } = await current.supabase
    .from("profiles")
    .select("role")
    .eq("id", memberId)
    .maybeSingle();

  if (targetError) {
    return { error: `Could not load the selected member: ${targetError.message}` };
  }
  if (!target) {
    return { error: "That team member could not be found." };
  }

  if (target.role === "admin" && role === "member") {
    const { count, error: countError } = await current.supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "admin");

    if (countError) {
      return { error: `Could not check admin access: ${countError.message}` };
    }
    if (count !== null && count <= 1) {
      return { error: "At least one admin must remain on the team." };
    }
  }

  const { error } = await current.supabase
    .from("profiles")
    .update({ role })
    .eq("id", memberId);

  if (error) {
    return { error: `Could not update the member role: ${error.message}` };
  }

  revalidatePath("/settings/members");
  return { success: "Member role updated." };
}

async function requireAdmin() {
  const current = await requireCurrentProfile();
  if (current.profile.role !== "admin") {
    throw new Error("Only admins can manage team members.");
  }
  return current;
}
