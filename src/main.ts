import "./style.css";
import { ArcadeAudio } from "./audio";
import { boutArtReady, fighterSrc, portraitSrc, preloadAllGameplayArt, preloadBout, scrapSrc } from "./art";
import { CIRCUITS } from "./data/circuits";
import { RIVALS, rivalByBout } from "./data/roster";
import { GEAR, SUPPLEMENTS, TRAIN_COST, TRAIN_STATIONS, gearById, unlockedGear } from "./data/shop";
import { canvasDpr, renderFight } from "./game/render";
import {
  beginFight,
  createFight,
  handleAction,
  payout,
  refillScrapCardio,
  startRound,
  updateCombat,
  type CombatState,
} from "./game/combat";
import { cardioRatio } from "./game/cardio";
import { difficultyCurve } from "./game/ai";
import { Input } from "./input";
import { loadSave, writeSave } from "./save";
import type { GearSlot, SaveData, Screen, TrainKey } from "./types";

const app = document.querySelector<HTMLDivElement>("#app")!;
const save: SaveData = loadSave();
const audio = new ArcadeAudio();
audio.setMutes(save.muteSfx, save.muteMusic);
const input = new Input();

let screen: Screen = "title";
let selectedBout = 1;
let shopTab: "supps" | "train" | "gear" = "supps";
let gearSlot: GearSlot = "gloves";
let pendingSupps: string[] = [];
let fight: CombatState | null = null;
let fightPaused = false;
let uiPaused = false;
let lastResult: { won: boolean; cash: number; practice: boolean } | null = null;
let canvas: HTMLCanvasElement | null = null;
let ctx: CanvasRenderingContext2D | null = null;
let raf = 0;
let lastT = 0;
let introT = 0;
let shopFrom: "corner" | "hub" | "vs" = "hub";
let settingsFrom: "title" | "pause" = "title";

function persist(): void {
  writeSave(save);
  audio.setMutes(save.muteSfx, save.muteMusic);
}

function buzz(ms = 12): void {
  try {
    navigator.vibrate?.(ms);
  } catch {
    // Vibration is optional and may be blocked by the browser.
  }
}

function tap(): void {
  audio.unlock();
  audio.ui();
  buzz(10);
}

function go(next: Screen): void {
  if (screen === "fight" && next !== "fight") {
    input.reset();
    uiPaused = false;
  }
  screen = next;
  render();
}

function startBout(bout: number, practice = false): void {
  selectedBout = bout;
  pendingSupps = [];
  shopFrom = "hub";
  shopTab = "supps";
  if (practice) save.practice = true;
  const rival = rivalByBout(bout);
  void preloadBout(rival.circuit, rival.id).then(() => {
    if (screen === "vs" && selectedBout === bout) render();
  });
  go("vs");
}

async function launchFight(): Promise<void> {
  const rival = rivalByBout(selectedBout);
  const fightBtn = document.querySelector<HTMLButtonElement>("[data-fight]");
  if (fightBtn) {
    fightBtn.disabled = true;
    fightBtn.textContent = "LOADING...";
  }
  try {
    await preloadBout(rival.circuit, rival.id);
  } catch (err) {
    console.error(err);
  }
  fight = createFight(selectedBout, save, save.practice && save.cleared[selectedBout - 1] === true, pendingSupps);
  fightPaused = false;
  uiPaused = false;
  introT = 0;
  go("fight");
  audio.bell();
  audio.startMusic();
}

function finishFight(): void {
  if (!fight) return;
  const first = fight.stats.won && !save.cleared[fight.rival.bout - 1];
  const cash = payout(fight, save, first);
  save.cash += cash;
  if (fight.stats.won) {
    save.cleared[fight.rival.bout - 1] = true;
    save.unlockedBout = Math.max(save.unlockedBout, Math.min(20, fight.rival.bout + 1));
    if (fight.rival.bout === 20) save.unlockedBout = 20;
    if (fight.rival.bout === 1) save.seenTutorial = true;
  }
  persist();
  lastResult = { won: fight.stats.won, cash, practice: fight.practice };
  audio.stopMusic();
  if (fight.stats.won) audio.crowd(true);
  go("result");
}

function buySupp(id: string): void {
  const item = SUPPLEMENTS.find((s) => s.id === id);
  if (!item) return;
  if (pendingSupps.length >= 2 && !item.corner) return;
  if (save.cash < item.cost) return;
  save.cash -= item.cost;
  if (item.corner && fight && screen === "corner") {
    if (id === "tonic") {
      fight.scrapHp = Math.min(fight.scrapMax, fight.scrapHp + fight.scrapMax * 0.35);
      refillScrapCardio(fight);
    }
    if (id === "salts") {
      refillScrapCardio(fight);
      fight.saltsBoost = true;
    }
  } else if (!pendingSupps.includes(id)) {
    pendingSupps.push(id);
  }
  persist();
  tap();
  render();
}

