import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function getCurrentProfile() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error && error.name !== "AuthSessionMissingError") {
    throw new Error(`Could not verify your session: ${error.message}`);
  }
  if (!user) {
    return null;
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, email, display_name, role, created_at")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    throw new Error(`Could not load your team profile: ${profileError.message}`);
  }

  return { supabase, user, profile };
}

export async function requireCurrentProfile() {
  const current = await getCurrentProfile();
  if (!current?.user) {
    redirect("/login");
  }
  if (!current.profile) {
    redirect("/account/pending");
  }
  return { ...current, profile: current.profile };
}
