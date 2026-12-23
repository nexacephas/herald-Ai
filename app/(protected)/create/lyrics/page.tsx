import Link from "next/link";
import { notFound } from "next/navigation";
import { LyricSlideBuilder } from "@/components/lyric-slide-builder";
import { loadCurrentBrandKit } from "@/lib/brand-kit";
import { readLyricsDesignPayload } from "@/lib/design-payloads";
import type { LyricsDesignPayload } from "@/lib/design-payloads";

export default async function CreateLyricsPage({
  searchParams,
}: {
  searchParams: Promise<{ design?: string }>;
}) {
  const { current, brand } = await loadCurrentBrandKit();
  if (!brand) {
    return (
      <BrandKitPrompt isAdmin={current.profile.role === "admin"} />
    );
  }

  const designId = (await searchParams).design;
  let initialData: LyricsDesignPayload | undefined;
  if (designId) {
    const { data, error } = await current.supabase
      .from("designs")
      .select("design_type, payload")
      .eq("id", designId)
      .maybeSingle();
    if (error) {
      throw new Error(`Could not load this lyric design: ${error.message}`);
    }
    if (!data || data.design_type !== "lyrics") {
      notFound();
    }
    initialData = readLyricsDesignPayload(data.payload) ?? undefined;
    if (!initialData) {
      throw new Error("This history item contains invalid lyric slide data.");
    }
  }

  return <LyricSlideBuilder brand={brand} initialData={initialData} />;
}

function BrandKitPrompt({ isAdmin }: { isAdmin: boolean }) {
  return (
    <main className="mx-auto max-w-2xl rounded-3xl border border-[#e4e3dc] bg-white p-7 shadow-sm sm:p-10">
      <h1 className="text-3xl font-semibold tracking-tight text-[#173a32]">
        Your church brand kit is needed first
      </h1>
      <p className="mt-3 leading-7 text-[#69746d]">
        Lyric slides use your church name, logo, colours and fonts. Ask an admin
        to finish the brand kit before creating slides.
      </p>
      {isAdmin && (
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
