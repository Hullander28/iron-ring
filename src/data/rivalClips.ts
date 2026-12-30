/** Attack id -> punch clip. Clip files live under art/gameplay/rivals/{rival}/{clip}_{1-4}.png */
export const RIVAL_CLIPS: Record<string, Record<string, string>> = {
  benny: { hayL: "hayL", hayR: "hayR", dbl: "dbl", lunge: "lunge", body: "body" },
  zippy: { hookL: "hookL", hookR: "hookR", skip: "skip", sweep: "sweep" },
  moe: { swing: "swing", belly: "belly", tray: "tray" },
  ruby: { dashL: "dashL", dashR: "dashR", glide: "glide", skate: "skate" },
  bertha: { slam: "slam", bodyL: "bodyL", bodyR: "bodyR", rush: "rush" },
  hank: { hookL: "hookL", hookR: "hookR", rope: "rope", barge: "barge", body: "body" },
  pete: { feint: "feint", hookL: "hookL", hookR: "hookR", cape: "cape", body: "body" },
  pip: { flurry: "flurry", upper: "upper", spice: "spice" },
  rita: { wreck: "wreck", hammer: "hammer", pound: "pound" },
  vance: { feint: "feint", flurry: "flurry", back: "back", taunt: "taunt", body: "body" },
  cometa: { diveL: "diveL", diveR: "diveR", spring: "spring", feint: "feint", body: "body" },
  bea: { beat: "beat", bass: "bass", scratch: "scratch", body: "body" },
  frost: { thrust: "thrust", riposte: "riposte", freeze: "freeze", body: "body" },
  biggs: { shout: "shout", hay: "hay", callL: "callL", callR: "callR", body: "body" },
  otto: { combo: "combo", delay: "delay", stance: "stance", body: "body" },
  shen: { wait: "wait", palm: "palm", throw: "throw", combo: "combo", body: "body" },
  cinder: { hookL: "hookL", hookR: "hookR", slam: "slam", embers: "embers", body: "body" },
  shade: { copyL: "copyL", copyR: "copyR", upper: "upper", shadow: "shadow" },
  grimm: { smash: "smash", chain: "chain", wall: "wall", body: "body" },
  magnus: { breaker: "breaker", hookL: "hookL", hookR: "hookR", body: "body", feint: "feint" },
};

export function rivalClipIds(rivalId: string): string[] {
  return Object.values(RIVAL_CLIPS[rivalId] ?? {});
}

export function rivalClipFor(rivalId: string, attackId: string | undefined): string | null {
  if (!attackId) return null;
  return RIVAL_CLIPS[rivalId]?.[attackId] ?? null;
}
