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
  const e = L.extras;
  ctx.save();
  ctx.translate(x + sideShift, y);
  ctx.scale(scale, scale);

  const bounce =
    pose === "idle" || pose === "guard"
      ? Math.sin(t * (rival.id === "zippy" || rival.id === "ruby" ? 11 : 5.5)) * (rival.id === "zippy" ? 10 : 4)
      : 0;
  ctx.translate(0, bounce);
  if (pose === "knockdown" || pose === "dazed") {
    ctx.rotate(1.05);
    ctx.translate(28, 18);
  }
  if (pose === "hit") ctx.translate(16, 6);
  if (pose === "tell") ctx.translate(-4, 10);
  if (pose === "attack") ctx.translate(-18, -8);
  if (pose === "victory") ctx.translate(0, -14);
  if (pose === "stun") ctx.rotate(Math.sin(t * 18) * 0.04);

  const wide =
    L.body === "huge" || L.body === "titan" || L.body === "chubby" || L.body === "volcanic" || L.body === "enforcer"
      ? 1.28
      : L.body === "lanky" || L.body === "skinny"
        ? 0.82
        : L.body === "burly"
          ? 1.16
          : 1;
  const tall = L.body === "lanky" ? 1.18 : L.body === "chubby" ? 0.88 : L.body === "titan" ? 1.12 : L.body === "skinny" ? 1.06 : 1;
  ctx.scale(wide, tall);

  if (e.includes("cape")) poly(ctx, [-40, -6, -78, 118, 78, 118, 40, -6], L.outfitShade, 6);
  if (e.includes("rope") && pose !== "attack") {
    ctx.strokeStyle = "#f4f4f4";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, 24, 70, 36 + Math.sin(t * 16) * 8, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  const tell = pose === "tell";
  const atk = pose === "attack";
  const skin = L.body === "volcanic" ? "#3a2a28" : L.body === "mirror" ? "#3a3048" : L.skin;

  // legs
  ellipse(ctx, -26, 128, 18, 40, skin, 6);
  ellipse(ctx, 26, 128, 18, 40, skin, 6);
  if (e.includes("stripes")) {
    for (const yy of [108, 122, 136]) {
      ctx.fillStyle = "#e74c3c";
      ctx.fillRect(-40, yy, 28, 7);
      ctx.fillRect(12, yy, 28, 7);
    }
  }
  roundRect(ctx, -46, 156, 40, 26, 8, L.boots, 5);
  roundRect(ctx, 8, 156, 40, 26, 8, L.boots, 5);
  if (e.includes("skates")) {
    roundRect(ctx, -50, 168, 46, 16, 4, "#ff4fd8", 4);
    roundRect(ctx, 6, 168, 46, 16, 4, "#ff4fd8", 4);
    ellipse(ctx, -40, 186, 6, 6, "#f4f4f4", 2);
    ellipse(ctx, -22, 186, 6, 6, "#f4f4f4", 2);
    ellipse(ctx, 16, 186, 6, 6, "#f4f4f4", 2);
    ellipse(ctx, 34, 186, 6, 6, "#f4f4f4", 2);
  }

  // trunks / lower
  roundRect(ctx, -44, 68, 88, 58, 14, L.trunks, 6);
  shadeBand(ctx, 16, 100, 28, 22, "#0b0b10");
  if (e.includes("plaid")) {
    ctx.fillStyle = "#8b1e1e";
    ctx.fillRect(-44, 96, 88, 12);
  }
  if (e.includes("goldbelt") || e.includes("belt")) {
    roundRect(ctx, -40, 64, 80, 18, 4, e.includes("belt") ? "#8b1e1e" : "#f0c84a", 4);
    ellipse(ctx, 0, 73, 10, 10, "#e8eef4", 3);
  }
  if (e.includes("buckle")) roundRect(ctx, -16, 66, 32, 16, 3, "#c8d0d8", 3);

  // torso
  roundRect(ctx, -42, 4, 84, 72, 18, L.outfit, 6);
  shadeBand(ctx, 18, 40, 28, 30, L.outfitShade);
  if (L.body === "titan" || L.body === "volcanic" || L.body === "huge" || L.body === "burly" || L.body === "enforcer") {
    ellipse(ctx, -22, 28, 18, 16, skin, 4);
    ellipse(ctx, 22, 28, 18, 16, skin, 4);
    shadeBand(ctx, 28, 28, 12, 12, L.skinShade);
  }
  if (e.includes("apron")) {
    roundRect(ctx, -30, 16, 60, 62, 8, e.includes("chefhat") ? "#f7f1e6" : "#f4f0e8", 4);
    if (e.includes("chefhat")) {
      ctx.fillStyle = "#e74c3c";
      ctx.beginPath();
      ctx.arc(-10, 40, 5, 0, Math.PI * 2);
      ctx.arc(8, 52, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (e.includes("vest") || e.includes("tux") || e.includes("tailcoat")) {
    roundRect(ctx, -36, 6, 72, 64, 10, L.outfit, 5);
    poly(ctx, [-8, 8, 0, 28, 8, 8], "#f4f4f4", 3);
  }
  if (e.includes("overalls")) {
    ctx.strokeStyle = "#1a1210";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-22, 6);
    ctx.lineTo(-22, 64);
    ctx.moveTo(22, 6);
    ctx.lineTo(22, 64);
    ctx.stroke();
  }
  if (e.includes("robe")) poly(ctx, [-36, 10, -52, 96, 16, 96, 28, 10], L.outfit, 5);
  if (e.includes("star") || e.includes("burst")) poly(ctx, [0, 18, 12, 40, 0, 60, -12, 40], L.accent, 4);
  if (e.includes("comet")) poly(ctx, [0, 16, 10, 36, 0, 52, -10, 36], "#f0c84a", 3);
  if (e.includes("bowtie")) poly(ctx, [-16, 8, 0, 16, -16, 24, 16, 8, 0, 16, 16, 24], "#1a1210", 3);
  if (e.includes("cravat")) poly(ctx, [-10, 6, 0, 28, 10, 6, 6, 36, -6, 36], "#f4f4f4", 3);
  if (e.includes("beads")) {
    ctx.strokeStyle = "#c9a227";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 18, 22, 0.2, Math.PI - 0.2);
    ctx.stroke();
  }
  if (e.includes("lavacracks")) {
    ctx.strokeStyle = "#ff6a1a";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-16, 16);
    ctx.lineTo(-6, 40);
    ctx.lineTo(-18, 62);
    ctx.moveTo(12, 14);
    ctx.lineTo(20, 46);
    ctx.stroke();
  }
  if (e.includes("plates") || e.includes("gauntlets")) {
    ellipse(ctx, -46, 14, 20, 14, "#8a8e96", 4);
    ellipse(ctx, 46, 14, 20, 14, "#8a8e96", 4);
  }
  if (e.includes("tattoo")) {
    ctx.strokeStyle = "#1a3a68";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-28, 24);
    ctx.lineTo(-28, 48);
    ctx.moveTo(-36, 36);
    ctx.lineTo(-20, 36);
    ctx.stroke();
  }
  if (e.includes("eq")) {
    ctx.fillStyle = "#3ad0ff";
    for (let i = 0; i < 5; i++) ctx.fillRect(-20 + i * 9, 48 - (i % 3) * 6, 6, 10 + (i % 3) * 6);
  }

  // arms and gloves
  const lY = tell ? -4 : atk ? -28 : -8;
  const rY = tell ? -36 : atk ? -58 : -12;
  const reach = atk ? 18 : 0;
  ellipse(ctx, -54, lY + 16, 16, 34, skin, 5, 0.4);
  ellipse(ctx, 54 + reach, rY + 12, 16, 36, skin, 5, -0.45);
  const g =
    e.includes("wreckball") ? 28 : e.includes("gauntlets") || L.body === "huge" || L.body === "titan" || L.body === "enforcer" ? 24 : 20;
  roundRect(ctx, -58 - g * 0.7, lY - 6 - g * 0.7, g * 1.5, g * 1.35, 10, L.gloves, 5);
  roundRect(ctx, 60 + reach - g * 0.7, rY - 14 - g * 0.7, g * 1.5, g * 1.35, 10, L.gloves, 5);
  shadeBand(ctx, 66 + reach, rY - 14, g * 0.55, g * 0.5, L.gloveShade);
  shadeBand(ctx, -52, lY - 6, g * 0.5, g * 0.5, L.gloveShade);
  if (e.includes("wreckball")) {
    ctx.strokeStyle = "#8a8e96";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(60 + reach, rY - 48, 22, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (e.includes("chains")) {
    ctx.strokeStyle = "#8a8e96";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-40, 20);
    ctx.quadraticCurveTo(0, 48, 40, 18);
    ctx.stroke();
  }
  if (e.includes("tray") && pose !== "attack") roundRect(ctx, -28, 18, 56, 28, 4, "#c8d0d8", 4);
  if (e.includes("cards")) {
    roundRect(ctx, 48, 4, 16, 22, 2, "#f4f4f4", 3);
    roundRect(ctx, 56, 8, 16, 22, 2, "#fff8e8", 3);
  }
  if (e.includes("spoon")) roundRect(ctx, 78, -8, 10, 42, 4, "#c9844a", 3);
  if (e.includes("mic")) {
    ellipse(ctx, 78, -28, 12, 12, "#f0c84a", 4);
    roundRect(ctx, 74, -18, 8, 26, 2, "#2a2a32", 3);
  }
  if (e.includes("wraps")) {
    ellipse(ctx, -58, lY - 6, g - 4, g * 0.7, "#f4f0e8", 3);
    ellipse(ctx, 60, rY - 14, g - 4, g * 0.7, "#f4f0e8", 3);
  }

  // head
  ellipse(ctx, 0, -36, 34, 36, skin, 6);
  shadeBand(ctx, 12, -34, 22, 28, L.body === "volcanic" ? "#2a1c18" : L.skinShade);
  drawHair(ctx, rival);
  drawFace(ctx, rival, pose, t);

  if (tellFlash > 0) {
    ctx.globalAlpha = Math.min(1, tellFlash);
    starBurst(ctx, 58, -92, 28 + tellFlash * 12, rival.tellColor, 10);
    ctx.globalAlpha = 1;
  }
  if (e.includes("flames") || e.includes("embers") || e.includes("flamehair")) {
    ctx.fillStyle = "#ff6a1a";
    ctx.beginPath();
    ctx.arc(-18, -78 + Math.sin(t * 10) * 4, 8, 0, Math.PI * 2);
    ctx.arc(14, -86 + Math.cos(t * 9) * 4, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  if (e.includes("frost")) {
    ctx.strokeStyle = "rgba(190,230,255,0.9)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(28, -18);
    ctx.quadraticCurveTo(48, -28, 42, -8);
    ctx.stroke();
  }
  if (pose === "stun" || pose === "dazed") {
    starBurst(ctx, -24, -92, 12, "#ffe14a", 6);
    starBurst(ctx, 22, -100, 10, "#ffe14a", 6);
  }
  if (pose === "victory") {
    ellipse(ctx, -40, -78, 22, 18, L.gloves, 5);
    ellipse(ctx, 40, -82, 22, 18, L.gloves, 5);
  }
  ctx.restore();
}

function drawHair(ctx: CanvasRenderingContext2D, rival: Rival): void {
  const L = rival.look;
  const e = L.extras;
  if (e.includes("headgear")) {
    roundRect(ctx, -36, -74, 72, 54, 18, "#c0392b", 6);
    ellipse(ctx, -36, -42, 14, 18, "#c0392b", 5);
    ellipse(ctx, 36, -42, 14, 18, "#c0392b", 5);
    roundRect(ctx, -16, -28, 32, 10, 3, "#922b21", 3);
    return;
  }
  if (e.includes("mask")) {
    ellipse(ctx, 0, -36, 34, 36, L.outfit, 6);
    ellipse(ctx, -12, -38, 8, 7, "#ffe9a0", 3);
    ellipse(ctx, 12, -38, 8, 7, "#ffe9a0", 3);
    poly(ctx, [0, -68, 12, -50, -12, -50], "#f0c84a", 3);
    return;
  }
  if (e.includes("weldmask")) roundRect(ctx, -24, -92, 48, 28, 4, "#4a4a4a", 4);
  if (e.includes("paperhat") || e.includes("chefhat")) {
    roundRect(ctx, -22, -92, 44, 26, 4, "#f4f4f4", 4);
    if (e.includes("chefhat")) {
      ellipse(ctx, -16, -96, 16, 14, "#f4f4f4", 4);
      ellipse(ctx, 16, -96, 16, 14, "#f4f4f4", 4);
      ellipse(ctx, 0, -104, 18, 16, "#f4f4f4", 4);
    }
  }
  if (e.includes("cap")) {
    roundRect(ctx, -28, -70, 56, 24, 8, L.outfit, 4);
    roundRect(ctx, -8, -58, 42, 10, 3, L.outfitShade, 3);
  }
  if (e.includes("beanie")) roundRect(ctx, -30, -74, 60, 32, 12, "#1a2a4a", 5);
  if (e.includes("tophat")) {
    roundRect(ctx, -22, -112, 44, 42, 4, "#4a1860", 5);
    roundRect(ctx, -36, -74, 72, 12, 3, "#4a1860", 4);
    roundRect(ctx, 8, -98, 14, 16, 2, "#f4f4f4", 2);
  }
  if (e.includes("bandana") && !e.includes("burst")) {
    roundRect(ctx, -32, -64, 64, 16, 4, rival.id === "bertha" ? "#c0392b" : "#c0392b", 4);
    poly(ctx, [28, -58, 54, -40, 42, -32, 26, -50], "#c0392b", 3);
  }
  if (e.includes("bandana") && e.includes("burst")) {
    roundRect(ctx, -30, -62, 60, 14, 4, L.accent, 4);
    poly(ctx, [26, -58, 52, -40, 40, -32, 24, -50], L.accent, 3);
  }
  if (e.includes("headphones")) {
    ellipse(ctx, -36, -38, 12, 18, "#2a1848", 4);
    ellipse(ctx, 36, -38, 12, 18, "#2a1848", 4);
    ctx.strokeStyle = "#c44dff";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, -44, 36, Math.PI, 0);
    ctx.stroke();
  }
  if (e.includes("visor")) roundRect(ctx, -26, -46, 52, 16, 4, "#3ad0ff", 4);
  if (e.includes("monocle")) {
    ctx.strokeStyle = "#c9a227";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(12, -38, 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(22, -30);
    ctx.lineTo(28, -8);
    ctx.stroke();
  }
  if (e.includes("pompadour")) {
    ellipse(ctx, 2, -86, 34, 28, L.hair, 5);
    poly(ctx, [-28, -64, -10, -128, 18, -148, 42, -108, 30, -66, 8, -78], L.hair, 5);
    poly(ctx, [-4, -118, 16, -154, 34, -122, 12, -108], "#ffe58a", 3);
  } else if (e.includes("silverhair")) {
    poly(ctx, [-32, -58, -28, -98, -8, -124, 18, -128, 36, -108, 34, -70, 16, -58, -10, -64], L.hair, 5);
    poly(ctx, [-8, -108, 10, -136, 32, -112, 12, -98], "#f4f6fa", 3);
    poly(ctx, [18, -96, 40, -84, 28, -70], L.hair, 4);
  } else if (e.includes("flamehair")) {
    poly(ctx, [-16, -58, -6, -118, 8, -78, 18, -124, 22, -58], L.hair, 5);
  } else if (e.includes("ponytail") || e.includes("braids")) {
    ellipse(ctx, 0, -62, 30, 22, L.hair, 5);
    ellipse(ctx, 34, -24, 16, 36, L.hair, 5);
    if (e.includes("ponytail")) ellipse(ctx, 42, 8, 14, 22, L.hair, 4);
  } else if (e.includes("updo")) {
    ellipse(ctx, 0, -68, 28, 22, L.hair, 5);
    ellipse(ctx, 0, -86, 16, 14, L.hair, 4);
  } else if (e.includes("bald") || e.includes("shaved")) {
    ellipse(ctx, 0, -58, 24, 14, L.skin, 3);
  } else if (
    !e.includes("headgear") &&
    !e.includes("mask") &&
    !e.includes("cap") &&
    !e.includes("beanie") &&
    !e.includes("tophat") &&
    !e.includes("paperhat") &&
    !e.includes("chefhat")
  ) {
    poly(ctx, [-26, -46, -16, -80, 0, -58, 16, -84, 28, -44], L.hair, 5);
  }
  if (e.includes("slick")) poly(ctx, [-26, -48, -10, -80, 24, -72, 28, -46], L.hair, 5);
  if (e.includes("beard")) {
    const beard = L.hair === "#f0f0f0" || L.hair === "#f4f4f4" ? "#f4f4f4" : "#2a1c12";
    ellipse(ctx, 0, -8, 24, 20, beard, 4);
  }
  if (e.includes("earring")) {
    ctx.strokeStyle = "#f0c84a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(32, -28, 6, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawFace(ctx: CanvasRenderingContext2D, rival: Rival, pose: Pose, t: number): void {
  if (rival.look.extras.includes("mask")) return;
  const dazed = pose === "stun" || pose === "dazed" || pose === "knockdown";
  const angry = pose === "tell" || pose === "attack";
  const grin = rival.id === "vance" || rival.id === "zippy" || rival.id === "ruby" || pose === "victory";
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.ellipse(-12, -38, 8, 9, 0, 0, Math.PI * 2);
  ctx.ellipse(12, -38, 8, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#0b0b10";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = rival.look.extras.includes("violeteyes") ? "#d0a0ff" : "#1a1210";
  if (dazed) {
    ctx.beginPath();
    ctx.arc(-12, -38, 5, 0, Math.PI * 2);
    ctx.arc(12, -38, 5, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.ellipse(-10, -36, 3.4, angry ? 4.6 : 3.8, 0, 0, Math.PI * 2);
    ctx.ellipse(14, -36, 3.4, angry ? 4.6 : 3.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "#1a1210";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-22, angry ? -52 : -50);
  ctx.lineTo(-4, angry ? -44 : -50);
  ctx.moveTo(22, angry ? -52 : -50);
  ctx.lineTo(4, angry ? -44 : -50);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath();
  if (dazed) ctx.arc(0, -18, 8, 0, Math.PI);
  else if (angry) ctx.arc(0, -16, 9, 0.1, Math.PI - 0.1);
  else if (grin) ctx.arc(0, -20, 10, 0.15, Math.PI - 0.15);
  else ctx.arc(0, -22, 8, 0.25, Math.PI - 0.25);
  ctx.stroke();
  if (rival.look.extras.includes("mustache")) {
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-16, -24);
    ctx.quadraticCurveTo(0, -16, 16, -24);
    ctx.stroke();
  }
  if (rival.look.extras.includes("bubble")) {
    ctx.strokeStyle = "#ffb0ea";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(24, -12 + Math.sin(t * 3) * 2, 12, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (rival.id === "magnus" || rival.look.extras.includes("scar")) {
    ctx.strokeStyle = "#8b1e1e";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(16, -54);
    ctx.lineTo(22, -28);
    ctx.stroke();
  }
}
