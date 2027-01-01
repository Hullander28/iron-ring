import { describe, expect, it } from "vitest";
import { RIVALS } from "../../src/data/roster";
import { RIVAL_ALT_CLIPS, RIVAL_CLIPS, RIVAL_EXTRA_CLIPS, rivalClipFor, rivalClipIds, rivalShownClip } from "../../src/data/rivalClips";
import { RIVAL_TELLS } from "../../src/data/rivalTells";
import { RIVAL_KD_FRAMES, rivalBoutArtUrls } from "../../src/art";
import { rivalKdStage } from "../../src/game/anim";
import { rivalFrameFor } from "../../src/game/rivalAnim";
import { beginFight, createFight, updateCombat, type CombatState } from "../../src/game/combat";
import { defaultSave } from "../../src/save";

const save = defaultSave();

describe("rival punch clips", () => {
  it("covers every attack on all 20 rivals", () => {
    expect(RIVALS).toHaveLength(20);
    for (const rival of RIVALS) {
      const clips = RIVAL_CLIPS[rival.id];
      expect(clips, rival.id).toBeTruthy();
      for (const attack of rival.attacks) {
        expect(rivalClipFor(rival.id, attack.id), `${rival.id} ${attack.id}`).toBe(attack.id);
      }
      const boutClips = rivalClipIds(rival.id);
      const urls = rivalBoutArtUrls(rival.id);
      expect(urls[0]).toContain(`/rivals/${rival.id}/guard.png`);
      expect(urls.length).toBe(1 + boutClips.length * 4 + RIVAL_KD_FRAMES.length);
      expect(urls.some((url) => url.split("?")[0]!.endsWith(`/${rival.id}/kd_flat.png`))).toBe(true);
      for (const clip of boutClips) {
        for (const frame of [1, 2] as const) {
          const tell = RIVAL_TELLS[`${rival.id}/${clip}/${frame}`];
          expect(tell, `${rival.id} ${clip} tell ${frame}`).toBeTruthy();
          expect(tell.u).toBeGreaterThan(0);
          expect(tell.u).toBeLessThan(1);
          expect(tell.v).toBeGreaterThan(0);
          expect(tell.v).toBeLessThan(1);
        }
      }
      for (const attack of rival.attacks) {
        if (attack.feint || attack.kind === "shout" || attack.kind === "hazard") continue;
        const alt = RIVAL_ALT_CLIPS[rival.id]?.[attack.id];
        expect(alt, `${rival.id} ${attack.id} alt`).toBeTruthy();
        expect(boutClips).toContain(alt);
        expect(rivalShownClip(rival.id, attack.id, 0)).toBe(attack.id);
        expect(rivalShownClip(rival.id, attack.id, 1)).toBe(alt);
        expect(rivalShownClip(rival.id, attack.id, 2)).toBe(attack.id);
      }
      for (const extra of RIVAL_EXTRA_CLIPS[rival.id] ?? []) expect(boutClips).toContain(extra);
    }
  });

  it("shows wind-up on the tell, full extension at impact, then recoil", () => {
    const hay = RIVALS[0].attacks[0];
    expect(rivalFrameFor("tell", 0.1, 1.2, hay)).toBe(1);
    expect(rivalFrameFor("tell", 0.9, 1.2, hay)).toBe(2);
    expect(rivalFrameFor("attack", 0.05, 1.2, hay)).toBe(2);
    expect(rivalFrameFor("attack", 0.3, 1.2, hay)).toBe(3);
    expect(rivalFrameFor("attack", 0.5, 1.2, hay)).toBe(4);
    expect(rivalFrameFor("idle", 0, 1.2, null)).toBe("guard");
  });

  it("keeps feints short of a full extension", () => {
    const feint = RIVALS.find((r) => r.id === "pete")!.attacks.find((a) => a.feint)!;
    expect(rivalFrameFor("tell", 0.1, 1, feint)).toBe(1);
    expect(rivalFrameFor("tell", 0.5, 1, feint)).toBe(2);
    expect(rivalFrameFor("tell", 0.9, 1, feint)).toBe(1);
  });

  it("returns the rival to guard when Scrap is down", () => {
    const hay = RIVALS[0].attacks[0];
    expect(rivalFrameFor("attack", 0.3, 1.2, hay, true)).toBe("guard");
  });
});

describe("rival knockdown stages", () => {
  it("falls, lies flat through the count, then pushes up, kneels, and stands", () => {
    expect(rivalKdStage("knockdown", 0.1)).toBe("fall");
    expect(rivalKdStage("knockdown", 0.8)).toBe("flat");
    expect(rivalKdStage("dazed", 0.05)).toBe("pushup");
    expect(rivalKdStage("dazed", 0.22)).toBe("knee");
    expect(rivalKdStage("dazed", 0.4)).toBe("rising");
    expect(rivalKdStage("dazed", 0.6)).toBeNull();
    expect(rivalKdStage("guard", 0)).toBeNull();
  });
});

describe("rival knockdown pose", () => {
  it("drops the attack pose when Scrap is knocked down", () => {
    const s: CombatState = createFight(1, save, false, []);
    beginFight(s);
    s.scrapHp = 1;
    s.rivalPose = "attack";
    s.attack = { id: "hayL", name: "Looping Haymaker", kind: "haymaker", side: "left", height: "high", damage: 20 };
    s.attackT = 0.4;
    s.rivalResolved = false;
    s.rivalPoseT = 0.31;
    s.hitsLeft = 1;
    updateCombat(s, save, 1 / 60, false, false);
    updateCombat(s, save, 1 / 60, false, false);
    expect(s.scrapPose === "knockdown" || s.phase === "count" || s.phase === "knockdown").toBe(true);
    expect(s.rivalPose).toBe("guard");
  });
});
