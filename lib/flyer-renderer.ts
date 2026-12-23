export type FlyerBrand = {
  name: string;
  logoUrl: string | null;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  headingFont: string;
  bodyFont: string;
  address: string;
};

export type FlyerCopy = {
  label: string;
  title: string;
  subtitle: string;
  eventDetails: string;
  location: string;
};

export type FlyerDimensions = {
  width: number;
  height: number;
};

export async function renderFlyer(
  canvas: HTMLCanvasElement,
  brand: FlyerBrand,
  copy: FlyerCopy,
  dimensions: FlyerDimensions,
  photoUrl: string | null,
  isCurrentRender: () => boolean,
) {
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Your browser could not prepare the flyer preview.");
  }

  const { width, height } = dimensions;
  canvas.width = width;
  canvas.height = height;
  context.clearRect(0, 0, width, height);

  const [photo, logo] = await Promise.all([
    photoUrl ? loadImage(photoUrl, true) : Promise.resolve(null),
    brand.logoUrl
      ? loadImage(brand.logoUrl, true).catch(() => null)
      : Promise.resolve(null),
  ]);

  if (!isCurrentRender()) {
    return;
  }

  const scale = Math.min(width, height) / 1080;
  const landscape = width / height > 1.35;
  const centerX = width / 2;
  const margin = Math.round(Math.min(width, height) * 0.085);
  const primary = darken(brand.primaryColor, 0.68);
  const gold = brand.secondaryColor;

  drawBackground(context, width, height, primary, brand.accentColor, photo);
  drawDecoration(context, width, height, gold, landscape);

  const logoSize = Math.round(Math.min(width, height) * 0.09);
  const brandNameSize = Math.max(20, Math.round(Math.min(width, height) * 0.03));
  let anchorX = centerX;
  let textAlign: CanvasTextAlign = "center";
  let headerBottom: number;

  if (landscape) {
    anchorX = margin;
    textAlign = "left";
    const headerY = Math.round(height * 0.1);
    drawBrandLogo(context, logo, anchorX, headerY, logoSize, scale, gold);
    context.fillStyle = "#ffffff";
    context.textAlign = "left";
    context.textBaseline = "middle";
    context.font = `600 ${brandNameSize}px "${brand.headingFont}"`;
    context.fillText(
      brand.name,
      anchorX + logoSize + Math.round(20 * scale),
      headerY + logoSize / 2,
      Math.round(width * 0.55),
    );
    headerBottom = headerY + logoSize;
  } else {
    const logoY = Math.round(height * 0.055);
    drawBrandLogo(
      context,
      logo,
      centerX - logoSize / 2,
      logoY,
      logoSize,
      scale,
      gold,
    );
    context.fillStyle = "#ffffff";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.font = `600 ${brandNameSize}px "${brand.headingFont}"`;
    context.fillText(
      brand.name,
      centerX,
      logoY + logoSize + Math.round(22 * scale),
      width - margin * 2,
    );
    headerBottom = logoY + logoSize + Math.round(42 * scale);
  }

  const labelY = landscape
    ? Math.max(headerBottom + 58 * scale, height * 0.31)
    : Math.max(headerBottom + 70 * scale, height * 0.28);
  const contentWidth = landscape ? width * 0.62 : width - margin * 2;
  const contentX = landscape ? margin : centerX;
  const maxTitleHeight = height * (landscape ? 0.25 : 0.27);

  context.textAlign = textAlign;
  context.textBaseline = "alphabetic";
  context.fillStyle = gold;
  const labelFontSize = Math.max(14, Math.round(22 * scale));
  context.font = `700 ${labelFontSize}px "${brand.bodyFont}"`;
  context.letterSpacing = `${Math.max(1, Math.round(2 * scale))}px`;
  context.fillText(copy.label, contentX, labelY, contentWidth);
  context.letterSpacing = "0px";

  const titleBlock = fitText(
    context,
    copy.title,
    brand.headingFont,
    700,
    Math.round(Math.min(width, height) * 0.082),
    Math.max(22, Math.round(Math.min(width, height) * 0.044)),
    contentWidth,
    3,
  );
  const titleY =
    labelY +
    Math.round(labelFontSize * 1.25 + titleBlock.fontSize * 0.88 + 14 * scale);
  drawTextLines(context, titleBlock, {
    x: contentX,
    y: titleY,
    width: contentWidth,
    height: maxTitleHeight,
    align: textAlign,
    color: "#ffffff",
    font: brand.headingFont,
    weight: 700,
  });

  const titleHeight = titleBlock.lines.length * titleBlock.lineHeight;
  const bodyY = titleY + Math.max(titleHeight, maxTitleHeight * 0.55) + 32 * scale;
  const bodyBlock = fitText(
    context,
    copy.subtitle,
    brand.bodyFont,
    400,
    Math.round(Math.min(width, height) * 0.034),
    Math.max(16, Math.round(Math.min(width, height) * 0.022)),
    contentWidth * 0.94,
    4,
  );
  drawTextLines(context, bodyBlock, {
    x: contentX,
    y: bodyY,
    width: contentWidth * 0.94,
    height: height * 0.17,
    align: textAlign,
    color: "rgba(255,255,255,0.88)",
    font: brand.bodyFont,
    weight: 400,
  });

  const detailY = Math.min(
    bodyY + Math.max(bodyBlock.lines.length, 1) * bodyBlock.lineHeight + 48 * scale,
    height * 0.78,
  );
  context.strokeStyle = gold;
  context.lineWidth = Math.max(2, 2 * scale);
  context.beginPath();
  if (textAlign === "center") {
    context.moveTo(centerX - 40 * scale, detailY - 22 * scale);
    context.lineTo(centerX + 40 * scale, detailY - 22 * scale);
  } else {
    context.moveTo(contentX, detailY - 22 * scale);
    context.lineTo(contentX + 80 * scale, detailY - 22 * scale);
  }
  context.stroke();

  const detailsBlock = fitText(
    context,
    copy.eventDetails,
    brand.bodyFont,
    600,
    Math.round(Math.min(width, height) * 0.029),
    Math.max(15, Math.round(Math.min(width, height) * 0.02)),
    contentWidth,
    2,
  );
  drawTextLines(context, detailsBlock, {
    x: contentX,
    y: detailY + 18 * scale,
    width: contentWidth,
    height: height * 0.09,
    align: textAlign,
    color: "#ffffff",
    font: brand.bodyFont,
    weight: 600,
  });

  const footerY = height - margin * 0.82;
  const footer = copy.location.trim() || brand.address.trim();
  const footerBlock = fitText(
    context,
    footer,
    brand.bodyFont,
    400,
    Math.round(Math.min(width, height) * 0.021),
    Math.max(12, Math.round(Math.min(width, height) * 0.015)),
    width - margin * 2,
    2,
  );
  drawTextLines(context, footerBlock, {
    x: centerX,
    y: footerY,
    width: width - margin * 2,
    height: margin * 0.7,
    align: "center",
    color: "rgba(255,255,255,0.78)",
    font: brand.bodyFont,
    weight: 400,
  });
}