function buyTrain(key: TrainKey): void {
  const tier = save.training[key];
  if (tier >= 5) return;
  const cost = TRAIN_COST[tier]!;
  if (save.cash < cost) return;
  save.cash -= cost;
  save.training[key] = tier + 1;
  persist();
  tap();
  render();
}

function buyOrEquip(id: string): void {
  const item = gearById(id);
  if (!unlockedGear(save, item)) return;
  if (!save.owned.includes(id)) {
    if (save.cash < item.cost) return;
    save.cash -= item.cost;
    save.owned.push(id);
  }
  save.equipped[item.slot] = id;
  persist();
  tap();
  render();
}

function setUiPaused(on: boolean): void {
  uiPaused = on;
  const layer = document.querySelector(".pause-layer");
  layer?.classList.toggle("open", on);
  if (on) input.reset();
}

function render(): void {
  cancelAnimationFrame(raf);
  if (screen === "title") app.innerHTML = titleHtml();
  else if (screen === "circuits") app.innerHTML = circuitsHtml();
  else if (screen === "vs") app.innerHTML = vsHtml();
  else if (screen === "fight") app.innerHTML = fightHtml();
  else if (screen === "corner") app.innerHTML = shopHtml(true);
  else if (screen === "shop") app.innerHTML = shopHtml(false);
  else if (screen === "result") app.innerHTML = resultHtml();
  else if (screen === "codex") app.innerHTML = codexHtml();
  else if (screen === "settings") app.innerHTML = settingsHtml();
  else app.innerHTML = controlsHtml();
  bind();
  if (screen === "fight") startLoop();
}

function titleHtml(): string {
  const cleared = save.cleared.filter(Boolean).length;
  const next = rivalByBout(Math.min(20, save.unlockedBout));
  return `<div class="shell menu">
    <div class="topbar">
      <div class="grow">
        <h1 class="brand">IRON RING</h1>
        <p class="tag">SCRAP THE UNDERDOG</p>
      </div>
      <span class="chip">$${save.cash}</span>
    </div>
    <div class="screen-body">
      <div class="title-hero">
        <div class="title-art">
          <img src="${scrapSrc("scrap_guard")}" alt="Scrap ready to fight" />
        </div>
        <div class="stack">
          <div class="stat-row">
            <span class="chip">BOUT ${next.bout}</span>
            <span class="chip">${cleared}/20 CLEARED</span>
            <span class="chip">${next.short}</span>
          </div>
          <button class="btn hot xl" data-fight-now>ENTER THE RING</button>
          <div class="nav-row">
            <button class="btn teal" data-go="circuits">CIRCUITS</button>
            <button class="btn" data-go="shop">GYM SHOP</button>
            <button class="btn ghost" data-go="settings">SETTINGS</button>
          </div>
          <button class="btn ghost" data-go="codex">ROSTER CODEX</button>
        </div>
      </div>
    </div>
  </div>`;
}

function circuitsHtml(): string {
  const nextBout = Math.min(20, save.unlockedBout);
  const cards = CIRCUITS.map((c) => {
    const bouts = RIVALS.filter((r) => r.circuit === c.id)
      .map((r) => {
        const locked = r.bout > save.unlockedBout && !(save.practice && save.cleared[r.bout - 1]);
        const canPractice = save.practice && save.cleared[r.bout - 1];
        const cls = locked && !canPractice ? "locked" : save.cleared[r.bout - 1] ? "cleared" : r.bout === save.unlockedBout ? "now" : "";
        return `<button class="bout-btn ${cls}" data-bout="${r.bout}" ${locked && !canPractice ? "disabled" : ""}>
          <img class="bout-face" src="${portraitSrc(r.id)}" alt="" />
          <span>${r.bout} · ${r.short}</span>
        </button>`;
      })
      .join("");
    return `<article class="circuit-card">
      <h2 style="color:${c.accent}">CIRCUIT ${c.id}: ${c.name.toUpperCase()}</h2>
      <p class="tag">${c.subtitle}</p>
      <div class="bout-row">${bouts}</div>
    </article>`;
  }).join("");
  return `<div class="shell menu">
    <div class="topbar">
      <button class="btn ghost icon" data-go="title" aria-label="Back">←</button>
      <h1 class="page-title grow">CIRCUITS</h1>
      <span class="cash">$${save.cash}</span>
    </div>
    <div class="screen-body">
      <div class="circuit-grid">${cards}</div>
    </div>
    <div class="screen-foot">
      <button class="btn hot xl" data-bout="${nextBout}">FIGHT BOUT ${nextBout}</button>
    </div>
  </div>`;
}

