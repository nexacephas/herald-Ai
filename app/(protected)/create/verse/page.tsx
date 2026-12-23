import Link from "next/link";
import { notFound } from "next/navigation";
import { VerseGraphicBuilder } from "@/components/verse-graphic-builder";
import { loadCurrentBrandKit } from "@/lib/brand-kit";
import {
  readVerseDesignPayload,
  type VerseDesignPayload,
} from "@/lib/design-payloads";

export default async function CreateVersePage({
  searchParams,
}: {
  searchParams: Promise<{ design?: string }>;
}) {
  const { current, brand } = await loadCurrentBrandKit();
  if (!brand) {
    return (
      <main className="mx-auto max-w-2xl rounded-3xl border border-[#e4e3dc] bg-white p-7 shadow-sm sm:p-10">
        <h1 className="text-3xl font-semibold tracking-tight text-[#173a32]">
          Your church brand kit is needed first
        </h1>
        <p className="mt-3 leading-7 text-[#69746d]">
          Verse graphics use your church name, logo, colours and fonts. Ask an
          admin to finish the brand kit before creating graphics.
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

  const designId = (await searchParams).design;
  let initialData: VerseDesignPayload | undefined;
  if (designId) {
    const { data, error } = await current.supabase
      .from("designs")
      .select("design_type, payload")
      .eq("id", designId)
      .maybeSingle();
    if (error) {
      throw new Error(`Could not load this verse graphic: ${error.message}`);
    }
    if (!data || data.design_type !== "verse") {
      notFound();
    }
    initialData = readVerseDesignPayload(data.payload) ?? undefined;
    if (!initialData) {
      throw new Error("This history item contains invalid verse graphic data.");
    }
  }

  return <VerseGraphicBuilder brand={brand} initialData={initialData} />;
}