function drawBackground(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  primary: string,
  accent: string,
  photo: HTMLImageElement | null,
) {
  const gradient = context.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, darken(primary, 0.86));
  gradient.addColorStop(1, darken(primary, 0.56));
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);

  if (photo) {
    drawCoverImage(context, photo, width, height);
    const overlay = context.createLinearGradient(0, 0, 0, height);
    overlay.addColorStop(0, "rgba(8,24,21,0.56)");
    overlay.addColorStop(0.52, "rgba(8,24,21,0.44)");
    overlay.addColorStop(1, "rgba(8,24,21,0.82)");
    context.fillStyle = overlay;
    context.fillRect(0, 0, width, height);
  } else {
    const glow = context.createRadialGradient(
      width * 0.88,
      height * 0.12,
      0,
      width * 0.88,
      height * 0.12,
      Math.min(width, height) * 0.72,
    );
    glow.addColorStop(0, toRgba(accent, 0.15));
    glow.addColorStop(1, toRgba(accent, 0));
    context.fillStyle = glow;
    context.fillRect(0, 0, width, height);
  }
}

function drawDecoration(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  gold: string,
  landscape: boolean,
) {
  const size = Math.min(width, height);
  context.save();
  context.strokeStyle = toRgba(gold, 0.32);
  context.lineWidth = Math.max(1, size * 0.002);

  context.beginPath();
  context.arc(
    width * (landscape ? 0.94 : 0.86),
    height * 0.15,
    size * 0.19,
    0.2,
    Math.PI * 1.45,
  );
  context.stroke();

  context.beginPath();
  context.arc(
    width * 0.08,
    height * 0.88,
    size * 0.16,
    Math.PI * 1.5,
    Math.PI * 1.95,
  );
  context.stroke();

  context.fillStyle = toRgba(gold, 0.82);
  context.fillRect(0, 0, width, Math.max(4, size * 0.007));

  context.restore();
}