function vsHtml(): string {
  const r = rivalByBout(selectedBout);
  const ready = boutArtReady(r.circuit, r.id);
  const boosts = pendingSupps.length ? pendingSupps.join(", ") : "No boosts";
  return `<div class="shell vs">
    <div class="vs-fighter scrap">
      <img class="vs-sprite" src="${scrapSrc("scrap_guard")}" alt="Scrap stance"/>
      <h2>SCRAP</h2>
      <p>THE UNDERDOG</p>
    </div>
    <div class="vs-mid">
      <button class="btn ghost icon" data-go="circuits" aria-label="Back">←</button>
      <h2>VS</h2>
      <p class="tag">BOUT ${r.bout} · ${r.title}</p>
      <p class="vs-quote">${r.trash[0]}</p>
      <p class="muted">${boosts}</p>
      <div class="stack">
        <button class="btn hot xl" data-fight>${ready ? "FIGHT!" : "LOADING..."}</button>
        <button class="btn teal" data-go="shop-pre">CORNER SHOP</button>
      </div>
    </div>
    <div class="vs-fighter rival">
      <img class="vs-sprite" src="${fighterSrc(r.id)}" alt="${r.name}"/>
      <h2>${r.short}</h2>
      <p>${r.tellCue}</p>
    </div>
  </div>`;
}

function fightHtml(): string {
  const r = rivalByBout(selectedBout);
  return `<div class="shell fight-wrap">
    <canvas id="ring"></canvas>
    <div class="hud">
      <div class="hud-card">
        <img class="hud-face" src="${portraitSrc("scrap")}" alt="" />
        <div class="hud-copy">
          <div class="hud-name">SCRAP</div>
          <div class="hud-sub">THE UNDERDOG</div>
          <div class="bar"><i id="hp-scrap"></i></div>
          <div class="cardio" id="cardio-scrap">
            <span class="cardio-label">CARDIO</span>
            <div class="cardio-bar"><i id="cardio-scrap-fill"></i></div>
            <b class="cardio-badge" id="cardio-scrap-badge"></b>
          </div>
        </div>
      </div>
      <div class="clock-wrap">
        <div class="clock"><span id="round-label">ROUND 1</span><b id="clock">1:30</b></div>
        <button class="pause-btn" id="pause-btn" type="button" aria-label="Pause">II</button>
      </div>
      <div class="hud-card right">
        <div class="hud-copy">
          <div class="hud-name">${r.short}</div>
          <div class="hud-sub">${r.title.toUpperCase()}</div>
          <div class="bar"><i id="hp-rival"></i></div>
          <div class="cardio right" id="cardio-rival">
            <span class="cardio-label">CARDIO</span>
            <div class="cardio-bar"><i id="cardio-rival-fill"></i></div>
            <b class="cardio-badge" id="cardio-rival-badge"></b>
          </div>
          <div class="pips right" id="kd"></div>
        </div>
        <img class="hud-face rival-face" src="${portraitSrc(r.id)}" alt="" />
      </div>
    </div>
    <div class="ko-wrap">
      <div class="ko-label">COMBO SUPER</div>
      <div class="combo-streak" id="combo-streak"></div>
      <div class="ko-meter" id="ko-meter"><i id="ko-fill"></i><b id="ko-max">MAX</b></div>
      <div class="ko-state" id="ko-state">LAND HITS TO FILL</div>
    </div>
    <div class="hint">W/↑ Head · S/↓ Body · A/D Dodge · J/K Punch · Space Super · Esc Pause</div>
    <div class="pad-dock">
      <div class="dpad" id="dpad" role="group" aria-label="D-pad">
        <div class="dpad-arm up"><b>▲</b><small>HEAD</small></div>
        <div class="dpad-arm left"><b>◀</b></div>
        <div class="dpad-hub"></div>
        <div class="dpad-arm right"><b>▶</b></div>
        <div class="dpad-arm down"><b>▼</b><small>BODY</small></div>
      </div>
      <div class="arcade">
        <button class="super" id="ko-btn" type="button"><i class="super-fill" id="ko-fill-btn"></i><span class="super-word">SUPER</span><small class="super-pct" id="ko-pct"></small></button>
        <div class="punches">
          <button class="punch" type="button" data-punch="L"><b>L</b><small class="zone">HEAD</small></button>
          <button class="punch" type="button" data-punch="R"><b>R</b><small class="zone">HEAD</small></button>
        </div>
      </div>
    </div>
    <div class="pause-layer ${uiPaused ? "open" : ""}" role="dialog" aria-label="Paused">
      <div class="pause-card">
        <h2>PAUSED</h2>
        <button class="btn hot" data-resume>RESUME</button>
        <div class="pause-audio">
          <button class="btn teal" data-toggle-sfx>${save.muteSfx ? "SOUND OFF" : "SOUND ON"}</button>
          <button class="btn teal" data-toggle-music>${save.muteMusic ? "MUSIC OFF" : "MUSIC ON"}</button>
        </div>
        <button class="btn ghost" data-go="settings-pause">SETTINGS</button>
        <button class="btn ghost" data-quit-fight>QUIT TO CIRCUITS</button>
      </div>
    </div>
  </div>`;
}

