"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Download, Quote, Save, Search } from "lucide-react";
import { saveDesignToHistory } from "@/lib/design-storage";
import { renderVerseGraphic, type VerseDimensions } from "@/lib/verse-renderer";
import type { VerseDesignPayload } from "@/lib/design-payloads";
import type { FlyerBrand } from "@/lib/flyer-renderer";

const SIZES = [
  { id: "square", name: "Square", width: 1080, height: 1080 },
  { id: "portrait", name: "Portrait", width: 1080, height: 1350 },
  { id: "story", name: "Story", width: 1080, height: 1920 },
  { id: "landscape", name: "Landscape", width: 1920, height: 1080 },
] as const satisfies readonly (VerseDimensions & { id: string; name: string })[];

type GraphicMode = "scripture" | "quote";

export function VerseGraphicBuilder({
  brand,
  initialData,
}: {
  brand: FlyerBrand;
  initialData?: VerseDesignPayload;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<GraphicMode>(initialData?.mode ?? "scripture");
  const [reference, setReference] = useState(initialData?.reference ?? "");
  const [verseText, setVerseText] = useState(
    initialData?.mode === "quote" ? initialData.text : "",
  );
  const [translation, setTranslation] = useState("");
  const [attribution, setAttribution] = useState(initialData?.attribution ?? "");
  const [sizeId, setSizeId] = useState(initialData?.sizeId ?? "square");
  const [isLookingUp, setIsLookingUp] = useState(
    initialData?.mode === "scripture" && Boolean(initialData.reference),
  );
  const [isSaving, setIsSaving] = useState(false);
  const [isRendering, setIsRendering] = useState(true);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const selectedSize = SIZES.find((size) => size.id === sizeId) ?? SIZES[0];
  const copy = useMemo(
    () => ({
      text: verseText,
      reference: mode === "scripture" ? reference : "A message of hope",
      attribution: mode === "scripture" ? translation : attribution,
    }),
    [attribution, mode, reference, translation, verseText],
  );

  useEffect(() => {
    if (initialData?.mode !== "scripture" || !initialData.reference) {
      return;
    }

    let cancelled = false;
    fetchScripture(initialData.reference)
      .then((result) => {
        if (cancelled) {
          return;
        }
        setReference(result.reference);
        setVerseText(result.text);
        setTranslation(`${result.translation} · ${result.translationNote}`);
        setStatus(`Loaded ${result.reference} from ${result.translation}.`);
      })
      .catch((caught: unknown) => {
        if (!cancelled) {
          setError(
            caught instanceof Error
              ? caught.message
              : "The scripture lookup could not be completed.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLookingUp(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [initialData?.mode, initialData?.reference]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    setIsRendering(true);
    setError("");
    renderVerseGraphic(canvas, brand, copy, selectedSize)
      .then(() => setIsRendering(false))
      .catch((caught: unknown) => {
        setIsRendering(false);
        setError(
          caught instanceof Error
            ? caught.message
            : "The graphic preview could not be rendered.",
        );
      });
  }, [brand, copy, selectedSize]);

  async function lookupScripture(value = reference) {
    const requestedReference = value.trim();
    if (!requestedReference) {
      setError("Enter a Bible reference, such as John 3:16.");
      return;
    }
    setIsLookingUp(true);
    setError("");
    setStatus("");
    try {
      const result = await fetchScripture(requestedReference);
      setReference(result.reference);
      setVerseText(result.text);
      setTranslation(`${result.translation} · ${result.translationNote}`);
      setStatus(`Loaded ${result.reference} from ${result.translation}.`);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "The scripture lookup could not be completed.",
      );
    } finally {
      setIsLookingUp(false);
    }
  }

  async function exportPng() {
    const canvas = canvasRef.current;
    if (!canvas || isRendering || !verseText.trim()) {
      return;
    }
    setError("");
    try {
      const blob = await canvasToBlob(canvas);
      downloadBlob(blob, `${slugify(copy.reference)}-${sizeId}.png`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The PNG could not be downloaded.");
    }
  }

  async function saveToHistory() {
    const title = copy.reference.trim() || "Verse graphic";
    if (!verseText.trim()) {
      setError(mode === "scripture" ? "Look up a verse before saving." : "Add quote text before saving.");
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas || isRendering) {
      setError("Wait for the graphic preview to finish before saving.");
      return;
    }

    setIsSaving(true);
    setError("");
    setStatus("");
    try {
      const blob = await canvasToBlob(canvas);
      await saveDesignToHistory({
        designType: "verse",
        title,
        assets: [
          {
            key: "export",
            fileName: "graphic.png",
            blob,
            contentType: "image/png",
          },
        ],
        createPayload: () => ({
          mode,
          reference: copy.reference,
          text: verseText,
          attribution,
          sizeId,
        }),
      });
      setStatus("Graphic saved to History.");
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "The graphic could not be saved to History.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <header className="mb-6">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#78827b]">
          Worship media
        </p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[#173a32]">
          Verse &amp; quote graphics
        </h1>
        <p className="mt-2 max-w-2xl leading-7 text-[#69746d]">
          Scripture is looked up from the public-domain World English Bible.
          Quotes are supplied by you; text is never generated by AI.
        </p>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <section className="space-y-5">
          <div className="rounded-2xl border border-[#e4e3dc] bg-white p-5 shadow-sm sm:p-6">
            <div className="grid grid-cols-2 rounded-xl border border-[#e5e6df] p-1">
              <button
                aria-pressed={mode === "scripture"}
                className={modeButtonClass(mode === "scripture")}
                onClick={() => {
                  setReference("");
                  setVerseText("");
                  setTranslation("");
                  setAttribution("");
                  setMode("scripture");
                  setError("");
                  setStatus("");
                }}
                type="button"
              >
                <Search aria-hidden="true" size={17} />
                Scripture
              </button>
              <button
                aria-pressed={mode === "quote"}
                className={modeButtonClass(mode === "quote")}
                onClick={() => {
                  setReference("");
                  setVerseText("");
                  setTranslation("");
                  setAttribution("");
                  setMode("quote");
                  setError("");
                  setStatus("");
                }}
                type="button"
              >
                <Quote aria-hidden="true" size={17} />
                My quote
              </button>
            </div>

            {mode === "scripture" ? (
              <>
                <label className="mt-4 block text-sm font-semibold text-[#34463e]">
                  Bible reference
                  <div className="mt-2 flex gap-2">
                    <input
                      className={inputClass}
                      maxLength={100}
                      onChange={(event) => {
                        setReference(event.target.value);
                        setVerseText("");
                        setTranslation("");
                      }}
                      placeholder="John 3:16"
                      value={reference}
                    />
                    <button
                      aria-label="Look up Bible reference"
                      className="flex min-h-12 min-w-12 items-center justify-center rounded-xl bg-[#173a32] text-white disabled:opacity-60"
                      disabled={isLookingUp}
                      onClick={() => void lookupScripture()}
                      type="button"
                    >
                      <Search aria-hidden="true" size={19} />
                    </button>
                  </div>
                </label>
                <textarea
                  aria-label="World English Bible verse text"
                  className={`${inputClass} mt-4 min-h-36 resize-y py-3`}
                  readOnly
                  value={verseText}
                />
                <p className="mt-2 text-xs leading-5 text-[#78827b]">
                  World English Bible · public domain ·{" "}
                  <a
                    className="underline underline-offset-2"
                    href="https://ebible.org/eng-web/copyright.htm"
                    rel="noreferrer"
                    target="_blank"
                  >
                    source and copyright
                  </a>
                </p>
              </>
            ) : (
              <>
                <label className="mt-4 block text-sm font-semibold text-[#34463e]">
                  Quote text
                  <textarea
                    className={`${inputClass} mt-2 min-h-36 resize-y py-3`}
                    maxLength={3000}
                    onChange={(event) => setVerseText(event.target.value)}
                    placeholder="Type or paste your quote"
                    value={verseText}
                  />
                </label>
                <label className="mt-4 block text-sm font-semibold text-[#34463e]">
                  Attribution (optional)
                  <input
                    className={`${inputClass} mt-2`}
                    maxLength={160}
                    onChange={(event) => setAttribution(event.target.value)}
                    placeholder="Name or source"
                    value={attribution}
                  />
                </label>
              </>
            )}

            <label className="mt-4 block text-sm font-semibold text-[#34463e]">
              Export size
              <select
                className={`${inputClass} mt-2`}
                onChange={(event) => setSizeId(event.target.value)}
                value={sizeId}
              >
                {SIZES.map((size) => (
                  <option key={size.id} value={size.id}>
                    {size.name} · {size.width} × {size.height}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </section>

        <aside className="space-y-4 lg:sticky lg:top-20">
          <div className="overflow-hidden rounded-2xl border border-[#e4e3dc] bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-[#efeee9] px-4 py-3">
              <p className="text-sm font-semibold text-[#34463e]">Live preview</p>
              {isRendering && (
                <span className="text-xs text-[#78827b]" role="status">Updating…</span>
              )}
            </div>
            <div className="bg-[#e8e8e2] p-3 sm:p-5">
              <canvas
                aria-label={`Graphic preview: ${copy.reference}`}
                className="mx-auto block max-h-[72vh] w-full rounded-lg object-contain shadow-lg"
                height={selectedSize.height}
                ref={canvasRef}
                width={selectedSize.width}
              />
            </div>
            <div className="grid gap-2 p-4 sm:grid-cols-2 sm:p-5">
              <button
                className={primaryButtonClass}
                disabled={!verseText.trim() || isRendering}
                onClick={() => void exportPng()}
                type="button"
              >
                <Download aria-hidden="true" size={17} />
                Download PNG
              </button>
              <button
                className={secondaryButtonClass}
                disabled={!verseText.trim() || isRendering || isSaving}
                onClick={() => void saveToHistory()}
                type="button"
              >
                <Save aria-hidden="true" size={17} />
                {isSaving ? "Saving…" : "Save to History"}
              </button>
            </div>
          </div>
          {(error || status) && (
            <p
              className={`rounded-xl px-4 py-3 text-sm ${
                error ? "bg-red-50 text-red-800" : "bg-[#f0f7f1] text-[#28583d]"
              }`}
              role={error ? "alert" : "status"}
            >
              {error || status}
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}

const inputClass =
  "min-h-12 w-full rounded-xl border border-[#dfe2dc] bg-white px-3 text-sm text-[#273831] outline-none placeholder:text-[#929a94] focus:border-[#173a32] focus:ring-2 focus:ring-[#173a32]/10";
const primaryButtonClass =
  "flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#173a32] px-4 text-sm font-semibold text-white hover:bg-[#245146] disabled:cursor-not-allowed disabled:opacity-60";
const secondaryButtonClass =
  "flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[#dfe2dc] bg-white px-4 text-sm font-semibold text-[#45564c] hover:bg-[#f4f4ef] disabled:cursor-not-allowed disabled:opacity-60";

function modeButtonClass(active: boolean) {
  return `flex min-h-11 items-center justify-center gap-2 rounded-lg text-sm font-semibold ${
    active ? "bg-[#173a32] text-white" : "text-[#647069] hover:bg-[#f4f4ef]"
  }`;
}

async function canvasToBlob(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error("Your browser could not export this graphic."));
      }
    }, "image/png");
  });
}

function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80) || "herald-graphic";
}

function isScriptureResponse(
  value: unknown,
): value is {
  reference: string;
  text: string;
  translation: string;
  translationNote: string;
} {
  return (
    typeof value === "object" &&
    value !== null &&
    "reference" in value &&
    typeof value.reference === "string" &&
    "text" in value &&
    typeof value.text === "string" &&
    "translation" in value &&
    typeof value.translation === "string" &&
    "translationNote" in value &&
    typeof value.translationNote === "string"
  );
}

function isErrorResponse(value: unknown): value is { error: string } {
  return (
    typeof value === "object" &&
    value !== null &&
    "error" in value &&
    typeof value.error === "string"
  );
}

async function fetchScripture(reference: string) {
  const response = await fetch(
    `/api/scripture?reference=${encodeURIComponent(reference)}`,
  );
  let result: unknown;
  try {
    result = await response.json();
  } catch {
    throw new Error("The scripture lookup returned an invalid response.");
  }
  if (!response.ok || !isScriptureResponse(result)) {
    throw new Error(
      isErrorResponse(result)
        ? result.error
        : "The scripture lookup could not be completed.",
    );
  }
  return result;
}
