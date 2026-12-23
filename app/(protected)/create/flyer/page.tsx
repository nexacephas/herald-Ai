import Link from "next/link";
import { notFound } from "next/navigation";
import { FlyerBuilder } from "@/components/flyer-builder";
import { loadCurrentBrandKit } from "@/lib/brand-kit";
import { readFlyerDesignPayload } from "@/lib/design-payloads";
import type { FlyerDesignPayload } from "@/lib/design-payloads";

export default async function CreateFlyerPage({
  searchParams,
}: {
  searchParams: Promise<{ design?: string; background?: string }>;
}) {
  const { current, brand, serviceTimes } = await loadCurrentBrandKit();
  if (!brand) {
    return (
      <main className="mx-auto max-w-2xl rounded-3xl border border-[#e4e3dc] bg-white p-7 shadow-sm sm:p-10">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#78827b]">
          Design studio
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#173a32]">
          Your church brand kit is needed first
        </h1>
        <p className="mt-3 leading-7 text-[#69746d]">
          Herald AI applies the church name, logo, colours and fonts to every
          flyer. Ask an admin to finish the brand kit before creating a design.
        </p>
        {current.profile.role === "admin" && (
          <Link
            className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl bg-[#173a32] px-4 text-sm font-semibold text-white hover:bg-[#245146]"
            href="/settings/brand"
          >
            Set up the brand kit
          </Link>
        )}
      </main>
    );
  }

  const { design: designId, background: backgroundId } = await searchParams;
  let initialData: FlyerDesignPayload | undefined;
  let initialPhotoUrl: string | null = null;
  if (designId) {
    if (!isUuid(designId)) {
      notFound();
    }
    const { data, error } = await current.supabase
      .from("designs")
      .select("design_type, payload")
      .eq("id", designId)
      .maybeSingle();
    if (error) {
      throw new Error(`Could not load this flyer: ${error.message}`);
    }
    if (!data || data.design_type !== "flyer") {
      notFound();
    }
    initialData = readFlyerDesignPayload(data.payload) ?? undefined;
    if (!initialData) {
      throw new Error("This history item contains invalid flyer data.");
    }

    if (initialData.backgroundPath) {
      const { data: background, error: backgroundError } =
        await current.supabase.storage
          .from("design-assets")
          .createSignedUrl(initialData.backgroundPath, 3600);
      if (backgroundError) {
        throw new Error(`Could not load the saved background photo: ${backgroundError.message}`);
      }
      initialPhotoUrl = background.signedUrl;
    }
  } else if (backgroundId) {
    if (!isUuid(backgroundId)) {
      notFound();
    }
    const { data, error } = await current.supabase
      .from("ai_backgrounds")
      .select("asset_path")
      .eq("id", backgroundId)
      .maybeSingle();
    if (error) {
      throw new Error(`Could not load the selected AI background: ${error.message}`);
    }
    if (!data) {
      notFound();
    }
    const { data: background, error: backgroundError } =
      await current.supabase.storage
        .from("design-assets")
        .createSignedUrl(data.asset_path, 3600);
    if (backgroundError) {
      throw new Error(`Could not open the selected AI background: ${backgroundError.message}`);
    }
    initialPhotoUrl = background.signedUrl;
  }

  return (
    <FlyerBuilder
      brand={brand}
      initialData={initialData}
      initialPhotoUrl={initialPhotoUrl}
      serviceTimes={serviceTimes}
    />
  );
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}
