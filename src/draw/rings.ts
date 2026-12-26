import { INK } from "./primitives";

export function drawRing(ctx: CanvasRenderingContext2D, w: number, h: number, circuit: 1 | 2 | 3 | 4, t: number): void {
  if (circuit === 1) drawBackyard(ctx, w, h, t);
  else if (circuit === 2) drawDock(ctx, w, h, t);
  else if (circuit === 3) drawNeon(ctx, w, h, t);
  else drawStadium(ctx, w, h, t);
  drawCanvas(ctx, w, h, circuit);
  drawRopes(ctx, w, h, circuit);
}

function sky(ctx: CanvasRenderingContext2D, w: number, h: number, top: string, bot: string): void {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, top);
  g.addColorStop(1, bot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

function crowd(ctx: CanvasRenderingContext2D, w: number, y: number, colors: string[], t: number): void {
  for (let i = 0; i < 28; i++) {
    const x = 20 + i * ((w - 40) / 27);
    const bounce = Math.sin(t * 3 + i) * 3;
    ctx.fillStyle = colors[i % colors.length]!;
    ctx.beginPath();
    ctx.arc(x, y + bounce, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1a1210";
    ctx.fillRect(x - 8, y + 8 + bounce, 16, 16);
  }
}

function drawBackyard(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
  sky(ctx, w, h, "#7ec8ff", "#f7d48a");
  ctx.fillStyle = "#6fbf4a";
  ctx.fillRect(0, h * 0.42, w, h);
  ctx.fillStyle = "#c9844a";
  ctx.fillRect(0, h * 0.38, w, 18);
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 ? "#d9a066" : "#c9844a";
    ctx.fillRect(i * (w / 8), h * 0.28, w / 8 - 4, h * 0.12);
  }
  ctx.strokeStyle = "#f4e4a8";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 36);
  for (let x = 0; x <= w; x += 28) ctx.lineTo(x, 36 + Math.sin(x * 0.04 + t) * 6);
  ctx.stroke();
  for (let x = 16; x < w; x += 28) {
    ctx.fillStyle = "#ffe9a0";
    ctx.beginPath();
    ctx.arc(x, 40 + Math.sin(x * 0.04 + t) * 6, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  crowd(ctx, w, h * 0.34, ["#e8b07a", "#c88850", "#f0c0a0"], t);
}

function drawDock(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
  sky(ctx, w, h, "#1a2744", "#c45a28");
  ctx.fillStyle = "#243044";
  ctx.fillRect(0, h * 0.4, w, h);
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? "#8b3a2a" : "#2a5a8a";
    ctx.fillRect(30 + i * 90, h * 0.22, 70, 70);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.strokeRect(30 + i * 90, h * 0.22, 70, 70);
  }
  ctx.strokeStyle = "#d0d4dc";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(w * 0.86, h * 0.12);
  ctx.lineTo(w * 0.86, h * 0.4);
  ctx.lineTo(w * 0.96, h * 0.22);
  ctx.stroke();
  ctx.fillStyle = "#ffe9a0";
  ctx.beginPath();
  ctx.arc(40, 50, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(w - 40, 50, 8, 0, Math.PI * 2);
  ctx.fill();
  crowd(ctx, w, h * 0.36, ["#c88850", "#8a6a4a", "#e8b07a"], t);
}

function drawNeon(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
  sky(ctx, w, h, "#1a0830", "#3a1060");
  ctx.fillStyle = "#12081c";
  ctx.fillRect(0, h * 0.4, w, h);
  const cols = ["#ff4ecd", "#3ad0ff", "#c44dff", "#ffe14a"];
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = cols[i % cols.length]!;
    ctx.globalAlpha = 0.55 + Math.sin(t * 4 + i) * 0.25;
    ctx.fillRect(20 + i * (w / 10), 18, 18, 50 + (i % 3) * 16);
  }
  ctx.globalAlpha = 1;
  crowd(ctx, w, h * 0.34, ["#ff4ecd", "#3ad0ff", "#f0c84a"], t);
}

function drawStadium(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
  sky(ctx, w, h, "#12080a", "#3a2010");
  ctx.fillStyle = "#1a1210";
  ctx.fillRect(0, h * 0.4, w, h);
  ctx.strokeStyle = "#c9a227";
  ctx.lineWidth = 6;
  ctx.strokeRect(24, 20, w - 48, h * 0.28);
  for (let i = 0; i < 18; i++) {
    const x = (i * 97 + t * 30) % w;
    const y = ((t * 40 + i * 33) % (h * 0.4));
    ctx.fillStyle = i % 2 ? "#ff6a1a" : "#f0c84a";
    ctx.beginPath();
    ctx.arc(x, y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  crowd(ctx, w, h * 0.34, ["#e8b07a", "#c9a227", "#8a8e96"], t);
}

function drawCanvas(ctx: CanvasRenderingContext2D, w: number, h: number, circuit: 1 | 2 | 3 | 4): void {
  const top = h * 0.46;
  ctx.beginPath();
  ctx.moveTo(w * 0.08, h);
  ctx.lineTo(w * 0.22, top);
  ctx.lineTo(w * 0.78, top);
  ctx.lineTo(w * 0.92, h);
  ctx.closePath();
  const floor = circuit === 3 ? "#2a1848" : circuit === 4 ? "#2a2018" : circuit === 2 ? "#3a342c" : "#d8c8a0";
  ctx.fillStyle = floor;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.strokeStyle = circuit === 3 ? "#ff4ecd" : "#c9a227";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.72, w * 0.16, h * 0.08, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawRopes(ctx: CanvasRenderingContext2D, w: number, h: number, circuit: 1 | 2 | 3 | 4): void {
  const colors = circuit === 3 ? ["#ff4ecd", "#3ad0ff", "#ffe14a"] : ["#e74c3c", "#f4f4f4", "#2e5aa8"];
  for (let i = 0; i < 3; i++) {
    const y = h * 0.5 + i * 22;
    ctx.strokeStyle = colors[i]!;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(w * 0.16, y);
    ctx.lineTo(w * 0.84, y);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}
