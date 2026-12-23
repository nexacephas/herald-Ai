import { redirect } from "next/navigation";
import { BrandKitForm } from "@/components/brand-kit-form";
import { requireCurrentProfile } from "@/lib/auth";
import type { Json } from "@/lib/supabase/database.types";

export default async function BrandSettingsPage() {
  const current = await requireCurrentProfile();
  if (current.profile.role !== "admin") {
    redirect("/dashboard");
  }

  const { data, error } = await current.supabase
    .from("church_settings")
    .select("*")
    .eq("id", true)
    .maybeSingle();

  if (error) {
    throw new Error(`Could not load the brand kit: ${error.message}`);
  }

  let logoUrl: string | null = null;
  if (data?.logo_path) {
    const { data: signedLogo, error: logoError } = await current.supabase.storage
      .from("brand-assets")
      .createSignedUrl(data.logo_path, 3600);

    if (logoError) {
      throw new Error(`Could not load the church logo: ${logoError.message}`);
    }
    logoUrl = signedLogo.signedUrl;
  }

  const socialHandles = readSocialHandles(data?.social_handles);
  const serviceTimes = readStringArray(data?.service_times);

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-7">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#78827b]">
          Admin settings
        </p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[#173a32]">
          Church brand kit
        </h1>
        <p className="mt-2 max-w-2xl leading-7 text-[#69746d]">
          Keep your church details in one place. These colours, fonts and
          service details will be available to your team’s designs.
        </p>
      </div>

      <BrandKitForm
        initial={{
          name: data?.name ?? "",
          logoPath: data?.logo_path ?? "",
          logoUrl,
          primaryColor: data?.primary_color ?? "#173A32",
          secondaryColor: data?.secondary_color ?? "#D5AA52",
          accentColor: data?.accent_color ?? "#F1E8D2",
          headingFont: data?.heading_font ?? "Georgia",
          bodyFont: data?.body_font ?? "Arial",
          serviceTimes,
          address: data?.address ?? "",
          socialHandles,
        }}
      />
    </div>
  );
}

function readStringArray(value: Json | undefined): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter((item): item is string => typeof item === "string");
}

function readSocialHandles(value: Json | undefined): Record<string, string> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return {};
  }

  return Object.fromEntries(
    Object.entries(value).filter(
      (entry): entry is [string, string] => typeof entry[1] === "string",
    ),
  );
}
