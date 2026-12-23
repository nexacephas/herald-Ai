"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Download, Eye, PencilLine, Save } from "lucide-react";
import {
  renderFlyer,
  type FlyerBrand,
  type FlyerCopy,
  type FlyerDimensions,
} from "@/lib/flyer-renderer";
import {
  saveDesignToHistory,
  type DesignAsset,
} from "@/lib/design-storage";
import type { FlyerDesignPayload } from "@/lib/design-payloads";

const TEMPLATES = [
  {
    id: "sunday",
    name: "Sunday service",
    label: "SUNDAY WORSHIP",
    title: "SUNDAY WORSHIP",
    subtitle: "Join us for worship, prayer and the Word.",
    eventDetails: "Sunday · 8:00 AM",
  },
  {
    id: "midweek",
    name: "Midweek service",
    label: "MIDWEEK GATHERING",
    title: "MIDWEEK SERVICE",
    subtitle: "A moment to pause, pray and grow together.",
    eventDetails: "Wednesday · 6:00 PM",
  },
  {
    id: "programme",
    name: "Programme",
    label: "SPECIAL PROGRAMME",
    title: "YOU'RE INVITED",
    subtitle: "Come and be part of a special time in God's presence.",
    eventDetails: "Saturday · 10:00 AM",
  },
  {
    id: "birthday",
    name: "Birthday",
    label: "CELEBRATING A LIFE",
    title: "HAPPY BIRTHDAY",
    subtitle: "May your year be filled with grace, joy and new beginnings.",
    eventDetails: "Celebrating you today",
  },
  {
    id: "wedding",
    name: "Wedding",
    label: "A CELEBRATION OF LOVE",
    title: "JOIN US TO CELEBRATE",
    subtitle: "Together with our families, we invite you to share our joy.",
    eventDetails: "Saturday · 12:00 PM",
  },
  {
    id: "thanksgiving",
    name: "Thanksgiving",
    label: "A HEART OF GRATITUDE",
    title: "THANKSGIVING SERVICE",
    subtitle: "Come with a grateful heart as we give thanks together.",
    eventDetails: "Sunday · 9:00 AM",
  },
  {
    id: "christmas",
    name: "Christmas",
    label: "SEASON OF JOY",
    title: "THE GIFT OF HOPE",
    subtitle: "Celebrate the joy and wonder of Christmas with us.",
    eventDetails: "Christmas Day · 9:00 AM",
  },
  {
    id: "easter",
    name: "Easter",
    label: "HE IS RISEN",
    title: "HE IS RISEN",
    subtitle: "Join us as we celebrate the hope of the resurrection.",
    eventDetails: "Easter Sunday · 8:00 AM",
  },
] as const;

const SIZES = [
  { id: "square", name: "Square post", width: 1080, height: 1080 },
  { id: "portrait", name: "Portrait post", width: 1080, height: 1350 },
  { id: "story", name: "Story", width: 1080, height: 1920 },
  { id: "landscape", name: "Landscape", width: 1920, height: 1080 },
] as const satisfies readonly (FlyerDimensions & {
  id: string;
  name: string;
})[];

type TemplateId = (typeof TEMPLATES)[number]["id"];
type SizeId = (typeof SIZES)[number]["id"];
type EditableFlyerField = Exclude<keyof FlyerCopy, "label">;