function shopHtml(corner: boolean): string {
  const tabs = `<div class="tabs">
    <button class="btn ${shopTab === "supps" ? "hot" : "ghost"}" data-tab="supps">SUPPS</button>
    <button class="btn ${shopTab === "train" ? "hot" : "ghost"}" data-tab="train">TRAIN</button>
    <button class="btn ${shopTab === "gear" ? "hot" : "ghost"}" data-tab="gear">GEAR</button>
  </div>`;
  let body = "";
  if (shopTab === "supps") {
    body = SUPPLEMENTS.filter((s) => (corner ? s.corner : true))
      .map((s) => `<div class="shop-item"><div><h3>${s.name}</h3><p>${s.blurb} · $${s.cost}</p></div>
        <button class="btn" data-supp="${s.id}" ${save.cash < s.cost || (!s.corner && pendingSupps.length >= 2) ? "disabled" : ""}>BUY</button></div>`)
      .join("");
    body += `<p class="muted">Active this bout: ${pendingSupps.join(", ") || "none"} (max 2)</p>`;
  } else if (shopTab === "train") {
    body = TRAIN_STATIONS.map((st) => {
      const tier = save.training[st.key];
      const cost = tier >= 5 ? 0 : TRAIN_COST[tier]!;
      const pips = Array.from({ length: 5 }, (_, i) => `<i class="${i < tier ? "on" : ""}"></i>`).join("");
      return `<div class="shop-item"><div><h3>${st.name}</h3><p>${st.blurb}</p><div class="train-pips">${pips}</div></div>
        <button class="btn" data-train="${st.key}" ${tier >= 5 || save.cash < cost ? "disabled" : ""}>${tier >= 5 ? "MAX" : `$${cost}`}</button></div>`;
    }).join("");
  } else {
    const slots: GearSlot[] = ["gloves", "boots", "attire", "wraps"];
    body = `<div class="scrap-preview">
      <img src="${scrapSrc("scrap_guard")}" alt="Scrap gear preview" />
    </div>
    <div class="slot-row">
      ${slots.map((slot) => `<button class="btn ${gearSlot === slot ? "hot" : "ghost"}" data-slot="${slot}">${slot.toUpperCase()}</button>`).join("")}
    </div>`;
    body += GEAR.filter((g) => g.slot === gearSlot)
      .map((g) => {
        const open = unlockedGear(save, g);
        const owned = save.owned.includes(g.id);
        const eq = save.equipped[gearSlot] === g.id;
        const label = !open ? `Bout ${g.unlockBout}` : eq ? "ON" : owned ? "EQUIP" : g.cost === 0 ? "CLAIM" : `$${g.cost}`;
        return `<div class="shop-item"><div><h3>${g.name}</h3><p>${g.perk}</p></div>
          <button class="btn ${eq ? "teal" : ""}" data-gear="${g.id}" ${!open || (!owned && save.cash < g.cost) ? "disabled" : ""}>${label}</button></div>`;
      })
      .join("");
  }
  const back = corner
    ? `<button class="btn hot xl" data-next-round>NEXT ROUND</button>`
    : shopFrom === "vs"
      ? `<button class="btn hot" data-go="vs">BACK TO VS</button>`
      : `<button class="btn ghost icon" data-go="title" aria-label="Back">←</button>`;
  return `<div class="shell shop overlay-ui">
    <div class="topbar">
      ${corner ? `<h1 class="page-title grow">CORNER</h1>` : `${back}<h1 class="page-title grow">GYM SHOP</h1>`}
      <span class="cash">$${save.cash}</span>
    </div>
    <div class="screen-body">
      ${tabs}${body}
    </div>
    ${corner ? `<div class="screen-foot">${back}</div>` : ""}
  </div>`;
}

