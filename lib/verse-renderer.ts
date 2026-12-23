import type { FlyerBrand } from "@/lib/flyer-renderer";

export type VerseDimensions = {
  width: number;
  height: number;
};

export type VerseGraphicCopy = {
  text: string;
  reference: string;
  attribution: string;
};

export async function renderVerseGraphic(
  canvas: HTMLCanvasElement,
  brand: FlyerBrand,
  copy: VerseGraphicCopy,
  dimensions: VerseDimensions,
) {
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Your browser could not prepare the graphic preview.");
  }

  const { width, height } = dimensions;
  const scale = Math.min(width, height) / 1080;
  canvas.width = width;
  canvas.height = height;

  const logo = brand.logoUrl ? await loadImage(brand.logoUrl).catch(() => null) : null;
  const background = context.createLinearGradient(0, 0, width, height);
  background.addColorStop(0, brand.primaryColor);
  background.addColorStop(1, brand.accentColor);
  context.fillStyle = background;
  context.fillRect(0, 0, width, height);

  context.save();
  context.globalAlpha = 0.13;
  context.strokeStyle = brand.secondaryColor;
  context.lineWidth = Math.max(2, 4 * scale);
  context.beginPath();
  context.arc(width * 0.88, height * 0.12, width * 0.27, 0, Math.PI * 2);
  context.stroke();
  context.beginPath();
  context.arc(width * 0.1, height * 0.91, width * 0.32, 0, Math.PI * 2);
  context.stroke();
  context.restore();

  const margin = Math.round(Math.min(width, height) * 0.1);
  if (logo) {
    const logoSize = Math.round(Math.min(width, height) * 0.09);
    context.drawImage(
      logo,
      (width - logoSize) / 2,
      Math.round(height * 0.065),
      logoSize,
      logoSize,
    );
  }

  context.fillStyle = "#ffffff";
  context.textAlign = "center";
  context.textBaseline = "middle";
  const brandNameSize = Math.round(Math.min(width, height) * 0.03);
  context.font = `600 ${brandNameSize}px "${brand.headingFont}"`;
  const brandNameY = Math.round(height * (logo ? 0.18 : 0.12));
  context.fillText(brand.name, width / 2, brandNameY, width - margin * 2);

  const contentTop = Math.round(height * 0.27);
  const contentBottom = Math.round(height * 0.77);
  const contentHeight = contentBottom - contentTop;
  if (copy.text.trim()) {
    const textBlock = fitText(
      context,
      copy.text,
      brand.headingFont,
      Math.round(Math.min(width, height) * 0.078),
      Math.round(Math.min(width, height) * 0.036),
      width - margin * 2,
      contentHeight,
      scale,
    );
    if (!textBlock) {
      throw new Error(
        "This text is too long to fit without clipping. Shorten it or choose a larger canvas.",
      );
    }

    context.fillStyle = "#ffffff";
    context.font = `600 ${textBlock.fontSize}px "${brand.headingFont}"`;
    context.textBaseline = "middle";
    const blockHeight = textBlock.lines.length * textBlock.lineHeight;
    const firstLineY =
      contentTop + (contentHeight - blockHeight) / 2 + textBlock.lineHeight / 2;
    textBlock.lines.forEach((line, index) => {
      context.fillText(line, width / 2, firstLineY + index * textBlock.lineHeight);
    });
  }

  if (copy.reference.trim()) {
    context.fillStyle = brand.secondaryColor;
    context.font = `700 ${Math.round(Math.min(width, height) * 0.034)}px "${brand.bodyFont}"`;
    context.fillText(copy.reference, width / 2, Math.round(height * 0.83), width - margin * 2);
  }

  if (copy.attribution.trim()) {
    context.fillStyle = "rgba(255,255,255,0.82)";
    context.font = `400 ${Math.round(Math.min(width, height) * 0.024)}px "${brand.bodyFont}"`;
    context.fillText(copy.attribution, width / 2, Math.round(height * 0.89), width - margin * 2);
  }
}

function fitText(
  context: CanvasRenderingContext2D,
  text: string,
  font: string,
  maxFontSize: number,
  minFontSize: number,
  maxWidth: number,
  maxHeight: number,
  scale: number,
) {
  for (let fontSize = maxFontSize; fontSize >= minFontSize; fontSize -= Math.max(1, Math.round(scale))) {
    context.font = `600 ${fontSize}px "${font}"`;
    const lines: string[] = [];
    for (const paragraph of text.split(/\r?\n/)) {
      if (!paragraph.trim()) {
        lines.push("");
        continue;
      }
      let line = "";
      for (const word of paragraph.trim().split(/\s+/)) {
        if (context.measureText(word).width > maxWidth) {
          return null;
        }
        const candidate = line ? `${line} ${word}` : word;
        if (line && context.measureText(candidate).width > maxWidth) {
          lines.push(line);
          line = word;
        } else {
          line = candidate;
        }
      }
      if (line) {
        lines.push(line);
      }
    }

    const lineHeight = Math.round(fontSize * 1.32);
    if (lines.length > 0 && lines.length * lineHeight <= maxHeight) {
      return { fontSize, lines, lineHeight };
    }
  }
  return null;
}

function loadImage(source: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("The church logo could not be loaded."));
    image.src = source;
  });
}
