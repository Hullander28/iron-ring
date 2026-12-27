import type { CombatState } from "../../src/game/combat";
import type { SaveData, Screen } from "../../src/types";

declare global {
  interface Window {
    IronRing: {
      save: SaveData;
      go: (s: Screen) => void;
      startBout: (n: number) => void;
      fight: () => CombatState | null;
      giveCash: (n: number) => void;
      fillKo: () => void;
      unlockAll: () => void;
      pauseFight: (paused?: boolean) => void;
      poseFight: (patch: Partial<CombatState>) => CombatState | null;
      setCardio: (who: "scrap" | "rival", value: number) => CombatState | null;
    };
  }
}

export {};
