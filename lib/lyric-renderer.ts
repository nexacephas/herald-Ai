import type { FlyerBrand } from "@/lib/flyer-renderer";
import type { LyricSlide } from "@/lib/lyrics";

const SLIDE_WIDTH = 1920;
const SLIDE_HEIGHT = 1080;

export async function renderLyricSlide(
  canvas: HTMLCanvasElement,
  brand: FlyerBrand,
  slide: LyricSlide,
) {
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Your browser could not prepare the lyric slide.");
  }

  canvas.width = SLIDE_WIDTH;
  canvas.height = SLIDE_HEIGHT;
  const background = darken(brand.primaryColor, 0.63);
  const gradient = context.createLinearGradient(0, 0, SLIDE_WIDTH, SLIDE_HEIGHT);
  gradient.addColorStop(0, darken(brand.primaryColor, 0.84));
  gradient.addColorStop(1, background);
  context.fillStyle = gradient;
  context.fillRect(0, 0, SLIDE_WIDTH, SLIDE_HEIGHT);

  const glow = context.createRadialGradient(
    SLIDE_WIDTH * 0.9,
    SLIDE_HEIGHT * 0.1,
    0,
    SLIDE_WIDTH * 0.9,
    SLIDE_HEIGHT * 0.1,
    760,
  );
  glow.addColorStop(0, toRgba(brand.accentColor, 0.22));
  glow.addColorStop(1, toRgba(brand.accentColor, 0));
  context.fillStyle = glow;
  context.fillRect(0, 0, SLIDE_WIDTH, SLIDE_HEIGHT);

  context.fillStyle = brand.secondaryColor;
  context.fillRect(0, 0, SLIDE_WIDTH, 10);
  await drawHeader(context, brand);

  const textWidth = 1540;
  const maxLines = 8;
  const textBlock = fitLyrics(
    context,
    slide.lines,
    brand.headingFont,
    textWidth,
    maxLines,
  );
  const textHeight = textBlock.lines.length * textBlock.lineHeight;
  const startY = 560 - textHeight / 2 + textBlock.fontSize;
  context.font = `600 ${textBlock.fontSize}px "${brand.headingFont}"`;
  context.fillStyle = "#ffffff";
  context.textAlign = "center";
  context.textBaseline = "alphabetic";
  textBlock.lines.forEach((line, index) => {
    context.fillText(
      line,
      SLIDE_WIDTH / 2,
      startY + index * textBlock.lineHeight,
      textWidth,
    );
  });

  if (slide.section) {
    context.fillStyle = brand.secondaryColor;
    context.font = `600 24px "${brand.bodyFont}"`;
    context.textAlign = "center";
    context.fillText(slide.section.toUpperCase(), SLIDE_WIDTH / 2, 1000, 1300);
  }

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error("Your browser could not export a lyric slide."));
      }
    }, "image/png");
  });
}

async function drawHeader(
  context: CanvasRenderingContext2D,
  brand: FlyerBrand,
) {
  const logo = brand.logoUrl ? await loadImage(brand.logoUrl) : null;
  if (logo) {
    const logoSize = 76;
    const scale = Math.min(
      logoSize / logo.naturalWidth,
      logoSize / logo.naturalHeight,
    );
    const width = logo.naturalWidth * scale;
    const height = logo.naturalHeight * scale;
    context.drawImage(
      logo,
      120 + (logoSize - width) / 2,
      92 + (logoSize - height) / 2,
      width,
      height,
    );
  } else {
    context.fillStyle = brand.secondaryColor;
    context.font = '700 52px Arial';
    context.textAlign = "left";
    context.fillText("H", 120, 150);
  }

  context.fillStyle = "#ffffff";
  context.textAlign = "left";
  context.textBaseline = "middle";
  context.font = `600 28px "${brand.headingFont}"`;
  context.fillText(brand.name, 220, 130, 1500);
}

function fitLyrics(
  context: CanvasRenderingContext2D,
  lines: string[],
  font: string,
  width: number,
  maxLines: number,
) {
  for (let fontSize = 82; fontSize >= 34; fontSize -= 2) {
    context.font = `600 ${fontSize}px "${font}"`;
    const wrapped = lines.flatMap((line) => wrapLine(context, line, width));
    const lineHeight = fontSize * 1.35;
    if (wrapped.length <= maxLines && wrapped.length * lineHeight <= 620) {
      return { lines: wrapped, fontSize, lineHeight };
    }
  }

  throw new Error(
    "This slide has too much text to fit. Split it into shorter slides before exporting.",
  );
}

function wrapLine(
  context: CanvasRenderingContext2D,
  line: string,
  width: number,
) {
  const words = line.split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return [""];
  }

  const result: string[] = [];
  let current = "";
  for (const word of words) {
    const pieces = splitLongWord(context, word, width);
    for (const piece of pieces) {
      const candidate = current ? `${current} ${piece}` : piece;
      if (current && context.measureText(candidate).width > width) {
        result.push(current);
        current = piece;
      } else {
        current = candidate;
      }
    }
  }

  if (current) {
    result.push(current);
  }
  return result;
}

function splitLongWord(
  context: CanvasRenderingContext2D,
  word: string,
  width: number,
) {
  if (context.measureText(word).width <= width) {
    return [word];
  }

  const pieces: string[] = [];
  let piece = "";
  for (const character of Array.from(word)) {
    if (piece && context.measureText(piece + character).width > width) {
      pieces.push(piece);
      piece = character;
    } else {
      piece += character;
    }
  }
  if (piece) {
    pieces.push(piece);
  }
  return pieces;
}

function loadImage(source: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("The church logo could not load."));
    image.src = source;
  });
}

function darken(hex: string, amount: number) {
  const { red, green, blue } = parseHex(hex);
  return `rgb(${Math.round(red * amount)}, ${Math.round(green * amount)}, ${Math.round(blue * amount)})`;
}

function toRgba(hex: string, alpha: number) {
  const { red, green, blue } = parseHex(hex);
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}

function parseHex(hex: string) {
  const normalized = /^#[\da-fA-F]{6}$/.test(hex) ? hex.slice(1) : "173a32";
  return {
    red: Number.parseInt(normalized.slice(0, 2), 16),
    green: Number.parseInt(normalized.slice(2, 4), 16),
    blue: Number.parseInt(normalized.slice(4, 6), 16),
  };
}
