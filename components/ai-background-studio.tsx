"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Download, ImagePlus, Save, Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export type BackgroundLibraryEntry = {
  id: string;
  prompt: string;
  assetPath: string;
  createdAt: string;
  imageUrl: string;
};

type GeneratedBackground = {
  blob: Blob;
  imageUrl: string;
  prompt: string;
};

const MAX_BACKGROUND_BYTES = 20 * 1024 * 1024;
const MAX_PROMPT_LENGTH = 1_500;

export function AiBackgroundStudio({
  initialEntries,
}: {
  initialEntries: BackgroundLibraryEntry[];
}) {
  const [entries, setEntries] = useState(initialEntries);
  const [prompt, setPrompt] = useState("");
  const [generated, setGenerated] = useState<GeneratedBackground | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const libraryObjectUrls = useRef(new Set<string>());

  useEffect(() => {
    const imageUrl = generated?.imageUrl;
    return () => {
      if (imageUrl?.startsWith("blob:")) {
        URL.revokeObjectURL(imageUrl);
      }
    };
  }, [generated?.imageUrl]);

  useEffect(
    () => () => {
      for (const imageUrl of libraryObjectUrls.current) {
        URL.revokeObjectURL(imageUrl);
      }
      libraryObjectUrls.current.clear();
    },
    [],
  );

  async function generateBackground() {
    const trimmedPrompt = prompt.trim();
    if (trimmedPrompt.length < 5) {
      setError("Describe the background you want in at least five characters.");
      return;
    }

    setIsGenerating(true);
    setError("");
    setStatus("");
    try {
      const response = await fetch("/api/ai/background", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: trimmedPrompt }),
      });
      if (!response.ok) {
        const payload: unknown = await readErrorResponse(response);
        throw new Error(
          isErrorResponse(payload)
            ? payload.error
            : "The AI background could not be generated.",
        );
      }
      const blob = await response.blob();
      if (blob.type !== "image/jpeg" || blob.size === 0) {
        throw new Error("The AI service returned an invalid image.");
      }
      if (blob.size > MAX_BACKGROUND_BYTES) {
        throw new Error("The generated image exceeds the 20 MB storage limit.");
      }

      const imageUrl = URL.createObjectURL(blob);
      setGenerated({ blob, imageUrl, prompt: trimmedPrompt });
      setIsSaved(false);
      setStatus("Background ready. Review it, then save it to your library.");
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "The AI background could not be generated.",
      );
    } finally {
      setIsGenerating(false);
    }
  }

  async function saveBackground() {
    if (!generated || isSaved) {
      return;
    }
    setIsSaving(true);
    setError("");
    setStatus("");

    const supabase = createClient();
    let uploadedPath = "";
    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();
      if (userError) {
        throw new Error(`Could not verify your account: ${userError.message}`);
      }
      if (!user) {
        throw new Error("Sign in again before saving this background.");
      }

      const id = crypto.randomUUID();
      uploadedPath = `${user.id}/ai-backgrounds/${id}.jpg`;
      const { error: uploadError } = await supabase.storage
        .from("design-assets")
        .upload(uploadedPath, generated.blob, {
          contentType: "image/jpeg",
          upsert: false,
        });
      if (uploadError) {
        throw new Error(`Could not upload the background: ${uploadError.message}`);
      }

      const { error: insertError } = await supabase
        .from("ai_backgrounds")
        .insert({
          id,
          prompt: generated.prompt,
          asset_path: uploadedPath,
          created_by: user.id,
        });
      if (insertError) {
        const { error: cleanupError } = await supabase.storage
          .from("design-assets")
          .remove([uploadedPath]);
        uploadedPath = "";
        if (cleanupError) {
          throw new Error(
            `Could not save this background: ${insertError.message}. Its uploaded file could not be removed: ${cleanupError.message}`,
          );
        }
        throw new Error(`Could not save this background: ${insertError.message}`);
      }

      const libraryImageUrl = URL.createObjectURL(generated.blob);
      libraryObjectUrls.current.add(libraryImageUrl);
      const entry: BackgroundLibraryEntry = {
        id,
        prompt: generated.prompt,
        assetPath: uploadedPath,
        createdAt: new Date().toISOString(),
        imageUrl: libraryImageUrl,
      };
      setEntries((current) => [entry, ...current]);
      setIsSaved(true);
      setStatus("Background saved. You can reuse it in a flyer below.");
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "The background could not be saved to your library.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <header className="mb-6">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#78827b]">
          Design studio
        </p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[#173a32]">
          AI backgrounds
        </h1>
        <p className="mt-2 max-w-2xl leading-7 text-[#69746d]">
          Describe a visual background. Image prompts instruct FLUX to avoid
          text and people; review each result before using it. Herald AI draws
          all design text separately.
        </p>
        <p className="mt-2 text-xs leading-5 text-[#78827b]">
          Workers AI currently includes a shared 10,000-Neuron daily free
          allocation per Cloudflare account. Usage varies by model and resets
          at 00:00 UTC.
        </p>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <section className="rounded-2xl border border-[#e4e3dc] bg-white p-5 shadow-sm sm:p-6">
          <label className="block text-sm font-semibold text-[#34463e]">
            Describe your background
            <textarea
              className={`${inputClass} mt-2 min-h-40 resize-y py-3`}
              maxLength={MAX_PROMPT_LENGTH}
              onChange={(event) => {
                setPrompt(event.target.value);
                setError("");
              }}
              placeholder="Soft golden sunrise over calm hills, warm amber light, subtle green foliage, open space in the middle"
              value={prompt}
            />
            <span className="mt-1 block text-right text-xs font-normal text-[#78827b]">
              {prompt.length.toLocaleString()} / {MAX_PROMPT_LENGTH}
            </span>
          </label>
          <button
            className={`${primaryButtonClass} mt-4`}
            disabled={isGenerating || prompt.trim().length < 5}
            onClick={() => void generateBackground()}
            type="button"
          >
            <Sparkles aria-hidden="true" size={18} />
            {isGenerating ? "Creating background…" : "Generate background"}
          </button>
          <p className="mt-3 text-xs leading-5 text-[#78827b]">
            Prompt to image only. No words are added to the image by this app.
            Generation may take a little while on a mobile connection.
          </p>

          {generated && (
            <div className="mt-5 overflow-hidden rounded-2xl border border-[#e4e3dc]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                alt="AI-generated background preview"
                className="aspect-square w-full object-cover"
                src={generated.imageUrl}
              />
              <div className="grid gap-2 p-3 sm:grid-cols-2">
                <a
                  className={secondaryButtonClass}
                  download="herald-ai-background.jpg"
                  href={generated.imageUrl}
                >
                  <Download aria-hidden="true" size={17} />
                  Download
                </a>
                <button
                  className={primaryButtonClass}
                  disabled={isSaving || isSaved}
                  onClick={() => void saveBackground()}
                  type="button"
                >
                  <Save aria-hidden="true" size={17} />
                  {isSaving ? "Saving…" : isSaved ? "Saved to library" : "Save to library"}
                </button>
              </div>
            </div>
          )}

          {(error || status) && (
            <p
              className={`mt-4 rounded-xl px-4 py-3 text-sm ${
                error ? "bg-red-50 text-red-800" : "bg-[#f0f7f1] text-[#28583d]"
              }`}
              role={error ? "alert" : "status"}
            >
              {error || status}
            </p>
          )}
        </section>

        <section aria-labelledby="background-library-heading">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2
                className="text-xl font-semibold text-[#173a32]"
                id="background-library-heading"
              >
                Team background library
              </h2>
              <p className="mt-1 text-sm text-[#78827b]">
                {entries.length} saved {entries.length === 1 ? "background" : "backgrounds"}
              </p>
            </div>
            <ImagePlus aria-hidden="true" className="text-[#80652a]" size={23} />
          </div>

          {entries.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-[#d7d9d2] bg-white p-5 text-sm leading-6 text-[#69746d]">
              Saved backgrounds will appear here for the team to reuse.
            </p>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2">
              {entries.map((entry) => (
                <li
                  className="overflow-hidden rounded-2xl border border-[#e4e3dc] bg-white shadow-sm"
                  key={entry.id}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    alt=""
                    className="aspect-square w-full object-cover"
                    loading="lazy"
                    src={entry.imageUrl}
                  />
                  <div className="p-3">
                    <p className="line-clamp-3 text-sm leading-5 text-[#526057]">
                      {entry.prompt}
                    </p>
                    <p className="mt-2 text-xs text-[#78827b]">
                      {entry.createdAt.slice(0, 10)}
                    </p>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <Link
                        className={primaryButtonClass}
                        href={`/create/flyer?background=${encodeURIComponent(entry.id)}`}
                      >
                        Use in flyer
                      </Link>
                      <a
                        className={secondaryButtonClass}
                        download="herald-ai-background.jpg"
                        href={entry.imageUrl}
                      >
                        <Download aria-hidden="true" size={16} />
                        Download
                      </a>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

const inputClass =
  "min-h-12 w-full rounded-xl border border-[#dfe2dc] bg-white px-3 text-base text-[#273831] outline-none placeholder:text-[#929a94] focus:border-[#173a32] focus:ring-2 focus:ring-[#173a32]/10";
const primaryButtonClass =
  "flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#173a32] px-4 text-sm font-semibold text-white hover:bg-[#245146] disabled:cursor-not-allowed disabled:opacity-60";
const secondaryButtonClass =
  "flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[#dfe2dc] bg-white px-4 text-sm font-semibold text-[#45564c] hover:bg-[#f4f4ef] disabled:cursor-not-allowed disabled:opacity-60";

async function readErrorResponse(response: Response) {
  try {
    return (await response.json()) as unknown;
  } catch {
    return {};
  }
}

function isErrorResponse(value: unknown): value is { error: string } {
  return (
    typeof value === "object" &&
    value !== null &&
    "error" in value &&
    typeof value.error === "string"
  );
}
