"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { BookOpen, Copy, Download, Image as ImageIcon, Music2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { DesignType, Json } from "@/lib/supabase/database.types";

export type HistoryEntry = {
  id: string;
  design_type: DesignType;
  title: string;
  payload: Json;
  export_path: string;
  text_path: string | null;
  created_at: string;
  exportUrl: string;
  previewUrl: string;
  textUrl: string | null;
};

export function HistoryList({ entries }: { entries: HistoryEntry[] }) {
  const router = useRouter();
  const [pendingId, setPendingId] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");

  async function duplicate(entry: HistoryEntry) {
    setPendingId(entry.id);
    setError("");
    setStatus("");
    try {
      const supabase = createClient();
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();
      if (userError) {
        throw new Error(`Could not verify your account: ${userError.message}`);
      }
      if (!user) {
        throw new Error("Sign in again before duplicating a design.");
      }

      const { error: insertError } = await supabase.from("designs").insert({
        design_type: entry.design_type,
        title: `Copy of ${entry.title}`.slice(0, 160),
        payload: entry.payload,
        export_path: entry.export_path,
        text_path: entry.text_path,
        created_by: user.id,
      });
      if (insertError) {
        throw new Error(`Could not duplicate this design: ${insertError.message}`);
      }

      setStatus(`Created a copy of “${entry.title}”.`);
      router.refresh();
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "The design could not be duplicated.",
      );
    } finally {
      setPendingId("");
    }
  }

  if (entries.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-[#d7d9d2] bg-white p-6 text-sm leading-6 text-[#69746d]">
        No saved designs yet. Save a flyer, lyric slide set or verse graphic to
        find it here.
      </p>
    );
  }

  return (
    <div className="space-y-4">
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
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {entries.map((entry) => {
          const Icon = typeIcon(entry.design_type);
          const editHref = `${typePath(entry.design_type)}?design=${encodeURIComponent(entry.id)}`;
          return (
            <li
              className="overflow-hidden rounded-2xl border border-[#e4e3dc] bg-white shadow-sm"
              key={entry.id}
            >
              {entry.design_type === "lyrics" ? (
                <div className="flex aspect-[16/9] items-center justify-center bg-[#edf3ef] text-[#173a32]">
                  <Music2 aria-hidden="true" size={40} />
                </div>
              ) : (
                <a
                  aria-label={`Download ${entry.title}`}
                  className="block bg-[#e8e8e2]"
                  href={entry.exportUrl}
                >
                  <Image
                    alt=""
                    className="aspect-square w-full object-cover"
                    loading="lazy"
                    height={1080}
                    src={entry.previewUrl}
                    unoptimized
                    width={1080}
                  />
                </a>
              )}
              <div className="p-4">
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f4efdf] text-[#80652a]">
                    <Icon aria-hidden="true" size={19} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-[#273831]">
                      {entry.title}
                    </p>
                    <p className="mt-1 text-xs capitalize text-[#78827b]">
                      {entry.design_type} ·{" "}
                      {entry.created_at.slice(0, 10)}
                    </p>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <Link
                    className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#173a32] px-3 text-sm font-semibold text-white hover:bg-[#245146]"
                    href={editHref}
                  >
                    <Icon aria-hidden="true" size={16} />
                    Reopen
                  </Link>
                  <button
                    className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#dfe2dc] bg-white px-3 text-sm font-semibold text-[#45564c] hover:bg-[#f4f4ef] disabled:opacity-60"
                    disabled={pendingId === entry.id}
                    onClick={() => void duplicate(entry)}
                    type="button"
                  >
                    <Copy aria-hidden="true" size={16} />
                    {pendingId === entry.id ? "Copying…" : "Duplicate"}
                  </button>
                </div>
                <div className="mt-2 flex gap-2">
                  <a
                    className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-[#dfe2dc] px-3 text-sm font-semibold text-[#45564c] hover:bg-[#f4f4ef]"
                    href={entry.exportUrl}
                  >
                    <Download aria-hidden="true" size={16} />
                    {entry.design_type === "lyrics" ? "Slides ZIP" : "Download"}
                  </a>
                  {entry.textUrl && (
                    <a
                      className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-[#dfe2dc] px-3 text-sm font-semibold text-[#45564c] hover:bg-[#f4f4ef]"
                      href={entry.textUrl}
                    >
                      <BookOpen aria-hidden="true" size={16} />
                      Lyrics .txt
                    </a>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function typePath(type: DesignType) {
  if (type === "lyrics") {
    return "/create/lyrics";
  }
  if (type === "verse") {
    return "/create/verse";
  }
  return "/create/flyer";
}

function typeIcon(type: DesignType) {
  if (type === "lyrics") {
    return Music2;
  }
  if (type === "verse") {
    return BookOpen;
  }
  return ImageIcon;
}
