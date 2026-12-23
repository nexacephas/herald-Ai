"use server";

import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type FormActionState = {
  error?: string;
  success?: string;
} | null;

export async function signInAction(
  _previousState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password) {
    return { error: "Enter a valid email address and password." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { error: "We could not sign you in with those details." };
  }

  redirect("/dashboard");
}

export async function signOutAction() {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw new Error(`Could not sign out: ${error.message}`);
  }
  redirect("/login");
}

export async function updatePasswordAction(
  _previousState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const password = String(formData.get("password") ?? "");
  const confirmation = String(formData.get("confirmation") ?? "");

  if (password.length < 10) {
    return { error: "Choose a password with at least 10 characters." };
  }
  if (password !== confirmation) {
    return { error: "The passwords do not match." };
  }

  const current = await getCurrentProfile();
  if (!current?.user) {
    return { error: "Your sign-in has expired. Please sign in again." };
  }

  const { error } = await current.supabase.auth.updateUser({ password });
  if (error) {
    return { error: `Could not update your password: ${error.message}` };
  }

  redirect("/dashboard");
}
