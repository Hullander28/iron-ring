import { comicText, starBurst } from "../draw/primitives";
import { drawNearRopes, drawRing } from "../draw/rings";
import { drawRival } from "../draw/rivals";
import { drawScrap } from "../draw/scrap";
import { scrapLook } from "../data/shop";
import type { SaveData } from "../types";
import type { CombatState } from "./combat";

export function renderFight(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  s: CombatState,
  save: SaveData,
  t: number,
): void {
  ctx.save();
  if (s.shake > 0) ctx.translate((Math.random() - 0.5) * s.shake, (Math.random() - 0.5) * s.shake);
  drawRing(ctx, w, h, s.rival.circuit, t);

  if (s.hazardT > 0) {
    ctx.fillStyle = "rgba(255,90,26,0.55)";
    ctx.beginPath();
    ctx.ellipse(w * (0.42 + s.hazardX * 0.22), h * 0.82, 42, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#0b0b10";
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  const portrait = h > w * 1.05;
  const compact = !portrait && h < 520;
  const rivalScale = (h * (portrait ? 0.34 : 0.46)) / 210;
  const scrapScale = (h * (portrait ? 0.36 : 0.5)) / 230;
  const shift = s.rival.id === "zippy" || s.rival.id === "ruby" ? Math.sin(t * 3) * (portrait ? 16 : 28) : 0;
  const rivalX = w * (portrait ? 0.62 : 0.66);
  const rivalY = h * (portrait ? 0.48 : 0.46);
  drawNearRopes(ctx, w, h, s.rival.circuit);
  drawRival(ctx, s.rival, rivalX, rivalY, rivalScale, s.rivalPose, t, s.tellFlash, shift);

  if (s.rivalPose === "tell" && s.attack && !s.attack.feint) {
    starBurst(ctx, rivalX + 36, rivalY - 120 * rivalScale, 22, s.rival.tellColor, 9);
  }
  if (s.activeSupps.includes("focus") && s.rivalPose === "tell") {
    ctx.strokeStyle = s.rival.tellColor;
    ctx.lineWidth = 5;
    ctx.strokeRect(rivalX - 90 * rivalScale, rivalY - 150 * rivalScale, 180 * rivalScale, 280 * rivalScale);
  }

  const scrapX = w * (portrait ? 0.28 : 0.24) + (s.scrapPose === "dodgeL" ? -18 : s.scrapPose === "dodgeR" ? 22 : 0);
  const scrapY = h * (portrait ? 0.7 : 0.68);
  drawScrap(ctx, scrapX, scrapY, scrapScale, s.scrapPose, t, scrapLook(save), 0.8);

  for (const f of s.floaters) {
    comicText(ctx, f.text, f.x * w, f.y * h, Math.max(28, h * 0.07), f.color);
  }

  if (s.trashT > 0) {
    const tw = Math.min(portrait ? 210 : 300, w * (portrait ? 0.52 : 0.42));
    const bx = portrait ? 10 : Math.max(12, Math.min(w - tw - 12, rivalX - tw - (compact ? 70 : 88)));
    const by = portrait ? h * 0.27 : compact ? h * 0.34 : Math.max(h * 0.24, rivalY - 150 * rivalScale);
    ctx.fillStyle = "#fff";
    ctx.strokeStyle = "#0b0b10";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(bx, by, tw, 52, 14);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(bx + tw * 0.62, by + 50);
    ctx.lineTo(bx + tw * 0.7, by + 68);
    ctx.lineTo(bx + tw * 0.5, by + 50);
    ctx.closePath();
    ctx.fillStyle = "#fff";
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#1a1210";
    ctx.font = "700 14px Oswald, sans-serif";
    ctx.textAlign = "center";
    wrapText(ctx, s.trash, bx + tw / 2, by + 22, tw - 18, 16);
  }

  if (s.tutorial) {
    comicText(ctx, s.tutorial, w * (portrait ? 0.28 : 0.32), h * (portrait ? 0.42 : 0.28), Math.max(20, h * 0.042), "#ffe14a", -0.06);
  }

  if (s.phase === "count") {
    comicText(ctx, s.message, w * 0.5, h * 0.42, Math.max(48, h * 0.1), "#ffe14a", 0);
  }

  if (s.spiceBlur > 0) {
    ctx.fillStyle = `rgba(255,80,40,${0.18 * s.spiceBlur})`;
    ctx.fillRect(0, 0, w, h);
  }
  if (s.flash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${s.flash})`;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, lh: number): void {
  const words = text.split(" ");
  let line = "";
  let yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > max) {
      ctx.fillText(line, x, yy);
      line = word;
      yy += lh;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, yy);
}
