"use server";

import { revalidatePath } from "next/cache";
import type { FormActionState } from "@/app/actions/auth";
import { requireCurrentProfile } from "@/lib/auth";
import type { Json } from "@/lib/supabase/database.types";

const HEX_COLOR_PATTERN = /^#[\da-fA-F]{6}$/;
const ALLOWED_FONTS = new Set([
  "Arial",
  "Georgia",
  "Inter",
  "Trebuchet MS",
  "Verdana",
]);
const SOCIAL_FIELDS = [
  "instagram",
  "facebook",
  "tiktok",
  "youtube",
  "whatsapp",
] as const;

export async function saveBrandKitAction(
  _previousState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const current = await requireCurrentProfile();
  if (current.profile.role !== "admin") {
    return { error: "Only an admin can update the church brand kit." };
  }

  const name = String(formData.get("name") ?? "").trim();
  const address = String(formData.get("address") ?? "").trim();
  const logoPath = String(formData.get("logo_path") ?? "").trim();
  const primaryColor = String(formData.get("primary_color") ?? "").trim();
  const secondaryColor = String(formData.get("secondary_color") ?? "").trim();
  const accentColor = String(formData.get("accent_color") ?? "").trim();
  const headingFont = String(formData.get("heading_font") ?? "");
  const bodyFont = String(formData.get("body_font") ?? "");
  const serviceTimes = String(formData.get("service_times") ?? "")
    .split(/\r?\n/)
    .map((time) => time.trim())
    .filter(Boolean);

  if (name.length < 2 || name.length > 120) {
    return { error: "Church name must be between 2 and 120 characters." };
  }
  if (
    !HEX_COLOR_PATTERN.test(primaryColor) ||
    !HEX_COLOR_PATTERN.test(secondaryColor) ||
    !HEX_COLOR_PATTERN.test(accentColor)
  ) {
    return { error: "Enter valid six-digit hex values for all three colours." };
  }
  if (!ALLOWED_FONTS.has(headingFont) || !ALLOWED_FONTS.has(bodyFont)) {
    return { error: "Choose a font from the available list." };
  }
  if (address.length > 240) {
    return { error: "Address must be 240 characters or fewer." };
  }
  if (serviceTimes.length > 12 || serviceTimes.some((time) => time.length > 80)) {
    return { error: "Add up to 12 service times, each 80 characters or fewer." };
  }
  if (
    logoPath.length > 500 ||
    logoPath.startsWith("/") ||
    logoPath.split("/").includes("..")
  ) {
    return { error: "The selected logo path is not valid." };
  }

  const socialHandles = Object.fromEntries(
    SOCIAL_FIELDS.map((field) => [
      field,
      String(formData.get(field) ?? "").trim(),
    ]),
  );
  if (Object.values(socialHandles).some((handle) => handle.length > 100)) {
    return { error: "Social handles must be 100 characters or fewer." };
  }

  const { error } = await current.supabase.from("church_settings").upsert(
    {
      id: true,
      name,
      logo_path: logoPath || null,
      primary_color: primaryColor.toUpperCase(),
      secondary_color: secondaryColor.toUpperCase(),
      accent_color: accentColor.toUpperCase(),
      heading_font: headingFont,
      body_font: bodyFont,
      service_times: serviceTimes as Json,
      address,
      social_handles: socialHandles as Json,
      updated_by: current.user.id,
    },
    { onConflict: "id" },
  );

  if (error) {
    return { error: `Could not save your brand kit: ${error.message}` };
  }

  revalidatePath("/dashboard");
  revalidatePath("/settings/brand");
  return { success: "Your church brand kit has been saved." };
}
