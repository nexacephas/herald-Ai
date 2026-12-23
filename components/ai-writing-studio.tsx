"use client";

import { useState, type FormEvent } from "react";
import { Clipboard, Sparkles } from "lucide-react";

const TASKS = [
  { id: "caption", label: "Social caption" },
  { id: "hashtags", label: "Hashtags" },
  { id: "announcement", label: "Announcement script" },
  { id: "sermon_summary", label: "Sermon summary" },
] as const;

const TONES = [
  { id: "warm", label: "Warm" },
  { id: "joyful", label: "Joyful" },
  { id: "uplifting", label: "Uplifting" },
  { id: "formal", label: "Formal" },
] as const;

export function AiWritingStudio() {
  const [task, setTask] = useState<(typeof TASKS)[number]["id"]>("caption");
  const [tone, setTone] = useState<(typeof TONES)[number]["id"]>("warm");
  const [notes, setNotes] = useState("");
  const [draft, setDraft] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");

  async function generateDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!notes.trim()) {
      setError("Add event details or sermon notes first.");
      return;
    }

    setIsGenerating(true);
    setError("");
    setStatus("");
    try {
      const response = await fetch("/api/ai/write", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task, tone, notes }),
      });
      const payload: unknown = await readResponse(response);
      if (!response.ok || !isDraftResponse(payload)) {
        throw new Error(
          isErrorResponse(payload)
            ? payload.error
            : "AI writing could not complete the request.",
        );
      }
      setDraft(payload.draft);
      setStatus("Draft created. Review and edit it before using it.");
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "AI writing could not complete the request.",
      );
    } finally {
      setIsGenerating(false);
    }
  }

  async function copyDraft() {
    if (!draft.trim()) {
      return;
    }
    try {
      await navigator.clipboard.writeText(draft);
      setError("");
      setStatus("Draft copied to your clipboard.");
    } catch {
      setError("Could not copy the draft. Select the text and copy it manually.");
      setStatus("");
    }
  }

  return (
    <div className="mx-auto max-w-5xl">
      <header className="mb-6">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#78827b]">
          Writing assistant
        </p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[#173a32]">
          AI writing
        </h1>
        <p className="mt-2 max-w-2xl leading-7 text-[#69746d]">
          Create a first draft from details you provide. Every result stays
          editable before you copy or use it.
        </p>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <form
          className="space-y-5 rounded-2xl border border-[#e4e3dc] bg-white p-5 shadow-sm sm:p-6"
          onSubmit={generateDraft}
        >
          <label className="block text-sm font-semibold text-[#34463e]">
            What do you need?
            <select
              className={`${inputClass} mt-2`}
              onChange={(event) =>
                setTask(event.target.value as (typeof TASKS)[number]["id"])
              }
              value={task}
            >
              {TASKS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-sm font-semibold text-[#34463e]">
            Tone
            <select
              className={`${inputClass} mt-2`}
              onChange={(event) =>
                setTone(event.target.value as (typeof TONES)[number]["id"])
              }
              value={tone}
            >
              {TONES.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-sm font-semibold text-[#34463e]">
            Event details or sermon notes
            <textarea
              className={`${inputClass} mt-2 min-h-56 resize-y py-3`}
              maxLength={12_000}
              onChange={(event) => {
                setNotes(event.target.value);
                setError("");
              }}
              placeholder={
                task === "sermon_summary"
                  ? "Paste sermon notes. The summary will use only the information you provide."
                  : "Include the event, date, time, venue, audience or key points you want mentioned."
              }
              required
              value={notes}
            />
            <span className="mt-1 block text-right text-xs font-normal text-[#78827b]">
              {notes.length.toLocaleString()} / 12,000
            </span>
          </label>

          <button
            className={primaryButtonClass}
            disabled={isGenerating || !notes.trim()}
            type="submit"
          >
            <Sparkles aria-hidden="true" size={18} />
            {isGenerating ? "Writing your draft…" : "Generate draft"}
          </button>
          <p className="text-xs leading-5 text-[#78827b]">
            AI text may be inaccurate. Review names, dates and claims before
            publishing. This tool does not generate lyrics or scripture.
          </p>
        </form>

        <section className="rounded-2xl border border-[#e4e3dc] bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold text-[#173a32]">Your editable draft</h2>
              <p className="mt-1 text-sm text-[#78827b]">
                Edit the text freely before copying it.
              </p>
            </div>
            <button
              aria-label="Copy draft"
              className={iconButtonClass}
              disabled={!draft.trim()}
              onClick={() => void copyDraft()}
              type="button"
            >
              <Clipboard aria-hidden="true" size={18} />
            </button>
          </div>
          <textarea
            aria-label="Editable AI draft"
            className={`${inputClass} mt-4 min-h-64 resize-y py-3`}
            maxLength={8_000}
            onChange={(event) => {
              setDraft(event.target.value);
              setStatus("");
            }}
            placeholder="Your draft will appear here. You can also write or paste your own text."
            value={draft}
          />
          {(error || status) && (
            <p
              className={`mt-3 rounded-xl px-4 py-3 text-sm ${
                error ? "bg-red-50 text-red-800" : "bg-[#f0f7f1] text-[#28583d]"
              }`}
              role={error ? "alert" : "status"}
            >
              {error || status}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}

const inputClass =
  "min-h-12 w-full rounded-xl border border-[#dfe2dc] bg-white px-3 text-base text-[#273831] outline-none placeholder:text-[#929a94] focus:border-[#173a32] focus:ring-2 focus:ring-[#173a32]/10";
const primaryButtonClass =
  "flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#173a32] px-4 text-sm font-semibold text-white hover:bg-[#245146] disabled:cursor-not-allowed disabled:opacity-60";
const iconButtonClass =
  "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#dfe2dc] text-[#45564c] hover:bg-[#f4f4ef] disabled:cursor-not-allowed disabled:opacity-50";

async function readResponse(response: Response) {
  try {
    return (await response.json()) as unknown;
  } catch {
    throw new Error("The AI service returned an unreadable response.");
  }
}

function isDraftResponse(value: unknown): value is { draft: string } {
  return (
    typeof value === "object" &&
    value !== null &&
    "draft" in value &&
    typeof value.draft === "string"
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