function resultHtml(): string {
  const r = lastResult;
  const rival = rivalByBout(selectedBout);
  const nextBout = r?.won && selectedBout < 20 ? selectedBout + 1 : 0;
  const canNext = nextBout > 0 && (nextBout <= save.unlockedBout || (save.practice && save.cleared[nextBout - 1]));
  return `<div class="shell result">
    <div class="screen-body">
      <div class="result-card">
        <div>
          <h1 class="brand">${r?.won ? "WINNER!" : "DOWN FOR NOW"}</h1>
          <p class="tag">${rival.name} · ${r?.won ? "SCRAP TAKES IT" : "GET BACK UP"}</p>
          <p class="cash">PURSE +$${r?.cash ?? 0} · TOTAL $${save.cash}</p>
        </div>
        <img src="${fighterSrc(rival.id)}" alt="${rival.name}" />
        <div class="result-actions">
          ${canNext ? `<button class="btn hot xl" data-bout="${nextBout}">NEXT BOUT</button>` : `<button class="btn hot xl" data-go="circuits">CIRCUITS</button>`}
          <button class="btn" data-bout="${selectedBout}">REMATCH</button>
          <button class="btn teal" data-go="shop">SHOP</button>
          ${canNext ? `<button class="btn ghost" data-go="circuits">CIRCUITS</button>` : ""}
        </div>
      </div>
    </div>
  </div>`;
}

function codexHtml(): string {
  const cards = RIVALS.map((r) => {
    return `<article class="codex-card">
      <img src="${portraitSrc(r.id)}" alt="${r.name}" />
      <div>
        <h2>BOUT ${r.bout} · ${r.name}</h2>
        <p>${r.title}</p>
        <p><b>Tell:</b> ${r.tellCue}</p>
        <details>
          <summary>More</summary>
          <p><b>Gimmick:</b> ${r.gimmick}</p>
          <p><b>KO Super:</b> ${r.superMoment}</p>
          <p><b>Talk:</b> ${r.trash[0]}</p>
        </details>
      </div>
    </article>`;
  }).join("");
  return `<div class="shell codex">
    <div class="topbar">
      <button class="btn ghost icon" data-go="title" aria-label="Back">←</button>
      <h1 class="page-title grow">ROSTER CODEX</h1>
    </div>
    <div class="screen-body"><div class="codex-grid">${cards}</div></div>
  </div>`;
}

function settingsHtml(): string {
  const back = settingsFrom === "pause" ? "fight" : "title";
  return `<div class="shell settings">
    <div class="topbar">
      <button class="btn ghost icon" data-settings-back="${back}" aria-label="Back">←</button>
      <h1 class="page-title grow">SETTINGS</h1>
    </div>
    <div class="screen-body">
      <div class="settings-list">
        <label class="toggle"><span>Mute Sound</span><input type="checkbox" data-mute="sfx" ${save.muteSfx ? "checked" : ""}/></label>
        <label class="toggle"><span>Mute Music</span><input type="checkbox" data-mute="music" ${save.muteMusic ? "checked" : ""}/></label>
        <label class="toggle"><span>Practice / Spar rematch</span><input type="checkbox" data-practice ${save.practice ? "checked" : ""}/></label>
      </div>
      <h2 class="page-title" style="margin:16px 0 8px;font-size:28px">CONTROLS</h2>
      ${controlsBody()}
    </div>
  </div>`;
}

function controlsHtml(): string {
  return `<div class="shell menu">
    <div class="topbar">
      <button class="btn ghost icon" data-go="title" aria-label="Back">←</button>
      <h1 class="page-title grow">CONTROLS</h1>
    </div>
    <div class="screen-body">${controlsBody()}</div>
  </div>`;
}

function controlsBody(): string {
  return `<div class="control-grid">
    <article class="control-card"><h3>PHONE</h3><p>D-pad Left/Right dodge, Up blocks head, Down blocks body. Hold Down + L/R for a body blow. SUPER when the combo meter is full. Pause sits under the round timer.</p></article>
    <article class="control-card"><h3>PC</h3><p>W/↑ Block Head · S/↓ Block Body · A/D or ←/→ Dodge · J/K Punch · Space Super · Esc Pause. Hold Down + J/K for a body blow.</p></article>
    <article class="control-card"><h3>GAMEPAD</h3><p>D-pad / stick, Up head guard, Down body guard, X/B punch, RB/Y Super, Start pause.</p></article>
  </div>`;
}