export function FlyerBuilder({
  brand,
  serviceTimes,
  initialData,
  initialPhotoUrl,
}: {
  brand: FlyerBrand;
  serviceTimes: string[];
  initialData?: FlyerDesignPayload;
  initialPhotoUrl?: string | null;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const renderRevision = useRef(0);
  const [templateId, setTemplateId] = useState<TemplateId>(() =>
    isTemplateId(initialData?.templateId) ? initialData.templateId : "sunday",
  );
  const [sizeId, setSizeId] = useState<SizeId>(() =>
    isSizeId(initialData?.sizeId) ? initialData.sizeId : "square",
  );
  const [copy, setCopy] = useState<FlyerCopy>(() =>
    initialData?.copy ??
      getTemplateCopy(
        isTemplateId(initialData?.templateId) ? initialData.templateId : "sunday",
        serviceTimes,
      ),
  );
  const [photoUrl, setPhotoUrl] = useState<string | null>(initialPhotoUrl ?? null);
  const [photoName, setPhotoName] = useState(initialPhotoUrl ? "Saved background photo" : "");
  const [photoError, setPhotoError] = useState("");
  const [renderError, setRenderError] = useState("");
  const [exportError, setExportError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [saveStatus, setSaveStatus] = useState("");
  const [isRendering, setIsRendering] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [mobileView, setMobileView] = useState<"edit" | "preview">("edit");

  const selectedSize = SIZES.find((size) => size.id === sizeId) ?? SIZES[0];
  const selectedTemplate =
    TEMPLATES.find((template) => template.id === templateId) ?? TEMPLATES[0];

  useEffect(() => {
    if (photoUrl?.startsWith("blob:")) {
      return () => URL.revokeObjectURL(photoUrl);
    }
  }, [photoUrl]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const revision = ++renderRevision.current;
    const isCurrentRender = () => renderRevision.current === revision;
    setIsRendering(true);
    setRenderError("");

    renderFlyer(canvas, brand, copy, selectedSize, photoUrl, isCurrentRender)
      .then(() => {
        if (isCurrentRender()) {
          setIsRendering(false);
        }
      })
      .catch((error: unknown) => {
        if (isCurrentRender()) {
          setIsRendering(false);
          setRenderError(
            error instanceof Error
              ? error.message
              : "The flyer preview could not be rendered.",
          );
        }
      });

    return () => {
      renderRevision.current += 1;
    };
  }, [brand, copy, photoUrl, selectedSize]);

  function chooseTemplate(template: TemplateId) {
    setTemplateId(template);
    setCopy(getTemplateCopy(template, serviceTimes));
    setExportError("");
  }

  function updateCopy(field: EditableFlyerField, value: string) {
    setCopy((current) => ({ ...current, [field]: value }));
    setExportError("");
  }

  function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) {
      return;
    }

    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setPhotoError("Choose a PNG, JPG or WebP photo.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setPhotoError("Choose a photo that is 10 MB or smaller.");
      return;
    }

    setPhotoError("");
    setPhotoName(file.name);
    setPhotoUrl(URL.createObjectURL(file));
    setExportError("");
  }

  function removePhoto() {
    setPhotoUrl(null);
    setPhotoName("");
    setPhotoError("");
  }

  async function exportPng() {
    const canvas = canvasRef.current;
    if (!canvas || isRendering) {
      return;
    }

    setIsExporting(true);
    setExportError("");

    try {
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((result) => {
          if (result) {
            resolve(result);
          } else {
            reject(new Error("Your browser could not export this flyer."));
          }
        }, "image/png");
      });
      const objectUrl = URL.createObjectURL(blob);
      const download = document.createElement("a");
      download.href = objectUrl;
      download.download = `${slugify(copy.title)}-${selectedSize.width}x${selectedSize.height}.png`;
      download.click();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch (error) {
      setExportError(
        error instanceof Error
          ? error.message
          : "The PNG could not be downloaded. Please try again.",
      );
    } finally {
      setIsExporting(false);
    }
  }

  async function saveToHistory() {
    const canvas = canvasRef.current;
    if (!canvas || isRendering || renderError) {
      setSaveError("Wait for the flyer preview to finish before saving.");
      return;
    }

    setIsSaving(true);
    setSaveError("");
    setSaveStatus("");
    try {
      const exportBlob = await canvasToBlob(canvas);
      const assets: DesignAsset[] = [
        {
          key: "export",
          fileName: "flyer.png",
          blob: exportBlob,
          contentType: "image/png",
        },
      ];

      if (photoUrl) {
        const response = await fetch(photoUrl);
        if (!response.ok) {
          throw new Error("The background photo could not be prepared for History.");
        }
        const photoBlob = await response.blob();
        const photoType = photoBlob.type.toLowerCase();
        const extension =
          photoType === "image/png"
            ? "png"
            : photoType === "image/webp"
              ? "webp"
              : photoType === "image/jpeg"
                ? "jpg"
                : null;
        if (!extension) {
          throw new Error("The background photo format is not supported for History.");
        }
        assets.push({
          key: "background",
          fileName: `background.${extension}`,
          blob: photoBlob,
          contentType: photoType,
        });
      }

      await saveDesignToHistory({
        designType: "flyer",
        title: copy.title.trim() || "Untitled flyer",
        assets,
        createPayload: (assetPaths) => ({
          templateId,
          sizeId,
          copy,
          backgroundPath: assetPaths.background ?? null,
        }),
      });
      setSaveStatus("Flyer saved to History.");
    } catch (caught) {
      setSaveError(
        caught instanceof Error
          ? caught.message
          : "The flyer could not be saved to History.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl pb-28 lg:pb-0">
      <div className="mb-7">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#78827b]">
          Design studio
        </p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[#173a32]">
          Create a flyer
        </h1>
        <p className="mt-2 max-w-2xl leading-7 text-[#69746d]">
          Choose a starting point, edit your message and export a ready-to-share
          PNG. Your church colours, fonts and logo are applied automatically.
        </p>
      </div>

      <div
        aria-label="Flyer views"
        className="mb-4 grid grid-cols-2 rounded-xl border border-[#e4e3dc] bg-white p-1 lg:hidden"
        role="tablist"
      >
        <button
          aria-controls="flyer-editor"
          aria-selected={mobileView === "edit"}
          className={`flex min-h-11 items-center justify-center gap-2 rounded-lg text-sm font-semibold transition-colors ${
            mobileView === "edit"
              ? "bg-[#173a32] text-white"
              : "text-[#647069] hover:bg-[#f4f4ef]"
          }`}
          id="flyer-edit-tab"
          onClick={() => setMobileView("edit")}
          role="tab"
          type="button"
        >
          <PencilLine aria-hidden="true" size={17} />
          Edit
        </button>
        <button
          aria-controls="flyer-preview"
          aria-selected={mobileView === "preview"}
          className={`flex min-h-11 items-center justify-center gap-2 rounded-lg text-sm font-semibold transition-colors ${
            mobileView === "preview"
              ? "bg-[#173a32] text-white"
              : "text-[#647069] hover:bg-[#f4f4ef]"
          }`}
          id="flyer-preview-tab"
          onClick={() => setMobileView("preview")}
          role="tab"
          type="button"
        >
          <Eye aria-hidden="true" size={17} />
          Preview
        </button>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
        <section
          aria-labelledby="flyer-edit-tab"
          className={mobileView === "edit" ? "space-y-5 lg:block" : "hidden lg:block"}
          id="flyer-editor"
          role="tabpanel"
        >
          <div className="rounded-2xl border border-[#e4e3dc] bg-white p-5 shadow-sm sm:p-6">
            <SectionHeading number="01" title="Choose a template" />
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {TEMPLATES.map((template) => (
                <button
                  aria-pressed={templateId === template.id}
                  className={`min-h-12 rounded-xl border px-3 py-2 text-left text-sm font-medium transition ${
                    templateId === template.id
                      ? "border-[#173a32] bg-[#edf3ef] text-[#173a32] ring-2 ring-[#173a32]/10"
                      : "border-[#e5e6df] bg-white text-[#526057] hover:border-[#bac9bf]"
                  }`}
                  key={template.id}
                  onClick={() => chooseTemplate(template.id)}
                  type="button"
                >
                  {template.name}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#e4e3dc] bg-white p-5 shadow-sm sm:p-6">
            <SectionHeading number="02" title="Your message" />
            <div className="mt-4 space-y-4">
              <TextField
                label="Main heading"
                maxLength={100}
                onChange={(value) => updateCopy("title", value)}
                value={copy.title}
              />
              <TextAreaField
                label="Supporting message"
                maxLength={220}
                onChange={(value) => updateCopy("subtitle", value)}
                rows={3}
                value={copy.subtitle}
              />
              <TextField
                label="Date or event details"
                maxLength={100}
                onChange={(value) => updateCopy("eventDetails", value)}
                value={copy.eventDetails}
              />
              <TextField
                label="Venue (optional)"
                maxLength={120}
                onChange={(value) => updateCopy("location", value)}
                placeholder="Leave blank to use the church address"
                value={copy.location}
              />
            </div>
          </div>

          <div className="rounded-2xl border border-[#e4e3dc] bg-white p-5 shadow-sm sm:p-6">
            <SectionHeading number="03" title="Photo and size" />
            <div className="mt-4 grid gap-5 sm:grid-cols-2">
              <div>
                <span className="mb-2 block text-sm font-semibold text-[#34463e]">
                  Background photo
                </span>
                <label className="flex min-h-12 cursor-pointer items-center justify-center rounded-xl border border-dashed border-[#bdc8be] px-3 text-sm font-semibold text-[#45564c] hover:bg-[#f6f7f3]">
                  {photoName ? "Choose a different photo" : "Upload a photo"}
                  <input
                    accept="image/png,image/jpeg,image/webp"
                    className="sr-only"
                    onChange={handlePhotoChange}
                    type="file"
                  />
                </label>
                {photoName && (
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="truncate text-xs text-[#78827b]">
                      {photoName}
                    </span>
                    <button
                      className="shrink-0 text-xs font-semibold text-[#6b4b35] underline"
                      onClick={removePhoto}
                      type="button"
                    >
                      Remove
                    </button>
                  </div>
                )}
                <p className="mt-2 text-xs leading-5 text-[#8a948d]">
                  PNG, JPG or WebP · up to 10 MB. The photo stays in this
                  browser.
                </p>
                {photoError && (
                  <p className="mt-2 text-xs text-red-700" role="alert">
                    {photoError}
                  </p>
                )}
              </div>
              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-[#34463e]">
                  Export size
                </span>
                <select
                  className={inputClass}
                  onChange={(event) => {
                    setSizeId(event.target.value as SizeId);
                    setExportError("");
                  }}
                  value={sizeId}
                >
                  {SIZES.map((size) => (
                    <option key={size.id} value={size.id}>
                      {size.name} · {size.width} × {size.height}
                    </option>
                  ))}
                </select>
                <span className="mt-2 block text-xs text-[#8a948d]">
                  Preview and PNG use the selected dimensions.
                </span>
              </label>
            </div>
            <div className="mt-5">
              <button
                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#dfe2dc] bg-white px-4 text-sm font-semibold text-[#45564c] hover:bg-[#f4f4ef] disabled:cursor-not-allowed disabled:opacity-60"
                disabled={isRendering || isSaving || Boolean(renderError)}
                onClick={() => void saveToHistory()}
                type="button"
              >
                <Save aria-hidden="true" size={17} />
                {isSaving ? "Saving…" : "Save to History"}
              </button>
              {(saveError || saveStatus) && (
                <p
                  className={`mt-2 text-sm ${
                    saveError ? "text-red-700" : "text-[#28583d]"
                  }`}
                  role={saveError ? "alert" : "status"}
                >
                  {saveError || saveStatus}
                </p>
              )}
            </div>
          </div>
        </section>

        <aside
          aria-labelledby="flyer-preview-tab"
          className={`lg:sticky lg:top-20 lg:block ${
            mobileView === "preview" ? "block" : "hidden"
          }`}
          id="flyer-preview"
          role="tabpanel"
        >
          <div className="overflow-hidden rounded-2xl border border-[#e4e3dc] bg-white shadow-sm">
            <div className="flex items-center justify-between gap-3 border-b border-[#efeee9] px-4 py-3 sm:px-5">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#34463e]">
                  Live preview
                </p>
                <p className="mt-0.5 text-xs text-[#89938c]">
                  {selectedSize.width} × {selectedSize.height} px ·{" "}
                  {selectedTemplate.name}
                </p>
              </div>
              {isRendering && (
                <span className="shrink-0 text-xs text-[#78827b]" role="status">
                  Updating…
                </span>
              )}
            </div>
            <div className="flex min-h-64 items-center justify-center bg-[#e8e8e2] p-3 sm:min-h-96 sm:p-5">
              <canvas
                aria-label={`Flyer preview: ${copy.title}`}
                className="max-h-[72vh] w-full rounded-lg object-contain shadow-lg"
                height={selectedSize.height}
                ref={canvasRef}
                width={selectedSize.width}
              />
            </div>
            <div className="space-y-3 p-4 sm:p-5">
              <p className="text-xs leading-5 text-[#78827b]">
                All text is typeset by Herald AI. Your brand kit is built into
                the design.
              </p>
              {renderError && (
                <p className="text-sm text-red-700" role="alert">
                  {renderError}
                </p>
              )}
              {exportError && (
                <p className="text-sm text-red-700" role="alert">
                  {exportError}
                </p>
              )}
              <button
                className="hidden min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#173a32] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#245146] disabled:cursor-not-allowed disabled:opacity-60 lg:flex"
                disabled={isRendering || isExporting || Boolean(renderError)}
                onClick={exportPng}
                type="button"
              >
                <Download aria-hidden="true" size={17} />
                {isExporting ? "Preparing PNG…" : "Download PNG"}
              </button>
            </div>
          </div>
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-30 border-t border-[#e5e5de] bg-[#f9f8f5]/95 px-4 py-2 backdrop-blur lg:hidden">
        <div className="mx-auto max-w-lg">
          {(renderError || exportError) && (
            <p className="mb-2 text-center text-xs text-red-700" role="alert">
              {renderError || exportError}
            </p>
          )}
          <button
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#173a32] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#245146] disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isRendering || isExporting || Boolean(renderError)}
            onClick={exportPng}
            type="button"
          >
            <Download aria-hidden="true" size={17} />
            {isExporting ? "Preparing PNG…" : "Download PNG"}
          </button>
        </div>
      </div>
    </div>
  );
}

function getTemplateCopy(
  templateId: TemplateId,
  serviceTimes: string[],
): FlyerCopy {
  const template = TEMPLATES.find((item) => item.id === templateId) ?? TEMPLATES[0];
  const defaultTime =
    templateId === "midweek"
      ? serviceTimes[1] ?? template.eventDetails
      : serviceTimes[0] ?? template.eventDetails;

  return {
    label: template.label,
    title: template.title,
    subtitle: template.subtitle,
    eventDetails:
      templateId === "sunday" || templateId === "midweek" ? defaultTime : template.eventDetails,
    location: "",
  };
}

function slugify(value: string) {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 60) || "herald-flyer"
  );
}

function isTemplateId(value: string | undefined): value is TemplateId {
  return TEMPLATES.some((template) => template.id === value);
}

function isSizeId(value: string | undefined): value is SizeId {
  return SIZES.some((size) => size.id === value);
}

function canvasToBlob(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error("Your browser could not export this flyer."));
      }
    }, "image/png");
  });
}

