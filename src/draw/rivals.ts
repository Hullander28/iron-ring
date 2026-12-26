import type { Pose, Rival } from "../types";
import { ellipse, poly, roundRect, shadeBand, starBurst } from "./primitives";

export function drawRival(
  ctx: CanvasRenderingContext2D,
  rival: Rival,
  x: number,
  y: number,
  scale: number,
  pose: Pose,
  t: number,
  tellFlash: number,
  sideShift: number,
): void {
  const L = rival.look;
  ctx.save();
  ctx.translate(x + sideShift, y);
  ctx.scale(scale, scale);
  const bounce = pose === "idle" ? Math.sin(t * (rival.id === "zippy" ? 12 : 5)) * (rival.id === "zippy" ? 8 : 3) : 0;
  ctx.translate(0, bounce);
  if (pose === "knockdown" || pose === "dazed") {
    ctx.rotate(1.15);
    ctx.translate(24, 16);
  }
  if (pose === "hit") ctx.translate(12, 4);
  if (pose === "tell") ctx.translate(0, 8);
  if (pose === "attack") ctx.translate(-6, -10);
  if (pose === "victory") ctx.translate(0, -10);

  const wide =
    L.body === "huge" || L.body === "titan" || L.body === "chubby" || L.body === "volcanic" || L.body === "enforcer"
      ? 1.32
      : L.body === "lanky" || L.body === "skinny"
        ? 0.84
        : 1;
  const tall = L.body === "lanky" ? 1.16 : L.body === "chubby" ? 0.9 : L.body === "titan" ? 1.08 : 1;
  ctx.scale(wide, tall);

  if (L.extras.includes("cape")) poly(ctx, [-34, -8, -58, 86, 58, 86, 34, -8], L.outfitShade, 5);
  if (L.extras.includes("rope") && pose !== "attack") {
    ctx.strokeStyle = "#f4f4f4";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 16, 52, 30 + Math.sin(t * 14) * 6, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // legs
  ellipse(ctx, -20, 98, 15, 30, L.skin, 5);
  ellipse(ctx, 20, 98, 15, 30, L.skin, 5);
  ellipse(ctx, -20, 118, 17, 12, L.boots, 4);
  ellipse(ctx, 20, 118, 17, 12, L.boots, 4);
  if (L.extras.includes("stripes")) {
    ctx.fillStyle = "#e74c3c";
    ctx.fillRect(-30, 96, 20, 6);
    ctx.fillRect(10, 96, 20, 6);
    ctx.fillRect(-30, 108, 20, 6);
    ctx.fillRect(10, 108, 20, 6);
  }
  if (L.extras.includes("skates")) {
    roundRect(ctx, -36, 116, 32, 12, 4, "#ff4fd8", 3);
    roundRect(ctx, 4, 116, 32, 12, 4, "#ff4fd8", 3);
  }

  roundRect(ctx, -34, 50, 68, 42, 12, L.trunks, 5);
  shadeBand(ctx, 8, 70, 28, 18, "#0b0b10");
  if (L.extras.includes("plaid")) {
    ctx.fillStyle = "#8b1e1e";
    ctx.fillRect(-34, 68, 68, 10);
  }
  roundRect(ctx, -32, 2, 64, 56, 14, L.outfit, 5);
  shadeBand(ctx, 12, 30, 26, 26, L.outfitShade);
  if (L.body === "titan" || L.body === "volcanic" || L.body === "huge") {
    ellipse(ctx, -16, 22, 14, 12, L.skin, 3);
    ellipse(ctx, 16, 22, 14, 12, L.skin, 3);
  }
  if (L.extras.includes("apron")) roundRect(ctx, -24, 10, 48, 46, 6, "#f4f0e8", 4);
  if (L.extras.includes("vest")) roundRect(ctx, -26, 4, 52, 48, 8, L.outfit, 4);
  if (L.extras.includes("overalls")) {
    ctx.strokeStyle = "#1a1210";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-18, 2);
    ctx.lineTo(-18, 48);
    ctx.moveTo(18, 2);
    ctx.lineTo(18, 48);
    ctx.stroke();
  }
  if (L.extras.includes("buckle")) roundRect(ctx, -14, 48, 28, 14, 3, "#c8d0d8", 3);
  if (L.extras.includes("goldbelt") || L.extras.includes("belt")) {
    roundRect(ctx, -30, 48, 60, 14, 3, L.extras.includes("belt") ? "#8b1e1e" : "#f0c84a", 3);
    ctx.fillStyle = "#c8d0d8";
    ctx.beginPath();
    ctx.arc(0, 55, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  if (L.extras.includes("star") || L.extras.includes("burst")) poly(ctx, [0, 14, 8, 28, 0, 40, -8, 28], L.accent, 3);
  if (L.extras.includes("lavacracks")) {
    ctx.strokeStyle = "#ff6a1a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-12, 12);
    ctx.lineTo(-4, 30);
    ctx.lineTo(-14, 46);
    ctx.moveTo(10, 10);
    ctx.lineTo(16, 34);
    ctx.stroke();
  }
  if (L.extras.includes("plates")) {
    ellipse(ctx, -34, 10, 16, 12, "#8a8e96", 4);
    ellipse(ctx, 34, 10, 16, 12, "#8a8e96", 4);
  }
  if (L.extras.includes("robe")) {
    poly(ctx, [-30, 8, -40, 70, 8, 70, 20, 8], L.outfit, 4);
  }

  const tell = pose === "tell";
  const atk = pose === "attack";
  const lY = tell ? 10 : atk ? -14 : 20;
  const rY = tell ? -10 : atk ? -28 : 18;
  ellipse(ctx, -42, lY + 10, 13, 26, L.skin, 4, 0.35);
  ellipse(ctx, 42, rY + 10, 13, 26, L.skin, 4, -0.35);
  const gL = L.extras.includes("wreckball") ? 24 : L.extras.includes("gauntlets") || L.body === "huge" || L.body === "titan" ? 22 : 18;
  ellipse(ctx, -46, lY - 8, gL, gL * 0.88, L.gloves, 5);
  ellipse(ctx, 46, rY - 10, gL, gL * 0.88, L.gloves, 5);
  shadeBand(ctx, 46, rY - 10, gL, gL * 0.88, L.gloveShade);
  shadeBand(ctx, -46, lY - 8, gL, gL * 0.88, L.gloveShade);
  if (L.extras.includes("wreckball")) {
    ctx.strokeStyle = "#8a8e96";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(46, rY - 34, 18, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (L.extras.includes("tray") && pose !== "attack") roundRect(ctx, -20, 10, 40, 24, 4, "#c8d0d8", 3);
  if (L.extras.includes("cards")) roundRect(ctx, 32, -2, 18, 24, 2, "#f4f4f4", 3);
  if (L.extras.includes("spoon")) roundRect(ctx, 52, -6, 8, 32, 3, "#c9844a", 3);
  if (L.extras.includes("mic")) {
    ellipse(ctx, 54, -22, 9, 9, "#f0c84a", 3);
    roundRect(ctx, 50, -14, 7, 20, 2, "#2a2a32", 2);
  }

  // head
  ellipse(ctx, 0, -28, 26, 28, L.skin, 5);
  shadeBand(ctx, 8, -28, 18, 22, L.skinShade);
  drawHair(ctx, rival);
  drawFace(ctx, rival, pose, t);

  if (tellFlash > 0) {
    ctx.globalAlpha = Math.min(1, tellFlash);
    starBurst(ctx, 42, -70, 24 + tellFlash * 10, rival.tellColor, 9);
    ctx.globalAlpha = 1;
  }
  if (L.extras.includes("flames") || L.extras.includes("embers") || L.extras.includes("flamehair")) {
    ctx.fillStyle = "#ff6a1a";
    ctx.beginPath();
    ctx.arc(-16, -58 + Math.sin(t * 10) * 3, 7, 0, Math.PI * 2);
    ctx.arc(12, -64 + Math.cos(t * 9) * 3, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  if (pose === "stun" || pose === "dazed") {
    starBurst(ctx, -20, -70, 9, "#ffe14a", 6);
    starBurst(ctx, 18, -76, 8, "#ffe14a", 6);
  }
  if (pose === "victory") {
    ellipse(ctx, -30, -58, 16, 14, L.gloves, 4);
    ellipse(ctx, 30, -58, 16, 14, L.gloves, 4);
  }
  ctx.restore();
}

function drawHair(ctx: CanvasRenderingContext2D, rival: Rival): void {
  const L = rival.look;
  const e = L.extras;
  if (e.includes("headgear")) {
    roundRect(ctx, -28, -56, 56, 42, 14, "#c0392b", 5);
    ellipse(ctx, -28, -34, 10, 14, "#c0392b", 4);
    ellipse(ctx, 28, -34, 10, 14, "#c0392b", 4);
    return;
  }
  if (e.includes("mask")) {
    ellipse(ctx, 0, -28, 26, 28, L.outfit, 5);
    ellipse(ctx, -9, -30, 6, 5, "#ffe9a0", 2);
    ellipse(ctx, 9, -30, 6, 5, "#ffe9a0", 2);
    poly(ctx, [0, -52, 8, -40, -8, -40], "#f0c84a", 3);
    return;
  }
  if (e.includes("weldmask")) roundRect(ctx, -18, -70, 36, 20, 4, "#4a4a4a", 3);
  if (e.includes("paperhat") || e.includes("chefhat")) {
    roundRect(ctx, -18, -70, 36, 20, 4, "#f4f4f4", 3);
    if (e.includes("chefhat")) roundRect(ctx, -22, -60, 44, 14, 4, "#f4f4f4", 3);
  }
  if (e.includes("cap")) {
    roundRect(ctx, -22, -54, 44, 18, 6, L.outfit, 4);
    roundRect(ctx, 10, -46, 24, 8, 3, L.outfit, 3);
  }
  if (e.includes("beanie")) roundRect(ctx, -24, -56, 48, 24, 10, "#1a2a4a", 4);
  if (e.includes("tophat")) {
    roundRect(ctx, -18, -82, 36, 32, 4, "#4a1860", 4);
    roundRect(ctx, -28, -54, 56, 10, 3, "#4a1860", 3);
    roundRect(ctx, 6, -72, 12, 14, 2, "#f4f4f4", 2);
  }
  if (e.includes("bandana") && !e.includes("burst")) roundRect(ctx, -24, -48, 48, 12, 3, "#c0392b", 3);
  if (e.includes("bandana") && e.includes("burst")) roundRect(ctx, -24, -48, 48, 12, 3, L.accent, 3);
  if (e.includes("headphones")) {
    ellipse(ctx, -28, -30, 9, 14, "#2a1848", 3);
    ellipse(ctx, 28, -30, 9, 14, "#2a1848", 3);
    ctx.strokeStyle = "#2a1848";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, -34, 28, Math.PI, 0);
    ctx.stroke();
  }
  if (e.includes("visor")) roundRect(ctx, -20, -36, 40, 12, 3, "#3ad0ff", 3);
  if (e.includes("monocle")) {
    ctx.strokeStyle = "#c9a227";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(10, -30, 8, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (e.includes("pompadour")) {
    poly(ctx, [-20, -40, -16, -70, -4, -92, 16, -86, 26, -58, 18, -38, 4, -44], L.hair, 5);
    poly(ctx, [-8, -78, 6, -96, 18, -80, 8, -70], "#ffe58a", 3);
  }
  else if (e.includes("silverhair")) {
    poly(ctx, [-24, -36, -20, -62, -6, -78, 16, -74, 26, -50, 18, -32, 0, -40], L.hair, 4);
    poly(ctx, [-6, -70, 8, -84, 20, -68, 6, -60], "#f4f6fa", 3);
    ctx.strokeStyle = "#8b1e1e";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-18, -8);
    ctx.lineTo(-8, 18);
    ctx.stroke();
  }
  else if (e.includes("flamehair")) poly(ctx, [-10, -48, 0, -86, 12, -48, 4, -42], L.hair, 4);
  else if (e.includes("ponytail") || e.includes("braids")) {
    ellipse(ctx, 0, -48, 22, 16, L.hair, 4);
    ellipse(ctx, 26, -20, 12, 26, L.hair, 4);
  } else if (e.includes("updo")) {
    ellipse(ctx, 0, -50, 20, 16, L.hair, 4);
  } else if (e.includes("bald") || e.includes("shaved")) {
    ellipse(ctx, 0, -44, 18, 12, L.skin, 3);
  } else if (
    !e.includes("headgear") &&
    !e.includes("mask") &&
    !e.includes("cap") &&
    !e.includes("beanie") &&
    !e.includes("tophat") &&
    !e.includes("paperhat") &&
    !e.includes("chefhat")
  ) {
    poly(ctx, [-20, -36, -12, -60, 0, -44, 12, -62, 20, -34], L.hair, 4);
  }
  if (e.includes("slick")) poly(ctx, [-20, -38, -8, -60, 18, -54, 20, -36], L.hair, 4);
  if (e.includes("beard")) ellipse(ctx, 0, -8, 18, 14, L.hair === "#f0f0f0" ? "#f0f0f0" : "#2a1c12", 3);
}

function drawFace(ctx: CanvasRenderingContext2D, rival: Rival, pose: Pose, t: number): void {
  if (rival.look.extras.includes("mask")) return;
  const dazed = pose === "stun" || pose === "dazed" || pose === "knockdown";
  const angry = pose === "tell" || pose === "attack";
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.ellipse(-9, -30, 6, 7, 0, 0, Math.PI * 2);
  ctx.ellipse(9, -30, 6, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#0b0b10";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = rival.look.extras.includes("violeteyes") ? "#d0a0ff" : "#1a1210";
  if (dazed) {
    ctx.beginPath();
    ctx.arc(-9, -30, 4, 0, Math.PI * 2);
    ctx.arc(9, -30, 4, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.ellipse(-8, -29, 2.6, angry ? 3.6 : 3, 0, 0, Math.PI * 2);
    ctx.ellipse(10, -29, 2.6, angry ? 3.6 : 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "#1a1210";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-16, angry ? -40 : -38);
  ctx.lineTo(-4, angry ? -34 : -39);
  ctx.moveTo(16, angry ? -40 : -38);
  ctx.lineTo(4, angry ? -34 : -39);
  ctx.stroke();
  ctx.beginPath();
  if (dazed) ctx.arc(0, -16, 6, 0, Math.PI);
  else if (angry) ctx.arc(0, -14, 7, 0.15, Math.PI - 0.15);
  else ctx.arc(0, -18, 7, 0.2, Math.PI - 0.2);
  ctx.stroke();
  if (rival.look.extras.includes("mustache")) {
    ctx.beginPath();
    ctx.moveTo(-12, -20);
    ctx.quadraticCurveTo(0, -14, 12, -20);
    ctx.stroke();
  }
  if (rival.look.extras.includes("bubble")) {
    ctx.strokeStyle = "#ffb0ea";
    ctx.beginPath();
    ctx.arc(18, -10 + Math.sin(t * 3) * 2, 9, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (rival.id === "magnus") {
    ctx.beginPath();
    ctx.moveTo(12, -42);
    ctx.lineTo(16, -22);
    ctx.stroke();
  }
}
