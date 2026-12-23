import { requireCurrentProfile } from "@/lib/auth";
import type { FlyerBrand } from "@/lib/flyer-renderer";
import type { Json } from "@/lib/supabase/database.types";

export async function loadCurrentBrandKit() {
  const current = await requireCurrentProfile();
  const { data: settings, error } = await current.supabase
    .from("church_settings")
    .select(
      "name, logo_path, primary_color, secondary_color, accent_color, heading_font, body_font, service_times, address",
    )
    .eq("id", true)
    .maybeSingle();

  if (error) {
    throw new Error(`Could not load the church brand kit: ${error.message}`);
  }
  if (!settings?.name.trim()) {
    return { current, brand: null, serviceTimes: [] };
  }

  let logoUrl: string | null = null;
  if (settings.logo_path) {
    const { data, error: logoError } = await current.supabase.storage
      .from("brand-assets")
      .createSignedUrl(settings.logo_path, 3600);
    if (logoError) {
      throw new Error(`Could not load the church logo: ${logoError.message}`);
    }
    logoUrl = data.signedUrl;
  }

  const brand: FlyerBrand = {
    name: settings.name,
    logoUrl,
    primaryColor: settings.primary_color,
    secondaryColor: settings.secondary_color,
    accentColor: settings.accent_color,
    headingFont: settings.heading_font,
    bodyFont: settings.body_font,
    address: settings.address,
  };

  return {
    current,
    brand,
    serviceTimes: readStringArray(settings.service_times),
  };
}

function readStringArray(value: Json): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter((item): item is string => typeof item === "string");
}
