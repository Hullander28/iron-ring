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

export type DpadDir = "up" | "down" | "left" | "right" | null;

function capturePointer(el: HTMLElement, pointerId: number): void {
  try {
    el.setPointerCapture(pointerId);
  } catch {
    // Some mobile browsers throw if the pointer is already gone.
  }
}

function releasePointer(el: HTMLElement, pointerId: number): void {
  try {
    if (el.hasPointerCapture(pointerId)) el.releasePointerCapture(pointerId);
  } catch {
    // Capture may already be gone after pointercancel.
  }
}

export class Input {
  held = new Set<Action>();
  pressed = new Set<Action>();
  private keys = new Set<string>();
  private pointerStart: { x: number; y: number; t: number } | null = null;
  private dpadDir: DpadDir = null;
  private dpadPointer: number | null = null;
  private punchHeld = { L: false, R: false };
  onAction: ((a: Action) => void) | null = null;
  onDpad: ((dir: DpadDir) => void) | null = null;

  attach(root: HTMLElement): void {
    window.addEventListener("keydown", (e) => this.onKey(e, true));
    window.addEventListener("keyup", (e) => this.onKey(e, false));
    window.addEventListener("blur", () => this.reset());
    window.addEventListener("pointerup", (e) => this.releaseTrackedPointer(e));
    window.addEventListener("pointercancel", (e) => this.releaseTrackedPointer(e));
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) this.reset();
    });
    root.addEventListener("pointerdown", (e) => this.onPointer(e, root));
    window.addEventListener("mousedown", (e) => {
      if ((e.target as HTMLElement).closest("button, a, input, .shop, .menu, .overlay-ui, .pad-dock")) return;
      const low = this.bodyHeld();
      if (e.button === 0) this.fire(low ? "body" : "jabL");
      if (e.button === 2) this.fire(low ? "body" : "jabR");
    });
    window.addEventListener("contextmenu", (e) => {
      if ((e.target as HTMLElement).closest("#ring")) e.preventDefault();
    });
  }

  reset(): void {
    this.held.clear();
    this.pressed.clear();
    this.keys.clear();
    this.pointerStart = null;
    this.dpadPointer = null;
    this.punchHeld.L = false;
    this.punchHeld.R = false;
    this.padHead = false;
    this.padDown = false;
    this.setDpad(null);
  }

  bindFightControls(root: HTMLElement): void {
    this.reset();
    const dpad = root.querySelector<HTMLElement>("#dpad");
    if (dpad) this.bindDpad(dpad);
    root.querySelectorAll<HTMLButtonElement>("[data-punch]").forEach((el) => {
      const side = el.dataset.punch === "R" ? "R" : "L";
      el.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        e.stopPropagation();
        capturePointer(el, e.pointerId);
        this.punchHeld[side] = true;
        this.fire(this.bodyHeld() ? "body" : side === "L" ? "jabL" : "jabR");
        el.classList.add("hot");
      });
      const release = (e: PointerEvent) => {
        if (!this.punchHeld[side] && e.type !== "lostpointercapture") return;
        this.punchHeld[side] = false;
        el.classList.remove("hot");
        releasePointer(el, e.pointerId);
      };
      el.addEventListener("pointerup", release);
      el.addEventListener("pointercancel", release);
      el.addEventListener("lostpointercapture", release);
      el.addEventListener("pointerleave", (e) => {
        if (!el.hasPointerCapture(e.pointerId)) release(e);
      });
    });
    const superBtn = root.querySelector<HTMLButtonElement>("#ko-btn");
    superBtn?.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      superBtn.classList.add("hot");
      this.fire("super");
    });
    const clearSuper = () => superBtn?.classList.remove("hot");
    superBtn?.addEventListener("pointerup", clearSuper);
    superBtn?.addEventListener("pointercancel", clearSuper);
    superBtn?.addEventListener("lostpointercapture", clearSuper);
  }

  beginFrame(): void {
    this.held.delete("block");
    this.held.delete("blockLow");
    this.pollPad();
    if (this.guardHead()) this.held.add("block");
    if (this.guardBody()) this.held.add("blockLow");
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

  guardHead(): boolean {
    return (
      this.dpadDir === "up" ||
      this.keys.has("w") ||
      this.keys.has("arrowup") ||
      this.keys.has("shift") ||
      this.padHead
    );
  }

  guardBody(): boolean {
    return this.dpadDir === "down" || this.keys.has("s") || this.keys.has("arrowdown") || this.padDown;
  }

  bodyHeld(): boolean {
    return this.guardBody();
  }

  fire(a: Action): void {
    this.pressed.add(a);
    this.held.add(a);
    this.onAction?.(a);
  }

  private bindDpad(dpad: HTMLElement): void {
    const apply = (e: PointerEvent) => {
      const dir = this.dirFromPoint(dpad, e.clientX, e.clientY);
      this.setDpad(dir);
    };
    dpad.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.dpadPointer = e.pointerId;
      capturePointer(dpad, e.pointerId);
      apply(e);
    });
    dpad.addEventListener("pointermove", (e) => {
      if (this.dpadPointer !== e.pointerId) return;
      e.preventDefault();
      apply(e);
    });
    const end = (e: PointerEvent) => {
      if (this.dpadPointer !== e.pointerId) return;
      this.dpadPointer = null;
      this.setDpad(null);
      releasePointer(dpad, e.pointerId);
    };
    dpad.addEventListener("pointerup", end);
    dpad.addEventListener("pointercancel", end);
    dpad.addEventListener("lostpointercapture", end);
    dpad.addEventListener("pointerleave", (e) => {
      if (this.dpadPointer !== e.pointerId) return;
      if (!dpad.hasPointerCapture(e.pointerId)) end(e);
    });
  }

  private releaseTrackedPointer(e: PointerEvent): void {
    if (this.dpadPointer === e.pointerId) {
      this.dpadPointer = null;
      this.setDpad(null);
    }
    this.punchHeld.L = false;
    this.punchHeld.R = false;
  }

  private dirFromPoint(dpad: HTMLElement, x: number, y: number): DpadDir {
    const r = dpad.getBoundingClientRect();
    const dx = x - (r.left + r.width / 2);
    const dy = y - (r.top + r.height / 2);
    const dead = Math.min(r.width, r.height) * 0.14;
    if (Math.hypot(dx, dy) < dead) return this.dpadDir;
    if (Math.abs(dx) > Math.abs(dy)) return dx < 0 ? "left" : "right";
    return dy < 0 ? "up" : "down";
  }

  private setDpad(dir: DpadDir): void {
    const prev = this.dpadDir;
    this.dpadDir = dir;
    this.onDpad?.(dir);
    if (dir === prev) return;
    if (dir === "left") this.fire("dodgeL");
    if (dir === "right") this.fire("dodgeR");
  }

  private onKey(e: KeyboardEvent, down: boolean): void {
    const k = e.key.toLowerCase();
    if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k) || k === " ") e.preventDefault();
    if (down) this.keys.add(k);
    else this.keys.delete(k);
    if (!down) return;
    if (k === "a" || k === "arrowleft") this.fire("dodgeL");
    if (k === "d" || k === "arrowright") this.fire("dodgeR");
    if (k === "j") this.fire(this.bodyHeld() ? "body" : "jabL");
    if (k === "k") this.fire(this.bodyHeld() ? "body" : "jabR");
    if (k === " " || k === "e") this.fire("super");
    if (k === "escape") this.fire("pause");
  }

  private onPointer(e: PointerEvent, root: HTMLElement): void {
    const t = e.target as HTMLElement;
    if (t.closest("button, a, input, .shop, .menu, .pad-dock, .dpad")) return;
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
      else this.fire(dy > 0 ? "duck" : "block");
    };
    window.addEventListener("pointerup", up);
    void root;
  }

  private padPrev: boolean[] = [];
  private padHead = false;
  private padDown = false;

  private pollPad(): void {
    const pads = navigator.getGamepads?.() ?? [];
    const p = pads[0];
    if (!p) {
      this.padHead = false;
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
    const up = btn(12) || ay < -0.55;
    if (left && !this.padPrev[14]) this.fire("dodgeL");
    if (right && !this.padPrev[15]) this.fire("dodgeR");
    this.padPrev[14] = left;
    this.padPrev[15] = right;
    this.padPrev[13] = down;
    this.padPrev[12] = up;
    this.padHead = up || btn(4);
    this.padDown = down;
    edge(2, down ? "body" : "jabL");
    edge(1, down ? "body" : "jabR");
    edge(5, "super");
    edge(3, "super");
    edge(9, "pause");
  }
}