function drawBrandLogo(
  context: CanvasRenderingContext2D,
  logo: HTMLImageElement | null,
  x: number,
  y: number,
  size: number,
  scale: number,
  gold: string,
) {
  context.save();
  if (logo) {
    context.beginPath();
    context.roundRect(x, y, size, size, 14 * scale);
    context.clip();
    context.fillStyle = "rgba(255,255,255,0.96)";
    context.fillRect(x, y, size, size);
    drawContainImage(context, logo, x + size * 0.08, y + size * 0.08, size * 0.84, size * 0.84);
  } else {
    context.fillStyle = "rgba(255,255,255,0.12)";
    context.beginPath();
    context.roundRect(x, y, size, size, 14 * scale);
    context.fill();
    context.fillStyle = gold;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.font = `700 ${size * 0.55}px Arial`;
    context.fillText("H", x + size / 2, y + size / 2);
  }
  context.restore();
}

function drawCoverImage(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  width: number,
  height: number,
) {
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
  const sourceWidth = width / scale;
  const sourceHeight = height / scale;
  const sourceX = (image.naturalWidth - sourceWidth) / 2;
  const sourceY = (image.naturalHeight - sourceHeight) / 2;
  context.drawImage(
    image,
    sourceX,
    sourceY,
    sourceWidth,
    sourceHeight,
    0,
    0,
    width,
    height,
  );
}

function drawContainImage(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  x: number,
  y: number,
  width: number,
  height: number,
) {
  const scale = Math.min(width / image.naturalWidth, height / image.naturalHeight);
  const drawWidth = image.naturalWidth * scale;
  const drawHeight = image.naturalHeight * scale;
  context.drawImage(
    image,
    x + (width - drawWidth) / 2,
    y + (height - drawHeight) / 2,
    drawWidth,
    drawHeight,
  );
}

function loadImage(source: string, crossOrigin = false) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    if (crossOrigin) {
      image.crossOrigin = "anonymous";
    }
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("An image could not be loaded."));
    image.src = source;
  });
}

type FitTextResult = {
  lines: string[];
  fontSize: number;
  lineHeight: number;
};

function fitText(
  context: CanvasRenderingContext2D,
  text: string,
  font: string,
  weight: number,
  maxFontSize: number,
  minFontSize: number,
  maxWidth: number,
  maxLines: number,
): FitTextResult {
  if (!text.trim()) {
    return { lines: [], fontSize: minFontSize, lineHeight: minFontSize * 1.2 };
  }

  for (let fontSize = maxFontSize; fontSize >= minFontSize; fontSize -= 2) {
    context.font = `${weight} ${fontSize}px "${font}"`;
    const lines = wrapText(context, text, maxWidth);
    if (lines.length <= maxLines) {
      return { lines, fontSize, lineHeight: fontSize * 1.16 };
    }
  }

  context.font = `${weight} ${minFontSize}px "${font}"`;
  const lines = wrapText(context, text, maxWidth).slice(0, maxLines);
  const lastLineIndex = lines.length - 1;
  if (lastLineIndex >= 0) {
    let lastLine = lines[lastLineIndex];
    while (
      lastLine.length > 0 &&
      context.measureText(`${lastLine}…`).width > maxWidth
    ) {
      lastLine = lastLine.slice(0, -1);
    }
    lines[lastLineIndex] = `${lastLine.trimEnd()}…`;
  }

  return {
    lines,
    fontSize: minFontSize,
    lineHeight: minFontSize * 1.16,
  };
}

function wrapText(
  context: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
) {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let line = "";

  for (const word of words) {
    const parts = splitLongWord(context, word, maxWidth);
    for (const part of parts) {
      const candidate = line ? `${line} ${part}` : part;
      if (line && context.measureText(candidate).width > maxWidth) {
        lines.push(line);
        line = part;
      } else {
        line = candidate;
      }
    }
  }

  if (line) {
    lines.push(line);
  }
  return lines;
}

function splitLongWord(
  context: CanvasRenderingContext2D,
  word: string,
  maxWidth: number,
) {
  if (context.measureText(word).width <= maxWidth) {
    return [word];
  }

  const pieces: string[] = [];
  let piece = "";
  for (const character of word) {
    if (piece && context.measureText(`${piece}${character}`).width > maxWidth) {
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

function drawTextLines(
  context: CanvasRenderingContext2D,
  block: FitTextResult,
  options: {
    x: number;
    y: number;
    width: number;
    height: number;
    align: CanvasTextAlign;
    color: string;
    font: string;
    weight: number;
  },
) {
  if (block.lines.length === 0) {
    return;
  }

  context.save();
  context.beginPath();
  context.rect(
    options.align === "center" ? options.x - options.width / 2 : options.x,
    options.y - block.fontSize,
    options.width,
    options.height,
  );
  context.clip();
  context.font = `${options.weight} ${block.fontSize}px "${options.font}"`;
  context.textAlign = options.align;
  context.textBaseline = "alphabetic";
  context.fillStyle = options.color;
  block.lines.forEach((line, index) => {
    context.fillText(line, options.x, options.y + index * block.lineHeight);
  });
  context.restore();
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
