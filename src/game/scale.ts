/** Overall fighter size. Raise this to enlarge both fighters together. */
export const FIGHTER_SCALE = 1;

/** Rival standing height divided by Scrap standing height. */
export const RIVAL_TO_SCRAP_SCALE = 1.2;

export type FightScaleView = {
  portrait: boolean;
  compact: boolean;
};

export type FighterLayout = {
  scrapH: number;
  rivalH: number;
  scrapX: number;
  scrapFeet: number;
  rivalFeet: number;
};

export function fighterLayout(
  w: number,
  h: number,
  hudSafe: number,
  view: FightScaleView,
): FighterLayout {
  const scrapFeet = h * (view.portrait ? 0.935 : view.compact ? 0.9 : 0.945);
  const rivalFeet = h * (view.portrait ? 0.935 : view.compact ? 0.89 : 0.94);
  const headGap = view.portrait ? 8 : 2;
  const avail = Math.max(72, Math.min(scrapFeet, rivalFeet) - hudSafe - headGap);
  const fill = view.portrait ? 0.74 : view.compact ? 0.96 : 1;
  let rivalH = avail * fill * FIGHTER_SCALE;
  if (rivalH > avail) rivalH = avail;
  const scrapH = rivalH / RIVAL_TO_SCRAP_SCALE;
  return {
    scrapH,
    rivalH,
    scrapX: w * (view.portrait ? 0.28 : view.compact ? 0.28 : 0.24),
    scrapFeet,
    rivalFeet,
  };
}
