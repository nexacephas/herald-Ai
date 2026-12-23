"use client";

import JSZip from "jszip";
import mammoth from "mammoth";
import { useState, type ChangeEvent, type FormEvent } from "react";
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  FileUp,
  Merge,
  Scissors,
  Search,
  Repeat2,
  Save,
  Text,
} from "lucide-react";
import { saveDesignToHistory } from "@/lib/design-storage";
import { renderLyricSlide } from "@/lib/lyric-renderer";
import {
  isChorus,
  lyricsFromSlides,
  readSavedSlides,
  splitLyrics,
  type LyricSlide,
} from "@/lib/lyrics";
import { createClient } from "@/lib/supabase/client";
import type { Database, Json } from "@/lib/supabase/database.types";
import type { FlyerBrand } from "@/lib/flyer-renderer";
import type { LyricsDesignPayload } from "@/lib/design-payloads";

type SavedSong = Pick<
  Database["public"]["Tables"]["songs"]["Row"],
  "id" | "title" | "lyrics" | "slides" | "created_at"
>;

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_LYRIC_LENGTH = 30000;
const DOCX_MIME =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

export function LyricSlideBuilder({
  brand,
  initialData,
}: {
  brand: FlyerBrand;
  initialData?: LyricsDesignPayload;
}) {
  const [songTitle, setSongTitle] = useState(initialData?.songTitle ?? "");
  const [rawLyrics, setRawLyrics] = useState("");
  const [slides, setSlides] = useState<LyricSlide[]>(initialData?.slides ?? []);
  const [searchText, setSearchText] = useState("");
  const [songs, setSongs] = useState<SavedSong[]>([]);
  const [isImporting, setIsImporting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState("");
  const [libraryError, setLibraryError] = useState("");
  const [status, setStatus] = useState("");

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) {
      return;
    }

    setError("");
    setStatus("");
    setIsImporting(true);
    try {
      if (file.size > MAX_FILE_SIZE) {
        throw new Error("Choose a lyrics file that is 10 MB or smaller.");
      }

      const extension = file.name.split(".").pop()?.toLowerCase();
      let text: string;
      if (extension === "txt" && (!file.type || file.type === "text/plain")) {
        text = await file.text();
      } else if (extension === "docx" && (!file.type || file.type === DOCX_MIME)) {
        const result = await mammoth.extractRawText({
          arrayBuffer: await file.arrayBuffer(),
        });
        text = result.value;
      } else {
        throw new Error("Choose a .docx or .txt lyrics file.");
      }

      if (!text.trim()) {
        throw new Error("The selected file does not contain any lyrics.");
      }
      if (text.length > MAX_LYRIC_LENGTH) {
        throw new Error("Lyrics must be 30,000 characters or fewer.");
      }

      const parsed = splitLyrics(text);
      if (parsed.length === 0) {
        throw new Error("No lyric lines could be found in that file.");
      }

      setRawLyrics(text);
      setSlides(parsed);
      setSongTitle((current) => current || file.name.replace(/\.[^.]+$/, ""));
      setStatus(`Imported ${parsed.length} slides. Review them before export.`);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "The lyrics file could not be read.",
      );
    } finally {
      setIsImporting(false);
    }
  }

  function splitPastedLyrics() {
    setError("");
    setStatus("");
    if (!rawLyrics.trim()) {
      setError("Paste lyrics before splitting them into slides.");
      return;
    }
    if (rawLyrics.length > MAX_LYRIC_LENGTH) {
      setError("Lyrics must be 30,000 characters or fewer.");
      return;
    }

    const parsed = splitLyrics(rawLyrics);
    if (parsed.length === 0) {
      setError("No lyric lines could be found.");
      return;
    }
    setSlides(parsed);
    setStatus(`Created ${parsed.length} slides. Review them before export.`);
  }

  function updateSlide(index: number, value: string) {
    const lines = value.replace(/\r/g, "").split("\n");
    setSlides((current) =>
      current.map((slide, slideIndex) =>
        slideIndex === index ? { ...slide, lines } : slide,
      ),
    );
    setStatus("");
  }

  function moveSlide(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= slides.length) {
      return;
    }
    setSlides((current) => {
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function splitSlide(index: number) {
    const slide = slides[index];
    if (!slide || slide.lines.length < 2) {
      return;
    }

    const midpoint = Math.ceil(slide.lines.length / 2);
    const first = { ...slide, lines: slide.lines.slice(0, midpoint) };
    const second = {
      ...slide,
      id: crypto.randomUUID(),
      lines: slide.lines.slice(midpoint),
    };
    setSlides((current) => [
      ...current.slice(0, index),
      first,
      second,
      ...current.slice(index + 1),
    ]);
  }

  function mergeWithNext(index: number) {
    const slide = slides[index];
    const next = slides[index + 1];
    if (!slide || !next || slide.sectionId !== next.sectionId) {
      return;
    }

    setSlides((current) => [
      ...current.slice(0, index),
      { ...slide, lines: [...slide.lines, ...next.lines] },
      ...current.slice(index + 2),
    ]);
  }

  function repeatChorus() {
    const chorus = slides.filter((slide) => isChorus(slide.section));
    if (chorus.length === 0) {
      setError("Add or import a Chorus/Refrain section before repeating it.");
      return;
    }

    const repeatId = crypto.randomUUID();
    const copies = chorus.map((slide) => ({
      ...slide,
      id: crypto.randomUUID(),
      sectionId: `repeat-${repeatId}`,
    }));
    setSlides((current) => [...current, ...copies]);
    setError("");
    setStatus("The chorus has been added to the end of the song.");
  }

  async function saveSong() {
    const title = songTitle.trim();
    const lyrics = lyricsFromSlides(slides);
    if (!title) {
      setError("Add a song title before saving it to your library.");
      return;
    }
    if (slides.length === 0 || !lyrics.trim()) {
      setError("Add lyrics and split them into slides before saving.");
      return;
    }
    if (lyrics.length > MAX_LYRIC_LENGTH) {
      setError("Lyrics must be 30,000 characters or fewer.");
      return;
    }

    setIsSaving(true);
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
        throw new Error("Sign in again before saving this song.");
      }

      const savedSlides: Json = slides.map((slide) => ({
        id: slide.id,
        section: slide.section,
        sectionId: slide.sectionId,
        lines: slide.lines,
      }));
      const { error: saveError } = await supabase.from("songs").insert({
        title,
        lyrics,
        slides: savedSlides,
        created_by: user.id,
      });
      if (saveError) {
        throw new Error(`Could not save this song: ${saveError.message}`);
      }
      setStatus("Song saved to the team library.");
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "The song could not be saved.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function searchLibrary(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSearching(true);
    setLibraryError("");

    try {
      const supabase = createClient();
      const query = supabase
        .from("songs")
        .select("id, title, lyrics, slides, created_at")
        .order("created_at", { ascending: false })
        .limit(50);
      const { data, error: searchError } = searchText.trim()
        ? await query.textSearch("search_document", searchText.trim(), {
            type: "websearch",
            config: "simple",
          })
        : await query;

      if (searchError) {
        throw new Error(`Could not search the song library: ${searchError.message}`);
      }
      setSongs(data ?? []);
      if (data?.length === 0) {
        setLibraryError(
          searchText.trim()
            ? "No songs match that search."
            : "No songs have been saved yet.",
        );
      }
    } catch (caught) {
      setLibraryError(
        caught instanceof Error
          ? caught.message
          : "The song library could not be searched.",
      );
    } finally {
      setIsSearching(false);
    }
  }

  function loadSong(song: SavedSong) {
    const savedSlides = readSavedSlides(song.slides);
    if (!savedSlides || savedSlides.length === 0) {
      setLibraryError("This saved song has invalid or empty slide data.");
      return;
    }
    setSongTitle(song.title);
    setRawLyrics(song.lyrics);
    setSlides(savedSlides);
    setError("");
    setStatus(`Loaded “${song.title}”.`);
  }

  async function exportText() {
    const lyrics = lyricsFromSlides(slides);
    if (!lyrics.trim()) {
      setError("Add lyrics before exporting.");
      return;
    }
    downloadBlob(new Blob([lyrics], { type: "text/plain;charset=utf-8" }), `${slugify(songTitle)}.txt`);
  }

  async function exportPngSlides() {
    if (slides.length === 0) {
      setError("Add lyrics before exporting slides.");
      return;
    }

    setIsExporting(true);
    setError("");
    try {
      const zip = await createSlideArchive(slides, brand);
      downloadBlob(zip, `${slugify(songTitle)}-slides.zip`);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "The PNG slides could not be exported.",
      );
    } finally {
      setIsExporting(false);
    }
  }

  async function saveSlidesToHistory() {
    if (slides.length === 0) {
      setError("Add lyrics before saving slides to history.");
      return;
    }

    setIsSaving(true);
    setError("");
    setStatus("");
    try {
      const [archive, text] = await Promise.all([
        createSlideArchive(slides, brand),
        Promise.resolve(
          new Blob([lyricsFromSlides(slides)], {
            type: "text/plain;charset=utf-8",
          }),
        ),
      ]);
      const savedSlides: Json = slides.map((slide) => ({
        id: slide.id,
        section: slide.section,
        sectionId: slide.sectionId,
        lines: slide.lines,
      }));
      await saveDesignToHistory({
        designType: "lyrics",
        title: songTitle.trim() || "Untitled lyrics",
        assets: [
          {
            key: "export",
            fileName: "slides.zip",
            blob: archive,
            contentType: "application/zip",
          },
          {
            key: "text",
            fileName: "lyrics.txt",
            blob: text,
            contentType: "text/plain",
          },
        ],
        createPayload: () => ({ songTitle, slides: savedSlides }),
      });
      setStatus("Lyric slides saved to History.");
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "The lyric slides could not be saved.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl">
      <header className="mb-6">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#78827b]">
          Worship media
        </p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[#173a32]">
          Lyric slides
        </h1>
        <p className="mt-2 max-w-2xl leading-7 text-[#69746d]">
          Paste or import lyrics, then review every slide. Herald AI never
          fetches or generates song lyrics.
        </p>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <div className="space-y-5">
          <section className="rounded-2xl border border-[#e4e3dc] bg-white p-5 shadow-sm sm:p-6">
            <h2 className="font-semibold text-[#173a32]">Add a song</h2>
            <label className="mt-4 block">
              <span className="mb-2 block text-sm font-semibold text-[#34463e]">
                Song title
              </span>
              <input
                className={inputClass}
                maxLength={160}
                onChange={(event) => setSongTitle(event.target.value)}
                placeholder="Enter the song title"
                value={songTitle}
              />
            </label>
            <label className="mt-4 block">
              <span className="mb-2 block text-sm font-semibold text-[#34463e]">
                Paste lyrics
              </span>
              <textarea
                className={`${inputClass} min-h-44 resize-y py-3`}
                maxLength={MAX_LYRIC_LENGTH}
                onChange={(event) => setRawLyrics(event.target.value)}
                placeholder={"Verse 1\nFirst lyric line\nSecond lyric line\n\nChorus\nChorus line one\nChorus line two"}
                value={rawLyrics}
              />
            </label>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button
                className={secondaryButtonClass}
                disabled={isImporting}
                onClick={splitPastedLyrics}
                type="button"
              >
                <Text aria-hidden="true" size={17} />
                Split into slides
              </button>
              <label className={`${secondaryButtonClass} cursor-pointer`}>
                <FileUp aria-hidden="true" size={17} />
                {isImporting ? "Reading file…" : "Upload .docx or .txt"}
                <input
                  accept=".docx,.txt,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                  className="sr-only"
                  disabled={isImporting}
                  onChange={handleFileChange}
                  type="file"
                />
              </label>
              <span className="text-xs text-[#78827b]">Up to 10 MB</span>
            </div>
          </section>

          <section className="rounded-2xl border border-[#e4e3dc] bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold text-[#173a32]">Review slides</h2>
                <p className="mt-1 text-sm text-[#78827b]">
                  Two lines per slide. Section labels stay separate.
                </p>
              </div>
              <button
                className={secondaryButtonClass}
                disabled={!slides.some((slide) => isChorus(slide.section))}
                onClick={repeatChorus}
                type="button"
              >
                <Repeat2 aria-hidden="true" size={17} />
                Repeat chorus
              </button>
            </div>

            {slides.length === 0 ? (
              <p className="mt-5 rounded-xl border border-dashed border-[#d7d9d2] p-5 text-sm text-[#78827b]">
                Add a song above to create the first slide.
              </p>
            ) : (
              <ol className="mt-5 space-y-3">
                {slides.map((slide, index) => (
                  <li
                    className="rounded-xl border border-[#e5e6df] bg-[#fafaf8] p-3"
                    key={slide.id}
                  >
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold uppercase tracking-wide text-[#78827b]">
                          Slide {index + 1}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-[#80652a]">
                          {slide.section}
                        </p>
                      </div>
                      <div className="flex shrink-0 gap-1">
                        <IconButton
                          label={`Move slide ${index + 1} up`}
                          disabled={index === 0}
                          onClick={() => moveSlide(index, -1)}
                        >
                          <ArrowUp aria-hidden="true" size={17} />
                        </IconButton>
                        <IconButton
                          label={`Move slide ${index + 1} down`}
                          disabled={index === slides.length - 1}
                          onClick={() => moveSlide(index, 1)}
                        >
                          <ArrowDown aria-hidden="true" size={17} />
                        </IconButton>
                        <IconButton
                          label={`Split slide ${index + 1}`}
                          disabled={slide.lines.length < 2}
                          onClick={() => splitSlide(index)}
                        >
                          <Scissors aria-hidden="true" size={17} />
                        </IconButton>
                        <IconButton
                          label={`Merge slide ${index + 1} with the next slide`}
                          disabled={
                            index === slides.length - 1 ||
                            slides[index + 1]?.sectionId !== slide.sectionId
                          }
                          onClick={() => mergeWithNext(index)}
                        >
                          <Merge aria-hidden="true" size={17} />
                        </IconButton>
                      </div>
                    </div>
                    <textarea
                      aria-label={`Lyrics for slide ${index + 1}`}
                      className={`${inputClass} min-h-20 resize-y py-2.5`}
                      maxLength={4000}
                      onChange={(event) => updateSlide(index, event.target.value)}
                      value={slide.lines.join("\n")}
                    />
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-20">
          <section className="rounded-2xl border border-[#e4e3dc] bg-white p-5 shadow-sm sm:p-6">
            <h2 className="font-semibold text-[#173a32]">Export</h2>
            <div className="mt-4 grid gap-2">
              <button
                className={primaryButtonClass}
                disabled={slides.length === 0 || isExporting}
                onClick={exportText}
                type="button"
              >
                <Text aria-hidden="true" size={17} />
                Export .txt
              </button>
              <button
                className={secondaryButtonClass}
                disabled={slides.length === 0 || isExporting}
                onClick={exportPngSlides}
                type="button"
              >
                <BookOpen aria-hidden="true" size={17} />
                {isExporting ? "Preparing PNG slides…" : "Export PNG slides (.zip)"}
              </button>
            </div>
            <p className="mt-3 text-xs leading-5 text-[#78827b]">
              The .txt export separates slides with a blank line. The ZIP
              contains individual 1920 × 1080 PNGs styled with your church
              brand.
            </p>
            <div className="mt-4 grid gap-2 border-t border-[#efeee9] pt-4">
              <button
                className={primaryButtonClass}
                disabled={slides.length === 0 || isSaving}
                onClick={saveSlidesToHistory}
                type="button"
              >
                <Save aria-hidden="true" size={17} />
                {isSaving ? "Saving…" : "Save slides to History"}
              </button>
              <button
                className={secondaryButtonClass}
                disabled={slides.length === 0 || isSaving}
                onClick={saveSong}
                type="button"
              >
                <Save aria-hidden="true" size={17} />
                {isSaving ? "Saving…" : "Save song to library"}
              </button>
            </div>
          </section>

          <section className="rounded-2xl border border-[#e4e3dc] bg-white p-5 shadow-sm sm:p-6">
            <h2 className="font-semibold text-[#173a32]">Song library</h2>
            <form className="mt-3 flex gap-2" onSubmit={searchLibrary}>
              <input
                aria-label="Search saved songs"
                className={inputClass}
                onChange={(event) => setSearchText(event.target.value)}
                placeholder="Search title or lyrics"
                value={searchText}
              />
              <button
                aria-label="Search song library"
                className="flex min-h-12 min-w-12 items-center justify-center rounded-xl bg-[#173a32] text-white disabled:opacity-60"
                disabled={isSearching}
                type="submit"
              >
                <Search aria-hidden="true" size={19} />
              </button>
            </form>
            {libraryError && (
              <p className="mt-3 text-sm text-[#69746d]" role="status">
                {libraryError}
              </p>
            )}
            {songs.length > 0 && (
              <ul className="mt-3 divide-y divide-[#efeee9]">
                {songs.map((song) => (
                  <li className="py-2" key={song.id}>
                    <button
                      className="min-h-11 w-full rounded-lg px-2 text-left hover:bg-[#f4f4ef]"
                      onClick={() => loadSong(song)}
                      type="button"
                    >
                      <span className="block truncate text-sm font-semibold text-[#34463e]">
                        {song.title}
                      </span>
                      <span className="mt-0.5 block text-xs text-[#78827b]">
                        {new Date(song.created_at).toLocaleDateString()}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>

      {(error || status) && (
        <p
          className={`mt-4 rounded-xl px-4 py-3 text-sm ${
            error
              ? "bg-red-50 text-red-800"
              : "bg-[#f0f7f1] text-[#28583d]"
          }`}
          role={error ? "alert" : "status"}
        >
          {error || status}
        </p>
      )}
    </div>
  );
}

async function createSlideArchive(slides: LyricSlide[], brand: FlyerBrand) {
  const archive = new JSZip();
  for (const [index, slide] of slides.entries()) {
    const canvas = document.createElement("canvas");
    const blob = await renderLyricSlide(canvas, brand, slide);
    archive.file(`slide-${String(index + 1).padStart(2, "0")}.png`, blob);
  }

  const zip = await archive.generateAsync({
    type: "blob",
    compression: "DEFLATE",
    compressionOptions: { level: 3 },
  });
  if (zip.size > 20 * 1024 * 1024) {
    throw new Error(
      "The slide archive exceeds the 20 MB storage limit. Export the slides to your device instead.",
    );
  }
  return zip;
}

function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const download = document.createElement("a");
  download.href = url;
  download.download = fileName;
  download.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function slugify(value: string) {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 60) || "herald-lyrics"
  );
}

function IconButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      aria-label={label}
      className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#dfe2dc] bg-white text-[#45564c] hover:bg-[#f4f4ef] disabled:cursor-not-allowed disabled:opacity-40"
      disabled={disabled}
      onClick={onClick}
      type="button"
    >
      {children}
    </button>
  );
}

const inputClass =
  "min-h-12 w-full rounded-xl border border-[#dfe2dc] bg-white px-3.5 text-base text-[#273831] outline-none transition focus:border-[#638477] focus:ring-4 focus:ring-[#173a32]/10";
const primaryButtonClass =
  "flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#173a32] px-4 text-sm font-semibold text-white hover:bg-[#245146] disabled:cursor-not-allowed disabled:opacity-50";
const secondaryButtonClass =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[#dfe2dc] bg-white px-4 text-sm font-semibold text-[#45564c] hover:bg-[#f4f4ef] disabled:cursor-not-allowed disabled:opacity-50";
