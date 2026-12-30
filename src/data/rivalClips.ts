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

/** Extra clips that are not an attack id, loaded with the bout. */
export const RIVAL_EXTRA_CLIPS: Record<string, string[]> = {
  pip: ["flurryB"],
};

/**
 * Odd hits of a multi-hit sequence show the opposite arm.
 * Dodge side stays on the original attack; only the drawn clip changes.
 * Each alt is the other arm from that attack's first-hit clip.
 */
export const RIVAL_ALT_CLIPS: Record<string, Record<string, string>> = {
  benny: { hayL: "hayR", hayR: "hayL", dbl: "hayR", lunge: "hayR", body: "hayR" },
  zippy: { hookL: "hookR", hookR: "hookL", skip: "hookR", sweep: "hookR" },
  moe: { swing: "tray", belly: "swing", tray: "swing" },
  ruby: { dashL: "dashR", dashR: "dashL", glide: "dashR", skate: "dashR" },
  bertha: { slam: "bodyR", bodyL: "bodyR", bodyR: "bodyL", rush: "bodyR" },
  hank: { hookL: "hookR", hookR: "hookL", rope: "hookR", barge: "hookR", body: "hookL" },
  pete: { hookL: "hookR", hookR: "hookL", cape: "hookR", body: "hookR" },
  pip: { flurry: "flurryB", upper: "flurryB", spice: "flurryB" },
  rita: { wreck: "hammer", hammer: "wreck", pound: "wreck" },
  vance: { flurry: "back", back: "flurry", body: "back" },
  cometa: { diveL: "diveR", diveR: "diveL", spring: "diveR", body: "diveL" },
  bea: { beat: "body", bass: "body", body: "bass" },
  frost: { thrust: "body", riposte: "body", freeze: "body", body: "freeze" },
  biggs: { shout: "callR", hay: "callL", callL: "callR", callR: "callL", body: "callR" },
  otto: { combo: "delay", delay: "body", stance: "delay", body: "delay" },
  shen: { wait: "palm", palm: "throw", throw: "palm", combo: "throw", body: "throw" },
  cinder: { hookL: "hookR", hookR: "hookL", slam: "hookR", embers: "hookL", body: "hookL" },
  shade: { copyL: "copyR", copyR: "copyL", upper: "copyR", shadow: "copyR" },
  grimm: { smash: "chain", chain: "wall", wall: "chain", body: "chain" },
  magnus: { breaker: "hookR", hookL: "hookR", hookR: "hookL", body: "hookR" },
};

export function rivalClipIds(rivalId: string): string[] {
  const clips = Object.values(RIVAL_CLIPS[rivalId] ?? {});
  for (const extra of RIVAL_EXTRA_CLIPS[rivalId] ?? []) {
    if (!clips.includes(extra)) clips.push(extra);
  }
  return clips;
}

export function rivalClipFor(rivalId: string, attackId: string | undefined): string | null {
  if (!attackId) return null;
  return RIVAL_CLIPS[rivalId]?.[attackId] ?? null;
}

export function rivalShownClip(rivalId: string, attackId: string | undefined, hitIndex: number): string | null {
  const base = rivalClipFor(rivalId, attackId);
  if (!base || !attackId) return base;
  if (hitIndex % 2 === 0) return base;
  return RIVAL_ALT_CLIPS[rivalId]?.[attackId] ?? base;
}
