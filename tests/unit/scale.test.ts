import { describe, expect, it } from "vitest";
import { FIGHTER_SCALE, RIVAL_TO_SCRAP_SCALE, fighterLayout } from "../../src/game/scale";

describe("fighter scale", () => {
  it("keeps the rival 1.2x Scrap and leaves both constants tweakable", () => {
    expect(FIGHTER_SCALE).toBe(1);
    expect(RIVAL_TO_SCRAP_SCALE).toBe(1.2);
    for (const view of [
      { portrait: true, compact: false, w: 412, h: 747, hud: 84 },
      { portrait: false, compact: true, w: 915, h: 412, hud: 72 },
      { portrait: false, compact: false, w: 1280, h: 800, hud: 98 },
    ]) {
      const layout = fighterLayout(view.w, view.h, view.hud, view);
      expect(layout.rivalH / layout.scrapH).toBeCloseTo(1.2, 5);
      expect(layout.rivalFeet - layout.rivalH).toBeGreaterThan(view.hud);
      expect(layout.scrapFeet - layout.scrapH).toBeGreaterThan(view.hud);
    }
  });
});
