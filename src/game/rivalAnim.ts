import type { AttackDef, Pose } from "../types";
import { RIVAL_IMPACT, RIVAL_SWING, clamp } from "./anim";

export type RivalFrame = "guard" | 1 | 2 | 3 | 4;

/**
 * Tell shows the wind-up, impact holds the extended glove, then the rival recoils.
 * Feints stay on the short frames and never reach the full extension.
 */
export function rivalFrameFor(
  pose: Pose,
  poseT: number,
  tellDur: number,
  attack: AttackDef | null,
  scrapDown = false,
): RivalFrame {
  if (scrapDown) return "guard";
  if (!attack || (pose !== "tell" && pose !== "attack")) return "guard";

  if (pose === "tell") {
    const u = clamp(poseT / Math.max(0.05, tellDur), 0, 1);
    if (attack.feint) {
      if (u < 0.28) return 1;
      if (u < 0.72) return 2;
      return 1;
    }
    return u < 0.42 ? 1 : 2;
  }

  if (poseT < 0.12) return 2;
  if (poseT < RIVAL_IMPACT + 0.08) return 3;
  if (poseT < RIVAL_SWING) return 4;
  return "guard";
}

export function rivalFrameIsImpact(frame: RivalFrame): boolean {
  return frame === 3;
}
