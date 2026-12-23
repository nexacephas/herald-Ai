import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { getCurrentProfile } from "@/lib/auth";
import { getPublicSupabaseConfig } from "@/lib/supabase/env";

export default async function ProtectedLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  if (!getPublicSupabaseConfig()) {
    redirect("/login");
  }

  const current = await getCurrentProfile();
  if (!current?.user) {
    redirect("/login");
  }
  if (!current.profile) {
    redirect("/account/pending");
  }

  return <AppShell profile={current.profile}>{children}</AppShell>;
}