function SectionHeading({ number, title }: { number: string; title: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#f4efdf] text-xs font-bold text-[#80652a]">
        {number}
      </span>
      <h2 className="font-semibold text-[#173a32]">{title}</h2>
    </div>
  );
}

const inputClass =
  "min-h-12 w-full rounded-xl border border-[#dfe2dc] bg-white px-3.5 text-base text-[#273831] outline-none transition focus:border-[#638477] focus:ring-4 focus:ring-[#173a32]/10";

function TextField({
  label,
  maxLength,
  onChange,
  placeholder,
  value,
}: {
  label: string;
  maxLength: number;
  onChange: (value: string) => void;
  placeholder?: string;
  value: string;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-[#34463e]">
        {label}
      </span>
      <input
        className={inputClass}
        maxLength={maxLength}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        value={value}
      />
    </label>
  );
}

function TextAreaField({
  label,
  maxLength,
  onChange,
  rows,
  value,
}: {
  label: string;
  maxLength: number;
  onChange: (value: string) => void;
  rows: number;
  value: string;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-[#34463e]">
        {label}
      </span>
      <textarea
        className={`${inputClass} resize-y py-3`}
        maxLength={maxLength}
        onChange={(event) => onChange(event.target.value)}
        rows={rows}
        value={value}
      />
    </label>
  );
}
