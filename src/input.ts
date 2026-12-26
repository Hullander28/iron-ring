export type Action =
  | "dodgeL"
  | "dodgeR"
  | "duck"
  | "block"
  | "blockLow"
  | "jabL"
  | "jabR"
  | "body"
  | "super"
  | "pause";

export class Input {
  held = new Set<Action>();
  pressed = new Set<Action>();
  private keys = new Set<string>();
  private pointerStart: { x: number; y: number; t: number } | null = null;
  private blockHeld = false;
  onAction: ((a: Action) => void) | null = null;

  attach(root: HTMLElement): void {
    window.addEventListener("keydown", (e) => this.onKey(e, true));
    window.addEventListener("keyup", (e) => this.onKey(e, false));
    root.addEventListener("pointerdown", (e) => this.onPointer(e, root));
    window.addEventListener("mousedown", (e) => {
      if ((e.target as HTMLElement).closest("button, a, input, .shop, .menu, .overlay-ui")) return;
      if (e.button === 0) this.fire(this.keys.has("s") || this.keys.has("arrowdown") ? "body" : "jabL");
      if (e.button === 2) this.fire(this.keys.has("s") || this.keys.has("arrowdown") ? "body" : "jabR");
    });
    window.addEventListener("contextmenu", (e) => {
      if ((e.target as HTMLElement).closest("#ring")) e.preventDefault();
    });
  }

  beginFrame(): void {
    this.held.delete("block");
    this.held.delete("blockLow");
    this.pollPad();
    const down = this.keys.has("s") || this.keys.has("arrowdown") || this.padDown;
    const block = this.keys.has("shift") || this.blockHeld || this.padBlock;
    if (block) this.held.add(down ? "blockLow" : "block");
  }

  endFrame(): void {
    this.pressed.clear();
  }

  consume(a: Action): boolean {
    if (this.pressed.has(a)) {
      this.pressed.delete(a);
      return true;
    }
    return false;
  }

  setBlock(on: boolean): void {
    this.blockHeld = on;
  }

  fire(a: Action): void {
    this.pressed.add(a);
    this.held.add(a);
    this.onAction?.(a);
  }

  private onKey(e: KeyboardEvent, down: boolean): void {
    const k = e.key.toLowerCase();
    if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k) || k === " ") e.preventDefault();
    if (down) this.keys.add(k);
    else this.keys.delete(k);
    if (!down) return;
    if (k === "a" || k === "arrowleft") this.fire("dodgeL");
    if (k === "d" || k === "arrowright") this.fire("dodgeR");
    if (k === "s" || k === "arrowdown") this.fire("duck");
    if (k === "j") this.fire(this.keys.has("s") || this.keys.has("arrowdown") ? "body" : "jabL");
    if (k === "k") this.fire(this.keys.has("s") || this.keys.has("arrowdown") ? "body" : "jabR");
    if (k === " " || k === "e") this.fire("super");
    if (k === "escape") this.fire("pause");
  }

  private onPointer(e: PointerEvent, root: HTMLElement): void {
    const t = e.target as HTMLElement;
    if (t.closest("button, a, input, .shop, .menu")) return;
    if (!t.closest("#ring") && !t.closest(".touch-layer")) return;
    this.pointerStart = { x: e.clientX, y: e.clientY, t: performance.now() };
    const up = (ev: PointerEvent) => {
      window.removeEventListener("pointerup", up);
      if (!this.pointerStart) return;
      const dx = ev.clientX - this.pointerStart.x;
      const dy = ev.clientY - this.pointerStart.y;
      const dt = performance.now() - this.pointerStart.t;
      this.pointerStart = null;
      if (dt > 500) return;
      if (Math.abs(dx) < 28 && Math.abs(dy) < 28) return;
      if (Math.abs(dx) > Math.abs(dy)) this.fire(dx < 0 ? "dodgeL" : "dodgeR");
      else this.fire(dy > 0 ? "duck" : "body");
    };
    window.addEventListener("pointerup", up);
    void root;
  }

  private padPrev: boolean[] = [];
  private padBlock = false;
  private padDown = false;

  private pollPad(): void {
    const pads = navigator.getGamepads?.() ?? [];
    const p = pads[0];
    if (!p) {
      this.padBlock = false;
      this.padDown = false;
      return;
    }
    const btn = (i: number) => !!p.buttons[i]?.pressed;
    const edge = (i: number, a: Action) => {
      const now = btn(i);
      if (now && !this.padPrev[i]) this.fire(a);
      this.padPrev[i] = now;
    };
    const ax = p.axes[0] ?? 0;
    const ay = p.axes[1] ?? 0;
    const left = btn(14) || ax < -0.55;
    const right = btn(15) || ax > 0.55;
    const down = btn(13) || ay > 0.55;
    if (left && !this.padPrev[14]) this.fire("dodgeL");
    if (right && !this.padPrev[15]) this.fire("dodgeR");
    if (down && !this.padPrev[13]) this.fire("duck");
    this.padPrev[14] = left;
    this.padPrev[15] = right;
    this.padPrev[13] = down;
    this.padBlock = btn(4);
    this.padDown = down;
    edge(2, down ? "body" : "jabL");
    edge(1, down ? "body" : "jabR");
    edge(5, "super");
    edge(3, "super");
    edge(9, "pause");
  }
}
