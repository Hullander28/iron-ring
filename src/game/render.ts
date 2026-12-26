import { comicText, starBurst } from "../draw/primitives";
import { drawRing } from "../draw/rings";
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
    ctx.ellipse(w * (0.35 + s.hazardX * 0.3), h * 0.78, 36, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const rivalScale = Math.min(w, h) / 430;
  const scrapScale = rivalScale * 1.18;
  const shift = s.rival.id === "zippy" || s.rival.id === "ruby" ? Math.sin(t * 3) * 28 : 0;
  drawRival(ctx, s.rival, w * 0.62, h * 0.46, rivalScale, s.rivalPose, t, s.tellFlash, shift);
  drawScrap(ctx, w * 0.26, h * 0.58, scrapScale, s.scrapPose, t, scrapLook(save), 0.9);

  if (s.rivalPose === "tell" && s.attack && !s.attack.feint) {
    starBurst(ctx, w * 0.58 + 50, h * 0.28, 18, s.rival.tellColor, 8);
  }
  if (s.activeSupps.includes("focus") && s.rivalPose === "tell") {
    ctx.strokeStyle = s.rival.tellColor;
    ctx.lineWidth = 4;
    ctx.strokeRect(w * 0.42, h * 0.22, w * 0.32, h * 0.5);
  }

  for (const f of s.floaters) {
    comicText(ctx, f.text, f.x * w, f.y * h, 42, f.color);
  }

  if (s.trashT > 0) {
    ctx.fillStyle = "#fff";
    ctx.strokeStyle = "#0b0b10";
    ctx.lineWidth = 4;
    const tw = Math.min(280, w * 0.36);
    ctx.beginPath();
    ctx.roundRect(w * 0.50, h * 0.30, tw, 44, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#1a1210";
    ctx.font = "700 13px Oswald, sans-serif";
    ctx.textAlign = "center";
    wrapText(ctx, s.trash, w * 0.50 + tw / 2, h * 0.30 + 18, tw - 16, 15);
  }

  if (s.tutorial) {
    comicText(ctx, s.tutorial, w * 0.28, h * 0.34, 26, "#ffe14a", 0);
  }

  if (s.phase === "count") {
    comicText(ctx, s.message, w * 0.5, h * 0.4, 72, "#ffe14a", 0);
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
