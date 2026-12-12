// Draws a quote as a square image in the browser. Canvas cannot read CSS
// variables, so the brand colors are repeated here as plain values.
const BG = "#f5efe2";
const NAVY = "#1f2a52";
const GOLD = "#b8923f";
const MUTED = "#5b6382";

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export async function renderQuoteImage(quote: {
  text: string;
  fatherName: string;
  source: string;
}): Promise<Blob> {
  const size = 1080;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas unavailable");
  await Promise.all([
    document.fonts.load('700 56px "Amiri"', quote.text),
    document.fonts.load('700 40px "Cairo"', quote.fatherName),
  ]).catch(() => undefined);

  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 4;
  ctx.strokeRect(48, 48, size - 96, size - 96);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(64, 64, size - 128, size - 128);

  // Small cross ornament
  ctx.fillStyle = GOLD;
  ctx.fillRect(size / 2 - 5, 120, 10, 70);
  ctx.fillRect(size / 2 - 28, 140, 56, 10);

  ctx.direction = "rtl";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = NAVY;

  const maxWidth = size - 240;
  let fontSize = 64;
  let lines: string[] = [];
  let lineHeight = 0;
  for (; fontSize >= 30; fontSize -= 4) {
    ctx.font = `700 ${fontSize}px "Amiri", serif`;
    lines = wrap(ctx, quote.text, maxWidth);
    lineHeight = fontSize * 1.75;
    if (lines.length * lineHeight <= 520) break;
  }
  const startY = size / 2 - ((lines.length - 1) * lineHeight) / 2 - 10;
  lines.forEach((l, i) => ctx.fillText(l, size / 2, startY + i * lineHeight));

  ctx.fillStyle = GOLD;
  ctx.fillRect(size / 2 - 60, 838, 120, 3);
  ctx.fillStyle = NAVY;
  ctx.font = '700 38px "Cairo", sans-serif';
  ctx.fillText(quote.fatherName, size / 2, 885);
  ctx.fillStyle = MUTED;
  ctx.font = '400 24px "Cairo", sans-serif';
  if (quote.source) ctx.fillText(quote.source.slice(0, 70), size / 2, 932);
  ctx.fillText("مكتبة الآباء", size / 2, 985);

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("image failed"))), "image/png"),
  );
}
