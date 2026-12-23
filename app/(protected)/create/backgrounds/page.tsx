import {
  AiBackgroundStudio,
  type BackgroundLibraryEntry,
} from "@/components/ai-background-studio";
import { requireCurrentProfile } from "@/lib/auth";

export default async function AiBackgroundsPage() {
  const current = await requireCurrentProfile();
  const { data, error } = await current.supabase
    .from("ai_backgrounds")
    .select("id, prompt, asset_path, created_at")
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    throw new Error(`Could not load the AI background library: ${error.message}`);
  }

  const entries: BackgroundLibraryEntry[] = await Promise.all(
    (data ?? []).map(async (item) => {
      const { data: signedImage, error: signedImageError } =
        await current.supabase.storage
          .from("design-assets")
          .createSignedUrl(item.asset_path, 3600);
      if (signedImageError) {
        throw new Error(
          `Could not open a saved AI background: ${signedImageError.message}`,
        );
      }
      return {
        id: item.id,
        prompt: item.prompt,
        assetPath: item.asset_path,
        createdAt: item.created_at,
        imageUrl: signedImage.signedUrl,
      };
    }),
  );

  return <AiBackgroundStudio initialEntries={entries} />;
}
