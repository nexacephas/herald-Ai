"use client";

import Image from "next/image";
import { useState, type ChangeEvent } from "react";
import { useActionState } from "react";
import { saveBrandKitAction } from "@/app/actions/brand-kit";
import { createClient } from "@/lib/supabase/client";

const FONTS = ["Arial", "Georgia", "Inter", "Trebuchet MS", "Verdana"];
const SOCIAL_FIELDS = [
  ["instagram", "Instagram"],
  ["facebook", "Facebook"],
  ["tiktok", "TikTok"],
  ["youtube", "YouTube"],
  ["whatsapp", "WhatsApp"],
] as const;

export type BrandKitInitialValues = {
  name: string;
  logoPath: string;
  logoUrl: string | null;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  headingFont: string;
  bodyFont: string;
  serviceTimes: string[];
  address: string;
  socialHandles: Record<string, string>;
};

export function BrandKitForm({
  initial,
}: {
  initial: BrandKitInitialValues;
}) {
  const [state, formAction, pending] = useActionState(saveBrandKitAction, null);
  const [logoPath, setLogoPath] = useState(initial.logoPath);
  const [logoPreview, setLogoPreview] = useState(initial.logoUrl);
  const [uploadError, setUploadError] = useState("");
  const [uploading, setUploading] = useState(false);

  async function handleLogoUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    if (!file) {
      return;
    }
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setUploadError("Choose a PNG, JPG or WebP logo.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError("Your logo must be 5 MB or smaller.");
      return;
    }

    setUploadError("");
    setUploading(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        setUploadError(userError?.message ?? "Sign in again before uploading.");
        return;
      }

      const extension = file.type === "image/jpeg" ? "jpg" : file.type.slice(6);
      const path = `${user.id}/${crypto.randomUUID()}.${extension}`;
      const { error } = await supabase.storage
        .from("brand-assets")
        .upload(path, file, { contentType: file.type, upsert: false });

      if (error) {
        setUploadError(`Logo upload failed: ${error.message}`);
        return;
      }

      setLogoPath(path);
      setLogoPreview(URL.createObjectURL(file));
    } catch (error) {
      setUploadError(
        error instanceof Error
          ? `Logo upload failed: ${error.message}`
          : "Logo upload failed. Please try again.",
      );
    } finally {
      setUploading(false);
    }
  }

  return (
    <form
      action={formAction}
      className="space-y-6 rounded-2xl border border-[#e4e3dc] bg-white p-5 shadow-sm sm:p-7"
    >
      <section>
        <h2 className="font-semibold text-[#173a32]">Church identity</h2>
        <p className="mt-1 text-sm text-[#78827b]">
          Start with the name and logo your team uses most.
        </p>
        <div className="mt-5 grid gap-5 sm:grid-cols-[1fr_0.8fr]">
          <Field label="Church name" required>
            <input
              className={inputClass}
              defaultValue={initial.name}
              maxLength={120}
              name="name"
              placeholder="e.g. Grace Community Church"
              required
            />
          </Field>
          <div>
            <span className="mb-2 block text-sm font-semibold text-[#34463e]">
              Church logo
            </span>
            <div className="flex min-h-14 items-center gap-3">
              {logoPreview ? (
                <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#e4e3dc] bg-white p-1">
                  <Image
                    alt="Church logo preview"
                    className="object-contain"
                    fill
                    sizes="56px"
                    src={logoPreview}
                    unoptimized
                  />
                </div>
              ) : (
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-dashed border-[#d4d8d1] bg-[#fafaf8] text-xs font-bold text-[#a2aaa3]">
                  LOGO
                </div>
              )}
              <label className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-[#dfe2dc] px-3 text-sm font-semibold text-[#45564c] hover:bg-[#f6f6f2]">
                {uploading ? "Uploading…" : "Choose logo"}
                <input
                  accept="image/png,image/jpeg,image/webp"
                  className="sr-only"
                  disabled={uploading}
                  onChange={handleLogoUpload}
                  type="file"
                />
              </label>
            </div>
            <p className="mt-2 text-xs text-[#8a948d]">
              PNG, JPG or WebP · 5 MB maximum
            </p>
            {uploadError && (
              <p className="mt-2 text-xs text-red-700" role="alert">
                {uploadError}
              </p>
            )}
          </div>
        </div>
      </section>

      <div className="h-px bg-[#efeee9]" />

      <section>
        <h2 className="font-semibold text-[#173a32]">Brand colours</h2>
        <p className="mt-1 text-sm text-[#78827b]">
          Use six-digit hex colours. These will be the starting point for your
          designs.
        </p>
        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <ColorField
            label="Primary"
            name="primary_color"
            value={initial.primaryColor}
          />
          <ColorField
            label="Secondary"
            name="secondary_color"
            value={initial.secondaryColor}
          />
          <ColorField
            label="Accent"
            name="accent_color"
            value={initial.accentColor}
          />
        </div>
      </section>

      <div className="h-px bg-[#efeee9]" />

      <section>
        <h2 className="font-semibold text-[#173a32]">Typography</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <SelectField
            label="Heading font"
            name="heading_font"
            value={initial.headingFont}
          />
          <SelectField
            label="Body font"
            name="body_font"
            value={initial.bodyFont}
          />
        </div>
      </section>

      <div className="h-px bg-[#efeee9]" />

      <section>
        <h2 className="font-semibold text-[#173a32]">Church details</h2>
        <div className="mt-4 grid gap-5">
          <Field label="Service times">
            <textarea
              className={`${inputClass} min-h-28 resize-y py-3`}
              defaultValue={initial.serviceTimes.join("\n")}
              maxLength={1200}
              name="service_times"
              placeholder={"Sunday · 8:00 AM\nWednesday · 6:00 PM"}
            />
            <span className="mt-1 block text-xs text-[#8a948d]">
              One service per line.
            </span>
          </Field>
          <Field label="Address">
            <textarea
              className={`${inputClass} min-h-20 resize-y py-3`}
              defaultValue={initial.address}
              maxLength={240}
              name="address"
              placeholder="Street, area, city and state"
            />
          </Field>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {SOCIAL_FIELDS.map(([name, label]) => (
            <Field label={label} key={name}>
              <input
                autoComplete="off"
                className={inputClass}
                defaultValue={initial.socialHandles[name] ?? ""}
                maxLength={100}
                name={name}
                placeholder={name === "whatsapp" ? "+234…" : `@yourchurch`}
              />
            </Field>
          ))}
        </div>
      </section>

      <input name="logo_path" type="hidden" value={logoPath} />

      {state?.error && (
        <p
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          role="alert"
        >
          {state.error}
        </p>
      )}
      {state?.success && (
        <p
          className="rounded-xl border border-[#d6e8db] bg-[#f0f7f1] px-4 py-3 text-sm text-[#28583d]"
          role="status"
        >
          {state.success}
        </p>
      )}

      <div className="flex flex-col-reverse gap-3 border-t border-[#efeee9] pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-5 text-[#8a948d]">
          Your team’s designs will use these saved details.
        </p>
        <button
          className="min-h-12 rounded-xl bg-[#173a32] px-5 text-sm font-semibold text-white hover:bg-[#245146] disabled:cursor-not-allowed disabled:opacity-60"
          disabled={pending || uploading}
          type="submit"
        >
          {pending ? "Saving…" : "Save brand kit"}
        </button>
      </div>
    </form>
  );
}

const inputClass =
  "min-h-12 w-full rounded-xl border border-[#dfe2dc] bg-white px-3.5 text-base text-[#273831] outline-none transition focus:border-[#638477] focus:ring-4 focus:ring-[#173a32]/10";

function Field({
  children,
  label,
  required = false,
}: {
  children: React.ReactNode;
  label: string;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-[#34463e]">
        {label}
        {required && <span className="ml-1 text-[#a66e25]">*</span>}
      </span>
      {children}
    </label>
  );
}

function ColorField({
  label,
  name,
  value,
}: {
  label: string;
  name: string;
  value: string;
}) {
  return (
    <Field label={label}>
      <div className="flex min-h-12 items-center gap-3 rounded-xl border border-[#dfe2dc] bg-white px-3">
        <input
          aria-label={`${label} colour picker`}
          className="h-8 w-9 cursor-pointer rounded-md border-0 bg-transparent p-0"
          defaultValue={value}
          onChange={(event) => {
            const textInput = event.currentTarget
              .closest("label")
              ?.querySelector<HTMLInputElement>(`input[name="${name}"]`);
            if (textInput) {
              textInput.value = event.currentTarget.value.toUpperCase();
            }
          }}
          type="color"
        />
        <input
          className="min-w-0 flex-1 border-0 bg-transparent p-0 font-mono text-sm uppercase text-[#34463e] outline-none"
          defaultValue={value}
          maxLength={7}
          name={name}
          pattern="#[0-9a-fA-F]{6}"
          required
        />
      </div>
    </Field>
  );
}

function SelectField({
  label,
  name,
  value,
}: {
  label: string;
  name: string;
  value: string;
}) {
  return (
    <Field label={label}>
      <select className={inputClass} defaultValue={value} name={name}>
        {FONTS.map((font) => (
          <option key={font} value={font}>
            {font}
          </option>
        ))}
      </select>
    </Field>
  );
}
