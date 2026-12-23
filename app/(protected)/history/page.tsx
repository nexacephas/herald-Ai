import { HistoryList, type HistoryEntry } from "@/components/history-list";
import { requireCurrentProfile } from "@/lib/auth";

export default async function HistoryPage() {
  const current = await requireCurrentProfile();
  const { data, error } = await current.supabase
    .from("designs")
    .select("id, design_type, title, payload, export_path, text_path, created_at")
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    throw new Error(`Could not load design history: ${error.message}`);
  }

  const entries: HistoryEntry[] = await Promise.all(
    (data ?? []).map(async (design) => {
      const { data: exportData, error: exportError } = await current.supabase.storage
        .from("design-assets")
        .createSignedUrl(design.export_path, 3600, { download: true });
      if (exportError) {
        throw new Error(`Could not open an export from history: ${exportError.message}`);
      }

      const { data: previewData, error: previewError } = await current.supabase.storage
        .from("design-assets")
        .createSignedUrl(design.export_path, 3600);
      if (previewError) {
        throw new Error(`Could not preview an export from history: ${previewError.message}`);
      }

      let textUrl: string | null = null;
      if (design.text_path) {
        const { data: textData, error: textError } = await current.supabase.storage
          .from("design-assets")
          .createSignedUrl(design.text_path, 3600, { download: true });
        if (textError) {
          throw new Error(`Could not open a text export from history: ${textError.message}`);
        }
        textUrl = textData.signedUrl;
      }

      return {
        id: design.id,
        design_type: design.design_type,
        title: design.title,
        payload: design.payload,
        export_path: design.export_path,
        text_path: design.text_path,
        created_at: design.created_at,
        exportUrl: exportData.signedUrl,
        previewUrl: previewData.signedUrl,
        textUrl,
      };
    }),
  );

  return (
    <div className="mx-auto max-w-5xl">
      <header className="mb-6">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#78827b]">
          Your team library
        </p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[#173a32]">
          History
        </h1>
        <p className="mt-2 leading-7 text-[#69746d]">
          Reopen, duplicate or download designs created by your media team.
        </p>
      </header>
      <HistoryList entries={entries} />
    </div>
  );
}
