import { INK } from "./primitives";

export function drawRing(ctx: CanvasRenderingContext2D, w: number, h: number, circuit: 1 | 2 | 3 | 4, t: number): void {
  if (circuit === 1) drawBackyard(ctx, w, h, t);
  else if (circuit === 2) drawDock(ctx, w, h, t);
  else if (circuit === 3) drawNeon(ctx, w, h, t);
  else drawStadium(ctx, w, h, t);
  drawCrowd(ctx, w, h, circuit, t);
  drawCanvas(ctx, w, h, circuit);
  drawRopes(ctx, w, h, circuit, false);
}

export function drawNearRopes(ctx: CanvasRenderingContext2D, w: number, h: number, circuit: 1 | 2 | 3 | 4): void {
  drawRopes(ctx, w, h, circuit, true);
}

function sky(ctx: CanvasRenderingContext2D, w: number, h: number, top: string, bot: string): void {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, top);
  g.addColorStop(1, bot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

function lights(ctx: CanvasRenderingContext2D, w: number, color: string): void {
  for (const x of [w * 0.18, w * 0.5, w * 0.82]) {
    const g = ctx.createRadialGradient(x, 8, 4, x, 40, 90);
    g.addColorStop(0, color);
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - 90, 0, 180, 140);
    ctx.fillStyle = "#fff8d0";
    ctx.beginPath();
    ctx.arc(x, 16, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}

function drawCrowd(ctx: CanvasRenderingContext2D, w: number, h: number, circuit: 1 | 2 | 3 | 4, t: number): void {
  const y = h * 0.34;
  const palette =
    circuit === 1
      ? ["#e8b07a", "#c88850", "#f0c0a0", "#3a6a9a", "#c0392b"]
      : circuit === 2
        ? ["#c88850", "#8a6a4a", "#e8b07a", "#2a4a6a", "#d0d4dc"]
        : circuit === 3
          ? ["#ff4ecd", "#3ad0ff", "#f0c84a", "#c44dff", "#f4f4f4"]
          : ["#e8b07a", "#c9a227", "#8a8e96", "#8b1e1e", "#f4f4f4"];
  ctx.fillStyle = circuit === 1 ? "#2a4a28" : circuit === 3 ? "#1a0830" : "#120c10";
  ctx.fillRect(0, y - 8, w, h * 0.16);
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 22; i++) {
      const x = 12 + i * ((w - 24) / 21) + (row % 2) * 10;
      const bounce = Math.sin(t * 3.2 + i + row) * 3;
      const yy = y + row * 16 + bounce;
      ctx.fillStyle = palette[(i + row) % palette.length]!;
      ctx.beginPath();
      ctx.arc(x, yy, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = palette[(i + row + 2) % palette.length]!;
      ctx.fillRect(x - 7, yy + 7, 14, 12);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, yy, 8, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function drawBackyard(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
  sky(ctx, w, h, "#6ec4ff", "#ffe2a0");
  ctx.fillStyle = "#7dcc55";
  ctx.fillRect(0, h * 0.4, w, h);
  ctx.fillStyle = "#c9844a";
  ctx.fillRect(0, h * 0.36, w, 22);
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 ? "#e0b07a" : "#c9844a";
    ctx.fillRect(i * (w / 10), h * 0.24, w / 10 - 6, h * 0.14);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.strokeRect(i * (w / 10), h * 0.24, w / 10 - 6, h * 0.14);
  }
  ctx.strokeStyle = "#f4e4a8";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 42);
  for (let x = 0; x <= w; x += 26) ctx.lineTo(x, 42 + Math.sin(x * 0.04 + t) * 7);
  ctx.stroke();
  for (let x = 14; x < w; x += 26) {
    ctx.fillStyle = "#ffe9a0";
    ctx.beginPath();
    ctx.arc(x, 46 + Math.sin(x * 0.04 + t) * 7, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  lights(ctx, w, "rgba(255,240,180,0.55)");
}

function drawDock(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
  sky(ctx, w, h, "#142038", "#d46830");
  ctx.fillStyle = "#1c2838";
  ctx.fillRect(0, h * 0.38, w, h);
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? "#8b3a2a" : "#2a5a8a";
    ctx.fillRect(16 + i * (w / 6), h * 0.16, w / 7, h * 0.18);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.strokeRect(16 + i * (w / 6), h * 0.16, w / 7, h * 0.18);
  }
  ctx.strokeStyle = "#d0d4dc";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(w * 0.88, h * 0.08);
  ctx.lineTo(w * 0.88, h * 0.36);
  ctx.lineTo(w * 0.98, h * 0.2);
  ctx.stroke();
  lights(ctx, w, "rgba(255,210,120,0.45)");
  void t;
}

function drawNeon(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
  sky(ctx, w, h, "#140628", "#3a1068");
  ctx.fillStyle = "#100818";
  ctx.fillRect(0, h * 0.38, w, h);
  const cols = ["#ff4ecd", "#3ad0ff", "#c44dff", "#ffe14a"];
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = cols[i % cols.length]!;
    ctx.globalAlpha = 0.5 + Math.sin(t * 4 + i) * 0.28;
    ctx.fillRect(12 + i * (w / 12), 10, 16, 46 + (i % 3) * 18);
  }
  ctx.globalAlpha = 1;
  lights(ctx, w, "rgba(255,80,220,0.4)");
}

function drawStadium(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
  sky(ctx, w, h, "#10080a", "#3a2010");
  ctx.fillStyle = "#16100e";
  ctx.fillRect(0, h * 0.38, w, h);
  ctx.strokeStyle = "#c9a227";
  ctx.lineWidth = 6;
  ctx.strokeRect(18, 14, w - 36, h * 0.28);
  for (let i = 0; i < 22; i++) {
    const x = (i * 97 + t * 30) % w;
    const y = (t * 40 + i * 33) % (h * 0.42);
    ctx.fillStyle = i % 2 ? "#ff6a1a" : "#f0c84a";
    ctx.beginPath();
    ctx.arc(x, y, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  lights(ctx, w, "rgba(255,180,80,0.4)");
}

function drawCanvas(ctx: CanvasRenderingContext2D, w: number, h: number, circuit: 1 | 2 | 3 | 4): void {
  const top = h * 0.48;
  ctx.beginPath();
  ctx.moveTo(-w * 0.05, h + 20);
  ctx.lineTo(w * 0.18, top);
  ctx.lineTo(w * 0.82, top);
  ctx.lineTo(w * 1.05, h + 20);
  ctx.closePath();
  const floor = circuit === 3 ? "#3a2460" : circuit === 4 ? "#3a2a1c" : circuit === 2 ? "#4a4034" : "#e6d3a4";
  ctx.fillStyle = floor;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.strokeStyle = circuit === 3 ? "#ff4ecd" : circuit === 4 ? "#c9a227" : "#c45a28";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(w * 0.52, h * 0.78, w * 0.18, h * 0.07, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawRopes(ctx: CanvasRenderingContext2D, w: number, h: number, circuit: 1 | 2 | 3 | 4, near: boolean): void {
  const colors = circuit === 3 ? ["#ff4ecd", "#f4f4f4", "#3ad0ff"] : ["#e74c3c", "#f4f4f4", "#2e5aa8"];
  const base = near ? h * 0.62 : h * 0.5;
  const gap = near ? 18 : 14;
  for (let i = 0; i < 3; i++) {
    const y = base + i * gap;
    ctx.strokeStyle = INK;
    ctx.lineWidth = near ? 10 : 8;
    ctx.beginPath();
    ctx.moveTo(near ? -10 : w * 0.12, y + 2);
    ctx.lineTo(near ? w + 10 : w * 0.88, y + 2);
    ctx.stroke();
    ctx.strokeStyle = colors[i]!;
    ctx.lineWidth = near ? 6 : 5;
    ctx.beginPath();
    ctx.moveTo(near ? -10 : w * 0.12, y);
    ctx.lineTo(near ? w + 10 : w * 0.88, y);
    ctx.stroke();
  }
  if (!near) {
    ctx.fillStyle = "#d0d4dc";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    for (const x of [w * 0.14, w * 0.86]) {
      ctx.fillRect(x - 6, h * 0.46, 12, h * 0.16);
      ctx.strokeRect(x - 6, h * 0.46, 12, h * 0.16);
    }
  }
}
