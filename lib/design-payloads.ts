import type { FlyerCopy } from "@/lib/flyer-renderer";
import { readSavedSlides, type LyricSlide } from "@/lib/lyrics";

export type FlyerDesignPayload = {
  templateId: string;
  sizeId: string;
  copy: FlyerCopy;
  backgroundPath: string | null;
};

export type LyricsDesignPayload = {
  songTitle: string;
  slides: LyricSlide[];
};

export type VerseDesignPayload = {
  mode: "scripture" | "quote";
  reference: string;
  text: string;
  attribution: string;
  sizeId: string;
};

export function readFlyerDesignPayload(value: unknown): FlyerDesignPayload | null {
  if (!isRecord(value) || !isRecord(value.copy)) {
    return null;
  }
  const { copy } = value;
  if (
    typeof value.templateId !== "string" ||
    typeof value.sizeId !== "string" ||
    typeof copy.label !== "string" ||
    typeof copy.title !== "string" ||
    typeof copy.subtitle !== "string" ||
    typeof copy.eventDetails !== "string" ||
    typeof copy.location !== "string" ||
    (value.backgroundPath !== null && typeof value.backgroundPath !== "string")
  ) {
    return null;
  }
  return {
    templateId: value.templateId,
    sizeId: value.sizeId,
    copy: {
      label: copy.label,
      title: copy.title,
      subtitle: copy.subtitle,
      eventDetails: copy.eventDetails,
      location: copy.location,
    },
    backgroundPath: value.backgroundPath,
  };
}

export function readLyricsDesignPayload(value: unknown): LyricsDesignPayload | null {
  if (!isRecord(value) || typeof value.songTitle !== "string") {
    return null;
  }
  const slides = readSavedSlides(value.slides);
  return slides ? { songTitle: value.songTitle, slides } : null;
}

export function readVerseDesignPayload(value: unknown): VerseDesignPayload | null {
  if (
    !isRecord(value) ||
    (value.mode !== "scripture" && value.mode !== "quote") ||
    typeof value.reference !== "string" ||
    typeof value.text !== "string" ||
    typeof value.attribution !== "string" ||
    typeof value.sizeId !== "string"
  ) {
    return null;
  }
  return {
    mode: value.mode,
    reference: value.reference,
    text: value.text,
    attribution: value.attribution,
    sizeId: value.sizeId,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
