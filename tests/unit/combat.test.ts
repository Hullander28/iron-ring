import { describe, expect, it } from "vitest";
import { defaultSave } from "../../src/save";
import {
  beginFight,
  createFight,
  handleAction,
  startRound,
  updateCombat,
  type CombatState,
} from "../../src/game/combat";
import { recoverThreshold } from "../../src/game/cardio";

const save = defaultSave();

function fight(bout = 1): CombatState {
  const s = createFight(bout, save, false, []);
  beginFight(s);
  s.rivalPose = "idle";
  s.attack = null;
  s.idleT = 99;
  s.rivalHp = 999;
  s.rivalMax = 999;
  return s;
}

function tick(s: CombatState, frames = 1, dt = 1 / 60, guardHead = false, guardBody = false): void {
  for (let i = 0; i < frames; i++) updateCombat(s, save, dt, guardHead, guardBody);
}

function knockScrapDown(s: CombatState): void {
  s.scrapHp = 1;
  s.rivalPose = "attack";
  s.attack = { id: "t", name: "t", kind: "jab", side: "left", height: "high", damage: 20 };
  s.attackT = 0.4;
  s.rivalResolved = false;
  s.rivalPoseT = 0.31;
  s.hitsLeft = 1;
  tick(s, 2);
}

function waitUntilFight(s: CombatState, maxSeconds = 12): void {
  let t = 0;
  while (s.phase !== "fight" && s.phase !== "boutend" && t < maxSeconds) {
    tick(s, 1);
    t += 1 / 60;
  }
}

describe("punch lockouts", () => {
  it("lets Scrap punch again after dodging mid-swing", () => {
    const s = fight();
    expect(handleAction(s, save, "jabL")).toBe("ok");
    tick(s, 3);
    expect(handleAction(s, save, "dodgeL")).toBe("ok");
    tick(s, 40);
    expect(s.scrapSwing).toBeNull();
    expect(handleAction(s, save, "jabR")).toBe("ok");
    expect(s.scrapPose).toBe("punchR");
  });

  it("lets Scrap punch again after getting hit mid-swing", () => {
    const s = fight();
    expect(handleAction(s, save, "jabL")).toBe("ok");
    tick(s, 3);
    s.scrapHp = 80;
    s.rivalPose = "attack";
    s.attack = { id: "t", name: "t", kind: "jab", side: "left", height: "high", damage: 8 };
    s.attackT = 0.4;
    s.rivalResolved = false;
    s.rivalPoseT = 0.31;
    s.hitsLeft = 1;
    tick(s, 2);
    expect(s.scrapPose).toBe("hit");
    expect(s.scrapSwing).toBeNull();
    tick(s, 40);
    expect(handleAction(s, save, "jabR")).toBe("ok");
  });

  it("lets Scrap punch after a defensive dodge interrupts a swing", () => {
    const s = fight();
    handleAction(s, save, "jabL");
    tick(s, 2);
    s.attack = { id: "t", name: "t", kind: "jab", side: "left", height: "high", damage: 8 };
    s.rivalPose = "tell";
    s.attackT = 0.4;
    expect(handleAction(s, save, "dodgeR")).toBe("ok");
    tick(s, 50);
    expect(handleAction(s, save, "jabL")).toBe("ok");
  });

  it("lets Scrap punch after Super recovers", () => {
    const s = fight(2);
    s.ko = 100;
    expect(handleAction(s, save, "super")).toBe("ok");
    tick(s, 50);
    expect(s.phase).toBe("fight");
    expect(handleAction(s, save, "jabL")).toBe("ok");
  });

  it("unlocks punches after gassing out and recovering cardio", () => {
    const s = fight();
    s.stamina = 0;
    s.scrapGassed = true;
    expect(handleAction(s, save, "jabL")).toBe("gassed");
    let guard = 0;
    while (s.scrapGassed && guard < 240) {
      tick(s, 1);
      guard++;
    }
    expect(s.scrapGassed).toBe(false);
    expect(s.stamina).toBeGreaterThanOrEqual(recoverThreshold(s.staminaMax) - 0.01);
    expect(handleAction(s, save, "jabR")).toBe("ok");
    expect(handleAction(s, save, "super")).toBe("ignored");
  });

  it("sanitizes NaN cardio instead of leaving punches in a broken state", () => {
    const s = fight();
    s.stamina = Number.NaN;
    tick(s, 8);
    expect(Number.isFinite(s.stamina)).toBe(true);
    expect(s.scrapGassed).toBe(true);
    let guard = 0;
    while (s.scrapGassed && guard < 240) {
      tick(s, 1);
      guard++;
    }
    expect(s.scrapGassed).toBe(false);
    expect(handleAction(s, save, "jabL")).toBe("ok");
  });
});

describe("knockdown get-up", () => {
  it("restores punches and dodges after the first knockdown", () => {
    const s = fight();
    knockScrapDown(s);
    expect(s.phase === "knockdown" || s.phase === "count").toBe(true);
    waitUntilFight(s);
    expect(s.phase).toBe("fight");
    expect(s.scrapKd).toBe(1);
    tick(s, 60);
    expect(handleAction(s, save, "jabL")).toBe("ok");
    tick(s, 40);
    expect(handleAction(s, save, "dodgeR")).toBe("ok");
  });

  it("restores punches after the second knockdown", () => {
    const s = fight();
    s.scrapKd = 1;
    knockScrapDown(s);
    waitUntilFight(s);
    expect(s.scrapKd).toBe(2);
    tick(s, 60);
    expect(handleAction(s, save, "jabR")).toBe("ok");
  });

  it("ends the bout on the third knockdown", () => {
    const s = fight();
    s.scrapKd = 2;
    knockScrapDown(s);
    let t = 0;
    while (s.phase !== "boutend" && t < 14) {
      tick(s, 1);
      t += 1 / 60;
    }
    expect(s.phase).toBe("boutend");
    expect(s.winner).toBe("rival");
    expect(s.scrapKd).toBe(3);
  });

  it("recovers cardio during the count so punches work after a gassed knockdown", () => {
    const s = fight();
    s.stamina = 0;
    s.scrapGassed = true;
    knockScrapDown(s);
    waitUntilFight(s);
    tick(s, 10);
    expect(s.scrapGassed).toBe(false);
    expect(handleAction(s, save, "jabL")).toBe("ok");
  });
});

describe("round flow", () => {
  it("resets swing and cardio at the start of the next round", () => {
    const s = fight();
    handleAction(s, save, "jabL");
    s.scrapGassed = true;
    s.stamina = 0;
    s.phase = "roundend";
    startRound(s, save);
    expect(s.phase).toBe("fight");
    expect(s.round).toBe(2);
    expect(s.scrapSwing).toBeNull();
    expect(s.scrapGassed).toBe(false);
    expect(s.stamina).toBe(s.staminaMax);
    expect(handleAction(s, save, "jabL")).toBe("ok");
  });
});
