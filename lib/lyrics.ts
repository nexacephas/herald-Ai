export type LyricSlide = {
  id: string;
  section: string;
  sectionId: string;
  lines: string[];
};

const SECTION_HEADER =
  /^\s*\[?\s*(verse|chorus|bridge|pre[\s-]?chorus|refrain|intro|outro|tag|interlude)(?:\s+[\w.-]+)?\s*\]?\s*:?\s*$/i;

export function splitLyrics(text: string): LyricSlide[] {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const slides: LyricSlide[] = [];
  let currentSection = "";
  let currentLines: string[] = [];
  let groupNumber = 0;

  function flush() {
    if (currentLines.length === 0) {
      return;
    }

    groupNumber += 1;
    const section = currentSection || `Part ${groupNumber}`;
    const sectionId = `group-${groupNumber}`;
    for (let index = 0; index < currentLines.length; index += 2) {
      slides.push({
        id: `slide-${slides.length + 1}`,
        section,
        sectionId,
        lines: currentLines.slice(index, index + 2),
      });
    }
    currentLines = [];
  }

  for (const line of lines) {
    if (!line.trim()) {
      flush();
      continue;
    }

    if (SECTION_HEADER.test(line)) {
      flush();
      currentSection = line.trim();
      continue;
    }

    currentLines.push(line);
  }

  flush();
  return slides;
}

export function lyricsFromSlides(slides: LyricSlide[]) {
  return slides.map((slide) => slide.lines.join("\n")).join("\n\n");
}

export function isChorus(section: string) {
  return /\bchorus\b|\brefrain\b/i.test(section);
}

export function readSavedSlides(value: unknown): LyricSlide[] | null {
  if (!Array.isArray(value)) {
    return null;
  }

  const slides: LyricSlide[] = [];
  for (const item of value) {
    if (typeof item !== "object" || item === null || Array.isArray(item)) {
      return null;
    }

    const slide = item as Record<string, unknown>;
    if (
      typeof slide.id !== "string" ||
      typeof slide.section !== "string" ||
      typeof slide.sectionId !== "string" ||
      !Array.isArray(slide.lines) ||
      !slide.lines.every((line) => typeof line === "string")
    ) {
      return null;
    }

    slides.push({
      id: slide.id,
      section: slide.section,
      sectionId: slide.sectionId,
      lines: slide.lines,
    });
  }

  return slides;
}
