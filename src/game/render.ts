import { fighterSrc, getArt, rivalGuardSrc } from "../art";
import { comicText, starBurst } from "../draw/primitives";
import { arenaView, drawArena, drawHazardMark, drawSpotlightPulse, drawVignette } from "../draw/rings";
import { drawGassedFx } from "../draw/gassed";
import { drawRivalSprite } from "../draw/rivals";
import { drawScrapSprite } from "../draw/scrap";
import { drawGuardSheen, drawRivalSwingFx, drawScrapSwingFx, type FightLayout } from "../draw/swings";
import { scrapLook } from "../data/shop";
import { GETUP_RISE, clamp, lerp, scrapPoseKind } from "./anim";
import { fighterLayout } from "./scale";
import type { SaveData } from "../types";
import type { CombatState } from "./combat";

export function canvasDpr(): number {
  return Math.min(2, window.devicePixelRatio || 1);
}

export function renderFight(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  s: CombatState,
  save: SaveData,
  t: number,
): void {
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  const swayX = Math.sin(t * 0.7) * 5;
  const swayY = Math.cos(t * 0.55) * 3;
  if (s.shake > 0) ctx.translate((Math.random() - 0.5) * s.shake, (Math.random() - 0.5) * s.shake);

  drawArena(ctx, w, h, s.rival.circuit, swayX, swayY);
  drawSpotlightPulse(ctx, w, h, t, s.rival.circuit);

  const view = arenaView(w, h);
  if (s.hazardT > 0) {
    drawHazardMark(ctx, w * (0.42 + s.hazardX * 0.22), h * (view.portrait ? 0.7 : 0.8), t);
  }

  const hudSafe = hudClearance(h, view.portrait, view.compact);
  const sized = fighterLayout(w, h, hudSafe, view);
  const rivalH = sized.rivalH;
  const scrapH = sized.scrapH;
  const shift = 0;
  const rivalImg = getArt(rivalGuardSrc(s.rival.id)) ?? getArt(fighterSrc(s.rival.id));
  const rivalHalf = rivalImg ? (rivalH * rivalImg.naturalWidth) / rivalImg.naturalHeight / 2 : rivalH * 0.32;
  let rivalX = Math.min(w - rivalHalf - 8, Math.max(rivalHalf + 8, w * (view.portrait ? 0.78 : 0.68)));
  const scrapDown =
    s.rivalPose !== "knockdown" &&
    (s.scrapPose === "knockdown" || (s.scrapPose === "dazed" && s.scrapPoseT < GETUP_RISE));
  const downBlend = !scrapDown
    ? 0
    : s.scrapPose === "dazed"
      ? clamp(1 - Math.max(0, s.scrapPoseT - GETUP_RISE * 0.72) / (GETUP_RISE * 0.28), 0, 1)
      : 1;
  if (downBlend > 0) {
    const aside = w * (view.portrait ? 0.16 : view.compact ? 0.08 : 0.06);
    const shifted = Math.min(w - rivalHalf - 8, rivalX + aside);
    rivalX = lerp(rivalX, shifted, downBlend);
  }
  const rivalFeetHome = Math.min(h - 4, Math.max(hudSafe + rivalH + 4, sized.rivalFeet));
  const rivalFeet =
    view.portrait && downBlend > 0
      ? lerp(rivalFeetHome, Math.max(hudSafe + rivalH + 12, Math.min(rivalFeetHome - 8, h * 0.62)), downBlend)
      : rivalFeetHome;
  const rivalDown =
    !scrapDown && (s.rivalPose === "knockdown" || (s.rivalPose === "dazed" && s.rivalPoseT < GETUP_RISE));
  const scrapX = rivalDown ? w * (view.portrait ? 0.18 : view.compact ? 0.2 : 0.16) : sized.scrapX;
  const scrapFeetHome = Math.min(h - 4, sized.scrapFeet);
  // Portrait knockdowns are wide. Step Scrap back so his boots stay off the fallen rival.
  const scrapFeet =
    rivalDown && view.portrait
      ? Math.max(hudSafe + scrapH + 8, Math.min(scrapFeetHome, h * 0.72))
      : scrapFeetHome;
  const layout: FightLayout = {
    w,
    h,
    portrait: view.portrait,
    compact: view.compact,
    scrapX,
    scrapFeet,
    scrapH,
    rivalX,
    rivalFeet,
    rivalH,
    shift,
  };

  drawRivalSprite(
    ctx,
    s.rival,
    rivalX,
    rivalFeet,
    rivalH,
    s.rivalPose,
    s.rivalPoseT,
    t,
    s.tellFlash,
    shift,
    s.attack,
    s.rivalOutcome,
    s.rivalGassed,
    view.portrait,
    w,
    scrapX,
    scrapH,
    scrapDown,
    s.tellDur,
    scrapFeet,
    s.hitIndex,
    s.count,
    h,
    view.compact,
  );

  if (s.activeSupps.includes("focus") && s.rivalPose === "tell") {
    ctx.strokeStyle = s.rival.tellColor;
    ctx.lineWidth = 5;
    ctx.strokeRect(rivalX - rivalH * 0.28, rivalFeet - rivalH * 1.02, rivalH * 0.56, rivalH * 1.04);
  }

  drawScrapSprite(ctx, scrapX, scrapFeet, scrapH, s.scrapPose, s.scrapPoseT, t, scrapLook(save), s.scrapGassed, view.portrait, w, {
    w,
    h,
    portrait: view.portrait,
    compact: view.compact,
    phase: s.phase,
    count: s.count,
    countT: s.countT,
    scrapKd: s.scrapKd,
  }, {
    w,
    rivalX,
    rivalH,
    shift,
  });

  if (s.scrapGassed && s.scrapPose !== "knockdown" && s.scrapPose !== "dazed") {
    drawGassedFx(ctx, scrapX, scrapFeet, scrapH, t, "GASSED!", "#ff8a1f");
  }
  if (s.rivalGassed && s.rivalPose !== "knockdown") {
    drawGassedFx(ctx, rivalX + shift, rivalFeet, rivalH, t, "TIRED!", "#9ad8ff");
  }

  const scrapKind = scrapPoseKind(s.scrapPose);
  if (scrapKind && s.scrapSwing) {
    drawScrapSwingFx(ctx, layout, scrapKind, s.scrapPose, s.scrapPoseT, t, s.scrapSwing.connected, s.scrapSwing.blocked);
  } else if (scrapKind) {
    drawScrapSwingFx(ctx, layout, scrapKind, s.scrapPose, s.scrapPoseT, t, s.rivalPose === "hit" || s.rivalPose === "stun", false);
  }
  if (s.rivalPose === "attack" && s.attack) {
    drawRivalSwingFx(ctx, layout, s.rival, s.attack, s.rivalPose, s.rivalPoseT, s.scrapPose, s.rivalOutcome);
  }
  if ((s.scrapPose === "block" || s.scrapPose === "blockLow") && (s.rivalPose === "attack" || s.rivalOutcome === "block")) {
    drawGuardSheen(ctx, layout, s.scrapPose, t);
  }

  if (s.trashT > 0 && s.phase !== "count" && s.phase !== "knockdown") {
    drawSpeechBubble(ctx, w, h, s.trash, s.rival.id, rivalX + shift, rivalFeet, rivalH, view.portrait, view.compact);
  }

  for (const f of s.floaters) {
    const px = view.portrait ? Math.min(f.x, 0.34) : view.compact ? Math.min(f.x, 0.5) : f.x;
    const py = view.portrait ? Math.min(0.5, Math.max(0.4, f.y)) : view.compact ? Math.max(f.y, 0.48) : f.y;
    comicText(ctx, f.text, px * w, py * h, Math.max(view.portrait ? 24 : 28, h * 0.07), f.color);
  }

  const showTell = s.tutorial && s.trashT <= 0 && s.phase === "fight";
  if (showTell) {
    comicText(
      ctx,
      s.tutorial,
      w * (view.portrait ? 0.5 : 0.34),
      h * (view.portrait ? 0.34 : 0.28),
      Math.max(20, h * 0.042),
      "#ffe14a",
      -0.06,
    );
  }

  if (s.phase === "count") {
    comicText(ctx, s.message, w * 0.5, h * 0.38, Math.max(48, h * 0.1), "#ffe14a", 0);
  }

  if (s.combo >= 2 && s.phase === "fight") {
    comicText(ctx, `${s.combo}x COMBO!`, w * (view.portrait ? 0.5 : 0.34), h * (view.portrait ? 0.27 : 0.2), Math.max(22, h * 0.048), "#ffe14a", -0.08);
  }

  if (s.rivalPose === "hit" || s.scrapPose === "hit") {
    starBurst(ctx, w * 0.5, h * 0.46, Math.max(18, h * 0.04), "#fff4c8", 10);
  }

  const supering = s.scrapPose === "super";
  drawVignette(ctx, w, h, supering ? 0.85 : 0.15);

  if (s.spiceBlur > 0) {
    ctx.fillStyle = `rgba(255,80,40,${0.18 * s.spiceBlur})`;
    ctx.fillRect(0, 0, w, h);
  }
  if (supering) {
    ctx.fillStyle = `rgba(255, 170, 40, ${(0.16 + Math.sin(t * 30) * 0.06) * 0.45})`;
    ctx.fillRect(0, 0, w, h);
  }
  if (s.flash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${s.flash * 0.35})`;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();
}

function hudClearance(canvasH: number, portrait: boolean, compact: boolean): number {
  const hud = document.querySelector(".hud");
  const canvas = document.querySelector("#ring");
  if (hud && canvas) {
    const hudBox = hud.getBoundingClientRect();
    const canvasBox = canvas.getBoundingClientRect();
    return Math.max(8, hudBox.bottom - canvasBox.top + 8);
  }
  return canvasH * (portrait ? 0.28 : compact ? 0.24 : 0.16);
}

function drawSpeechBubble(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  text: string,
  rivalId: string,
  rivalX: number,
  rivalFeet: number,
  rivalH: number,
  portrait: boolean,
  compact: boolean,
): void {
  const img = getArt(rivalGuardSrc(rivalId)) ?? getArt(fighterSrc(rivalId));
  const aspect = img ? img.naturalWidth / img.naturalHeight : 0.52;
  const rivalW = rivalH * aspect;
  const rivalLeft = rivalX - rivalW * 0.5;
  const rivalHeadY = rivalFeet - rivalH;
  const hudSafe = hudClearance(h, portrait, compact);
  const roomLeft = Math.max(96, rivalLeft - 18);
  const tw = Math.min(portrait ? 156 : compact ? 210 : 250, w * (portrait ? 0.42 : 0.32), roomLeft);
  const bh = compact ? 42 : portrait ? 50 : 48;
  const bx = Math.max(8, rivalLeft - tw - 10);
  let by = hudSafe + 4;
  if (portrait) {
    by = Math.max(hudSafe + 2, Math.min(hudSafe + 6, rivalHeadY - bh - 18));
  } else if (by + bh > rivalHeadY + rivalH * 0.18) {
    by = Math.max(hudSafe + 2, rivalHeadY - bh - 10);
  }
  if (!portrait && bx + tw > rivalLeft - 6) {
    by = Math.max(hudSafe + 2, rivalHeadY - bh - 12);
  }

  ctx.save();
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = "#0b0b10";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(bx, by, tw, bh, 12);
  ctx.fill();
  ctx.stroke();
  const tailFromX = bx + tw - 18;
  const tailToX = Math.min(rivalLeft + 6, rivalX - rivalW * 0.18);
  const tailToY = Math.min(rivalHeadY + rivalH * 0.08, by + bh + 28);
  ctx.beginPath();
  ctx.moveTo(tailFromX - 8, by + bh - 2);
  ctx.lineTo(tailToX, tailToY);
  ctx.lineTo(tailFromX + 10, by + bh - 2);
  ctx.closePath();
  ctx.fillStyle = "#fff";
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#fff";
  ctx.fillRect(tailFromX - 6, by + bh - 6, 16, 8);
  ctx.fillStyle = "#1a1210";
  ctx.font = `700 ${compact || tw < 170 ? 11 : 13}px Oswald, sans-serif`;
  ctx.textAlign = "center";
  wrapText(ctx, text, bx + tw / 2, by + (compact ? 15 : 18), tw - 16, compact ? 12 : 14);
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