function bind(): void {
  app.querySelectorAll<HTMLElement>("[data-go]").forEach((el) => {
    el.addEventListener("click", () => {
      tap();
      const dest = el.dataset.go;
      if (dest === "shop-pre") {
        shopFrom = "vs";
        go("shop");
      } else if (dest === "shop") {
        shopFrom = "hub";
        fight = null;
        go("shop");
      } else if (dest === "settings-pause") {
        settingsFrom = "pause";
        go("settings");
      } else go(dest as Screen);
    });
  });
  app.querySelector("[data-fight-now]")?.addEventListener("click", () => {
    tap();
    startBout(Math.min(20, save.unlockedBout), save.practice && save.cleared[save.unlockedBout - 1] === true);
  });
  app.querySelectorAll<HTMLButtonElement>("[data-bout]").forEach((el) => {
    el.addEventListener("click", () => {
      tap();
      const b = Number(el.dataset.bout);
      startBout(b, save.practice && save.cleared[b - 1] === true);
    });
  });
  app.querySelector("[data-fight]")?.addEventListener("click", () => {
    tap();
    void launchFight();
  });
  app.querySelectorAll<HTMLInputElement>("[data-mute]").forEach((el) => {
    el.addEventListener("change", () => {
      if (el.dataset.mute === "sfx") save.muteSfx = el.checked;
      else save.muteMusic = el.checked;
      persist();
    });
  });
  app.querySelector<HTMLInputElement>("[data-practice]")?.addEventListener("change", (e) => {
    save.practice = (e.target as HTMLInputElement).checked;
    persist();
  });
  app.querySelector("[data-settings-back]")?.addEventListener("click", () => {
    tap();
    const dest = (app.querySelector("[data-settings-back]") as HTMLElement).dataset.settingsBack;
    if (dest === "fight" && fight) {
      uiPaused = true;
      go("fight");
    } else go("title");
  });
  app.querySelectorAll<HTMLButtonElement>("[data-tab]").forEach((el) => {
    el.addEventListener("click", () => {
      tap();
      shopTab = el.dataset.tab as typeof shopTab;
      render();
    });
  });
  app.querySelectorAll<HTMLButtonElement>("[data-slot]").forEach((el) => {
    el.addEventListener("click", () => {
      tap();
      gearSlot = el.dataset.slot as GearSlot;
      render();
    });
  });
  app.querySelectorAll<HTMLButtonElement>("[data-supp]").forEach((el) => {
    el.addEventListener("click", () => buySupp(el.dataset.supp!));
  });
  app.querySelectorAll<HTMLButtonElement>("[data-train]").forEach((el) => {
    el.addEventListener("click", () => buyTrain(el.dataset.train as TrainKey));
  });
  app.querySelectorAll<HTMLButtonElement>("[data-gear]").forEach((el) => {
    el.addEventListener("click", () => buyOrEquip(el.dataset.gear!));
  });
  app.querySelector("[data-next-round]")?.addEventListener("click", () => {
    if (!fight) return;
    tap();
    startRound(fight, save);
    go("fight");
    audio.bell();
  });
  if (screen === "fight") {
    input.onDpad = (dir) => {
      const pad = app.querySelector("#dpad");
      pad?.classList.remove("up", "down", "left", "right");
      if (dir) pad?.classList.add(dir);
      const zone = dir === "down" ? "BODY" : "HEAD";
      app.querySelectorAll(".punch .zone").forEach((el) => {
        el.textContent = zone;
      });
    };
    input.bindFightControls(app);
    app.querySelector("#dpad")?.addEventListener("pointerdown", () => audio.unlock());
    app.querySelector("#ko-btn")?.addEventListener("pointerdown", () => {
      audio.unlock();
      buzz(10);
    });
    app.querySelectorAll("[data-punch]").forEach((el) => {
      el.addEventListener("pointerdown", () => {
        audio.unlock();
        buzz(8);
      });
    });
    app.querySelector("#pause-btn")?.addEventListener("click", () => {
      tap();
      setUiPaused(true);
    });
    app.querySelector("[data-resume]")?.addEventListener("click", () => {
      tap();
      setUiPaused(false);
    });
    app.querySelector("[data-toggle-sfx]")?.addEventListener("click", () => {
      save.muteSfx = !save.muteSfx;
      persist();
      tap();
      const btn = app.querySelector("[data-toggle-sfx]");
      if (btn) btn.textContent = save.muteSfx ? "SOUND OFF" : "SOUND ON";
    });
    app.querySelector("[data-toggle-music]")?.addEventListener("click", () => {
      save.muteMusic = !save.muteMusic;
      persist();
      tap();
      const btn = app.querySelector("[data-toggle-music]");
      if (btn) btn.textContent = save.muteMusic ? "MUSIC OFF" : "MUSIC ON";
    });
    app.querySelector("[data-quit-fight]")?.addEventListener("click", () => {
      tap();
      audio.stopMusic();
      fight = null;
      go("circuits");
    });
  }
}

