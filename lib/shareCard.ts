// ধারার নম্বর, নাম আর সাজা নিয়ে একটা ছবি বানায়, ফোনের ভেতরেই। মেসেজে বা ফেসবুকে লিংকের চেয়ে ছবি বেশি পড়া হয়।

import { place, TICKS } from "./punish.ts";
import type { Max } from "./types.ts";

export type CardText = { number: string; title: string; line: string; law: string; site: string; max?: Max };

const W = 1080;
const H = 1350;

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number, most: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const longer = line ? `${line} ${word}` : word;
    if (ctx.measureText(longer).width <= width || !line) line = longer;
    else { lines.push(line); line = word; }
  }
  lines.push(line);
  if (lines.length <= most) return lines;
  const kept = lines.slice(0, most);
  while (ctx.measureText(`${kept[most - 1]}…`).width > width) kept[most - 1] = kept[most - 1]!.replace(/\s?\S+$/, "");
  kept[most - 1] += "…";
  return kept;
}

export async function drawCard(text: CardText): Promise<Blob> {
  const css = getComputedStyle(document.documentElement);
  const body = `${css.getPropertyValue("--font-anek") || "sans-serif"}, sans-serif`;
  const digits = `${css.getPropertyValue("--font-digits") || "sans-serif"}, ${body}`;
  await Promise.all([document.fonts.load(`800 400px ${digits}`, "৩২৩"), document.fonts.load(`800 70px ${body}`, text.title), document.fonts.load(`500 44px ${body}`, text.line)]);

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const pen = "#1c2b8c";
  ctx.fillStyle = "#ffe14d";
  ctx.fillRect(0, 0, W, H);

  // নিচের অংশ খাতার পাতা: রুল টানা, বাঁয়ে লাল মার্জিন।
  const top = 560;
  const step = 76;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, top, W, H - top);
  ctx.fillStyle = "#cdd6f4";
  for (let y = top + step + 18; y < H; y += step) ctx.fillRect(0, y, W, 2);
  ctx.fillStyle = "#f3a7b4";
  ctx.fillRect(96, top, 4, H - top);

  ctx.fillStyle = pen;
  ctx.textBaseline = "alphabetic";
  ctx.font = `700 40px ${body}`;
  ctx.fillText(text.law, 72, 100);
  let size = 430;
  ctx.font = `800 ${size}px ${digits}`;
  size = Math.min(size, (size * (W - 144)) / ctx.measureText(text.number).width);
  ctx.font = `800 ${size}px ${digits}`;
  ctx.fillText(text.number, 66, top - 56);

  let y = top + step;
  ctx.font = `800 66px ${body}`;
  for (const line of wrap(ctx, text.title, W - 216, 3)) { ctx.fillText(line, 136, y); y += step; }
  y += step * 0.5 - ((y - top) % step === 0 ? step * 0.5 : 0);
  ctx.fillStyle = "#171b31";
  ctx.font = `500 46px ${body}`;
  for (const line of wrap(ctx, text.line, W - 216, 5)) { ctx.fillText(line, 136, y); y += step; }

  // সাজার স্কেল, সাইটে যেমন।
  if (text.max !== undefined) {
    const [x, y0, w, h] = [136, H - 288, W - 136 - 72, 52];
    const at = place(text.max);
    ctx.fillStyle = "#fff";
    ctx.fillRect(100, y0 - 24, W - 100, h + 120);
    ctx.fillStyle = "#ffe14d";
    ctx.fillRect(x, y0, (w * at) / 100, h);
    ctx.fillStyle = "#aab2dc";
    for (let i = 1; i < 40; i++) ctx.fillRect(x + (w * i) / 40, y0 + h - 16, 2, 16);
    ctx.fillStyle = pen;
    ctx.fillRect(x + (w * at) / 100 - 6, y0, 6, h);
    ctx.strokeStyle = pen;
    ctx.lineWidth = 4;
    ctx.strokeRect(x, y0, w, h);
    for (const [i, t] of TICKS.entries()) {
      ctx.font = `${t.at <= at ? 700 : 500} 30px ${body}`;
      ctx.fillStyle = t.at <= at ? pen : "#50567a";
      ctx.textAlign = i === TICKS.length - 1 ? "right" : "center";
      ctx.fillText(t.label, x + (w * t.at) / 100, y0 + h + 44);
    }
    ctx.textAlign = "left";
  }

  ctx.fillStyle = pen;
  ctx.fillRect(0, H - 128, W, 128);
  ctx.fillStyle = "#fff";
  ctx.font = `800 48px ${body}`;
  ctx.fillText("আইন জানি", 72, H - 48);
  ctx.textAlign = "right";
  ctx.font = `500 36px ${body}`;
  ctx.fillText(text.site, W - 72, H - 50);

  return new Promise((done, fail) => canvas.toBlob((b) => (b ? done(b) : fail(new Error("ছবি হয়নি"))), "image/png"));
}