function startLoop(): void {
  canvas = document.querySelector("#ring");
  if (!canvas || !fight) return;
  ctx = canvas.getContext("2d");
  lastT = performance.now();
  const loop = (now: number) => {
    if (screen !== "fight" || !fight || !canvas || !ctx) return;
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    resize();
    input.beginFrame();
    if (input.consume("pause") && !fightPaused) setUiPaused(!uiPaused);
    if (fightPaused || uiPaused) {
      const dpr = canvasDpr();
      renderFight(ctx, canvas.width / dpr, canvas.height / dpr, fight, save, now / 1000);
      paintHud();
      input.endFrame();
      raf = requestAnimationFrame(loop);
      return;
    }
    if (fight.phase === "intro") {
      introT += dt;
      if (introT > 1.1) beginFight(fight);
    } else {
      const blockHead = input.held.has("block");
      const blockLow = input.held.has("blockLow");
      const block = blockHead || blockLow;
      if (input.consume("dodgeL")) {
        handleAction(fight, save, "dodgeL");
        audio.whoosh();
      }
      if (input.consume("dodgeR")) {
        handleAction(fight, save, "dodgeR");
        audio.whoosh();
      }
      if (input.consume("duck")) {
        handleAction(fight, save, "duck");
        audio.whoosh();
      }
      if (input.consume("jabL")) {
        const jabL = handleAction(fight, save, "jabL");
        if (jabL === "gassed") denyGassedPunch();
        else if (jabL === "ok") audio.thud();
      }
      if (input.consume("jabR")) {
        const jabR = handleAction(fight, save, "jabR");
        if (jabR === "gassed") denyGassedPunch();
        else if (jabR === "ok") audio.thud();
      }
      if (input.consume("body")) {
        const body = handleAction(fight, save, "body");
        if (body === "gassed") denyGassedPunch();
        else if (body === "ok") audio.thud(true);
      }
      if (input.consume("super")) {
        const superResult = handleAction(fight, save, "super");
        if (superResult === "gassed") denyGassedPunch();
        else if (superResult === "ok") audio.ko();
      }
      if (block) handleAction(fight, save, blockLow ? "blockLow" : "block");
      const telling = fight.rivalPose === "tell" && fight.tellFlash > 0.95;
      updateCombat(fight, save, dt, blockHead, blockLow);
      if (telling) audio.tell(fight.rival.bout);
      if (fight.phase === "roundend") {
        shopFrom = "corner";
        shopTab = "supps";
        go("corner");
        audio.bell();
        return;
      }
      if (fight.phase === "boutend") {
        finishFight();
        return;
      }
    }
    const dpr = canvasDpr();
    renderFight(ctx, canvas.width / dpr, canvas.height / dpr, fight, save, now / 1000);
    paintHud();
    input.endFrame();
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
}

function resize(): void {
  if (!canvas) return;
  const dpr = canvasDpr();
  const r = canvas.getBoundingClientRect();
  const w = Math.max(1, Math.floor(r.width * dpr));
  const h = Math.max(1, Math.floor(r.height * dpr));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function paintHud(): void {
  if (!fight) return;
  const hpS = document.querySelector<HTMLElement>("#hp-scrap");
  const hpR = document.querySelector<HTMLElement>("#hp-rival");
  const clock = document.querySelector("#clock");
  const round = document.querySelector("#round-label");
  const ko = document.querySelector<HTMLElement>("#ko-fill");
  const meter = document.querySelector("#ko-meter");
  const btn = document.querySelector("#ko-btn");
  if (hpS) hpS.style.width = `${(fight.scrapHp / fight.scrapMax) * 100}%`;
  if (hpR) hpR.style.width = `${(fight.rivalHp / fight.rivalMax) * 100}%`;
  if (clock) clock.textContent = formatClock(fight.clock);
  if (round) round.textContent = `ROUND ${fight.round}`;
  document.querySelector(".fight-wrap")?.classList.toggle("counting", fight.phase === "count" || fight.phase === "knockdown");
  if (ko) ko.style.width = `${fight.ko}%`;
  meter?.classList.toggle("max", fight.ko >= 100);
  btn?.classList.toggle("ready", fight.ko >= 100);
  const word = btn?.querySelector(".super-word");
  if (word) word.textContent = fight.ko >= 100 ? "SUPER!" : "SUPER";
  const btnFill = document.querySelector<HTMLElement>("#ko-fill-btn");
  if (btnFill) btnFill.style.width = `${fight.ko}%`;
  const pct = document.querySelector("#ko-pct");
  if (pct) pct.textContent = fight.ko >= 100 ? "READY" : `${Math.round(fight.ko)}%`;
  const koState = document.querySelector("#ko-state");
  if (koState) {
    koState.textContent = fight.ko >= 100 ? "SUPER READY!" : fight.combo >= 2 ? `${fight.combo}x COMBO` : "LAND HITS TO FILL";
  }
  const streak = document.querySelector("#combo-streak");
  if (streak) streak.textContent = fight.combo >= 2 ? `${fight.combo}x COMBO!` : fight.combo === 1 ? "1 HIT" : "";
  const zone = input.bodyHeld() ? "BODY" : "HEAD";
  document.querySelectorAll(".punch .zone").forEach((el) => {
    el.textContent = zone;
  });
  paintCardio("scrap", fight.stamina, fight.staminaMax, fight.scrapGassed);
  paintCardio("rival", fight.rivalStamina, fight.rivalStaminaMax, fight.rivalGassed);
  const locked = fight.scrapGassed;
  document.querySelectorAll<HTMLButtonElement>("[data-punch], #ko-btn").forEach((el) => {
    el.classList.toggle("gassed", locked);
    el.setAttribute("aria-disabled", locked ? "true" : "false");
  });
  if (fight.gassedDenyT > 0) {
    document.querySelector(".punches")?.classList.add("deny");
    document.querySelector("#ko-btn")?.classList.add("deny");
  } else {
    document.querySelector(".punches")?.classList.remove("deny");
    document.querySelector("#ko-btn")?.classList.remove("deny");
  }
  const kd = document.querySelector("#kd");
  if (kd) {
    kd.innerHTML = Array.from({ length: 3 }, (_, i) => `<span class="pip ${i < fight!.rivalKd ? "on" : ""}"></span>`).join("");
  }
}

function paintCardio(who: "scrap" | "rival", value: number, max: number, gassed: boolean): void {
  const ratio = cardioRatio(value, max);
  const fill = document.querySelector<HTMLElement>(`#cardio-${who}-fill`);
  const wrap = document.querySelector(`#cardio-${who}`);
  const badge = document.querySelector(`#cardio-${who}-badge`);
  if (fill) fill.style.width = `${ratio * 100}%`;
  wrap?.classList.toggle("low", ratio > 0 && ratio < 0.32);
  wrap?.classList.toggle("gassed", gassed || ratio <= 0);
  if (badge) badge.textContent = gassed ? (who === "scrap" ? "GASSED!" : "TIRED") : ratio < 0.32 ? "TIRED" : "";
}

function denyGassedPunch(): void {
  audio.gassed();
  document.querySelector(".punches")?.classList.add("deny");
  document.querySelector("#ko-btn")?.classList.add("deny");
}

function formatClock(t: number): string {
  const s = Math.max(0, Math.ceil(t));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, "0")}`;
}

input.attach(app);
window.addEventListener("pointerdown", () => audio.unlock(), { once: true });
document.addEventListener("visibilitychange", () => {
  if (document.hidden && screen === "fight" && !fightPaused) setUiPaused(true);
});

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
      curve: () => ReturnType<typeof difficultyCurve>;
    };
  }
}

window.IronRing = {
  save,
  go,
  startBout,
  fight: () => fight,
  giveCash: (n: number) => {
    save.cash += n;
    persist();
    render();
  },
  fillKo: () => {
    if (fight) fight.ko = 100;
  },
  unlockAll: () => {
    save.unlockedBout = 20;
    save.cleared = save.cleared.map(() => true);
    persist();
    render();
  },
  pauseFight: (paused = true) => {
    fightPaused = paused;
  },
  poseFight: (patch) => {
    if (!fight) return null;
    Object.assign(fight, patch);
    fightPaused = true;
    return fight;
  },
  setCardio: (who, value) => {
    if (!fight) return null;
    if (who === "scrap") {
      fight.stamina = Math.max(0, Math.min(fight.staminaMax, Number.isFinite(value) ? value : 0));
      fight.scrapGassed = fight.stamina <= 0;
      fight.scrapCardioLock = 0;
    } else {
      fight.rivalStamina = Math.max(0, Math.min(fight.rivalStaminaMax, value));
      fight.rivalGassed = fight.rivalStamina <= 0;
      fight.rivalCardioLock = 0;
      if (fight.rivalGassed) {
        fight.attack = null;
        fight.rivalPose = "idle";
        fight.tellFlash = 0;
      }
    }
    return fight;
  },
  curve: () => difficultyCurve(),
};

void preloadAllGameplayArt();
render();
if (!save.muteMusic) {
  // music starts after first gesture
}
