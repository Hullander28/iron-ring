import "./style.css";
import { ArcadeAudio } from "./audio";
import { boutArtReady, fighterSrc, portraitSrc, preloadAllGameplayArt, preloadBout, scrapSrc } from "./art";
import { CIRCUITS } from "./data/circuits";
import { RIVALS, rivalByBout } from "./data/roster";
import { GEAR, SUPPLEMENTS, TRAIN_COST, TRAIN_STATIONS, gearById, scrapLook, unlockedGear } from "./data/shop";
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
let pendingSupps: string[] = [];
let fight: CombatState | null = null;
let fightPaused = false;
let lastResult: { won: boolean; cash: number; practice: boolean } | null = null;
let canvas: HTMLCanvasElement | null = null;
let ctx: CanvasRenderingContext2D | null = null;
let raf = 0;
let lastT = 0;
let introT = 0;
let shopFrom: "corner" | "hub" | "vs" = "hub";

function persist(): void {
  writeSave(save);
  audio.setMutes(save.muteSfx, save.muteMusic);
}

function go(next: Screen): void {
  if (screen === "fight" && next !== "fight") input.reset();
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
  audio.ui();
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
  audio.ui();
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
  audio.ui();
  render();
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
  else app.innerHTML = controlsHtml();
  bind();
  if (screen === "fight") startLoop();
}

function titleHtml(): string {
  return `<div class="shell menu title-screen">
    <h1 class="brand">IRON RING</h1>
    <p class="tag">SCRAP THE UNDERDOG · 20 BOUTS · 4 CIRCUITS</p>
    <p class="cash">RING CASH $${save.cash}</p>
    <div class="row">
      <button class="btn hot" data-go="circuits">ENTER THE RING</button>
      <button class="btn teal" data-go="shop">GYM SHOP</button>
      <button class="btn" data-go="codex">ROSTER CODEX</button>
      <button class="btn ghost" data-go="controls">CONTROLS</button>
    </div>
    <div class="title-art"><img class="hero-art" src="./art/00_style_reference.jpg" alt="Iron Ring gameplay look" /></div>
    <div class="title-art"><img class="sheet" src="./art/01_scrap.jpg" alt="Scrap character sheet" /></div>
    <div class="row">
      <label class="toggle"><input type="checkbox" data-mute="sfx" ${save.muteSfx ? "checked" : ""}/> Mute Sound</label>
      <label class="toggle"><input type="checkbox" data-mute="music" ${save.muteMusic ? "checked" : ""}/> Mute Music</label>
      <label class="toggle"><input type="checkbox" data-practice ${save.practice ? "checked" : ""}/> Practice / Spar rematch</label>
    </div>
  </div>`;
}

function circuitsHtml(): string {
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
      <img class="poster" src="${c.poster}" alt="${c.name} lineup" />
      <h2 style="font-family:Bangers,Impact,sans-serif;color:${c.accent};margin:8px 0 0">CIRCUIT ${c.id}: ${c.name.toUpperCase()}</h2>
      <p class="tag">${c.subtitle}</p>
      <div class="bout-row">${bouts}</div>
    </article>`;
  }).join("");
  return `<div class="shell menu">
    <div class="row"><button class="btn ghost" data-go="title">BACK</button><span class="cash">$${save.cash}</span></div>
    <h1 class="brand" style="font-size:48px">CIRCUIT SELECT</h1>
    <div class="circuit-grid">${cards}</div>
  </div>`;
}

function vsHtml(): string {
  const r = rivalByBout(selectedBout);
  const ready = boutArtReady(r.circuit, r.id);
  return `<div class="shell vs">
    <div class="vs-fighter">
      <img class="vs-portrait" src="${portraitSrc("scrap")}" alt="Scrap"/>
      <img class="vs-sprite" src="${scrapSrc("scrap_guard")}" alt="Scrap stance"/>
      <h2>SCRAP</h2>
      <p>THE UNDERDOG</p>
    </div>
    <div class="vs-mid">
      <h2>VS</h2>
      <p>BOUT ${r.bout}</p>
      <p>${r.title}</p>
      <p>${pendingSupps.length ? `Boosts: ${pendingSupps.join(", ")}` : "No supplements"}</p>
      <div class="row">
        <button class="btn teal" data-go="shop-pre">CORNER SHOP</button>
        <button class="btn hot" data-fight>${ready ? "FIGHT!" : "LOADING..."}</button>
        <button class="btn ghost" data-go="circuits">BACK</button>
      </div>
    </div>
    <div class="vs-fighter">
      <img class="vs-portrait" src="${portraitSrc(r.id)}" alt="${r.name}"/>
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
      <div class="clock"><span id="round-label">ROUND 1</span><b id="clock">1:30</b><span>CHAMPIONSHIP BOUT</span></div>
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
    <div class="hint">W/↑ Block Head · S/↓ Block Body<br/>A/D or ←/→ Dodge · J/K Punch · Space Super</div>
    <div class="pad-dock">
      <div class="dpad" id="dpad" role="group" aria-label="D-pad">
        <div class="dpad-arm up"><b>▲</b><small>HEAD</small></div>
        <div class="dpad-arm left"><b>◀</b></div>
        <div class="dpad-hub"></div>
        <div class="dpad-arm right"><b>▶</b></div>
        <div class="dpad-arm down"><b>▼</b><small>BODY</small></div>
      </div>
      <div class="arcade">
        <button class="super" id="ko-btn" type="button">SUPER</button>
        <div class="punches">
          <button class="punch" type="button" data-punch="L"><b>L</b><small class="zone">HEAD</small></button>
          <button class="punch" type="button" data-punch="R"><b>R</b><small class="zone">HEAD</small></button>
        </div>
      </div>
    </div>
  </div>`;
}

function shopHtml(corner: boolean): string {
  const tabs = `<div class="tabs">
    <button class="btn ${shopTab === "supps" ? "hot" : "ghost"}" data-tab="supps">SUPPLEMENTS</button>
    <button class="btn ${shopTab === "train" ? "hot" : "ghost"}" data-tab="train">TRAINING</button>
    <button class="btn ${shopTab === "gear" ? "hot" : "ghost"}" data-tab="gear">ATTIRE & GEAR</button>
  </div>`;
  let body = "";
  if (shopTab === "supps") {
    body = SUPPLEMENTS.filter((s) => (corner ? s.corner : true))
      .map((s) => `<div class="shop-item"><div><h3>${s.name}</h3><p>${s.blurb} · $${s.cost}${s.corner ? " · CORNER" : ""}</p></div>
        <button class="btn" data-supp="${s.id}" ${save.cash < s.cost || (!s.corner && pendingSupps.length >= 2) ? "disabled" : ""}>BUY</button></div>`)
      .join("");
    body += `<p>Active this bout: ${pendingSupps.join(", ") || "none"} (max 2)</p>`;
  } else if (shopTab === "train") {
    body = TRAIN_STATIONS.map((st) => {
      const tier = save.training[st.key];
      const cost = tier >= 5 ? 0 : TRAIN_COST[tier]!;
      return `<div class="shop-item"><div><h3>${st.name} · T${tier}/5</h3><p>${st.blurb}</p></div>
        <button class="btn" data-train="${st.key}" ${tier >= 5 || save.cash < cost ? "disabled" : ""}>${tier >= 5 ? "MAX" : `$${cost}`}</button></div>`;
    }).join("");
  } else {
    const look = scrapLook(save);
    const slots: GearSlot[] = ["gloves", "boots", "attire", "wraps"];
    body = `<div class="scrap-preview" style="--glove:${look.gloves};--tank:${look.tank};--bandana:${look.bandana};--boots:${look.boots}">
      <img src="${scrapSrc("scrap_guard")}" alt="Scrap gear preview" />
      <div class="gear-emblem" title="Equipped gear"></div>
      <div class="gear-chips">
        <span style="background:${look.gloves}">GLOVES</span>
        <span style="background:${look.boots}">BOOTS</span>
        <span style="background:${look.tank}">ATTIRE</span>
        <span style="background:${look.wraps};color:#1a1210">WRAPS</span>
      </div>
    </div>`;
    body += slots
      .map((slot) => {
        const items = GEAR.filter((g) => g.slot === slot)
          .map((g) => {
            const open = unlockedGear(save, g);
            const owned = save.owned.includes(g.id);
            const eq = save.equipped[slot] === g.id;
            const label = !open ? `Beat Bout ${g.unlockBout}` : eq ? "EQUIPPED" : owned ? "EQUIP" : g.cost === 0 ? "CLAIM" : `$${g.cost}`;
            return `<div class="shop-item"><div><h3>${g.name}</h3><p>${g.perk}</p></div>
              <button class="btn ${eq ? "teal" : ""}" data-gear="${g.id}" ${!open || (!owned && save.cash < g.cost) ? "disabled" : ""}>${label}</button></div>`;
          })
          .join("");
        return `<h2 style="font-family:Bangers,Impact,sans-serif;color:#1ec8c0">${slot.toUpperCase()}</h2>${items}`;
      })
      .join("");
  }
  const back = corner
    ? `<button class="btn hot" data-next-round>NEXT ROUND</button>`
    : shopFrom === "vs"
      ? `<button class="btn hot" data-go="vs">BACK TO VS</button>`
      : `<button class="btn ghost" data-go="title">BACK</button>`;
  return `<div class="shell shop overlay-ui">
    <div class="row">${back}<span class="cash">RING CASH $${save.cash}</span></div>
    <h1 class="brand" style="font-size:42px">${corner ? "CORNER BREAK" : "GYM & CORNER SHOP"}</h1>
    ${tabs}${body}
  </div>`;
}

function resultHtml(): string {
  const r = lastResult;
  const rival = rivalByBout(selectedBout);
  return `<div class="shell result">
    <h1 class="brand">${r?.won ? "WINNER!" : "DOWN FOR NOW"}</h1>
    <p class="tag">${rival.name} · ${r?.won ? "SCRAP TAKES IT" : "GET BACK UP"}</p>
    <p class="cash">PURSE +$${r?.cash ?? 0} · TOTAL $${save.cash}</p>
    <img class="sheet sprite-sheet" src="${fighterSrc(rival.id)}" alt="${rival.name}" />
    <div class="row">
      <button class="btn teal" data-go="shop">SHOP</button>
      <button class="btn" data-bout="${selectedBout}">REMATCH</button>
      <button class="btn hot" data-go="circuits">CIRCUITS</button>
    </div>
  </div>`;
}

function codexHtml(): string {
  const cards = RIVALS.map((r) => {
    return `<article class="codex-card">
      <img src="${portraitSrc(r.id)}" alt="${r.name}" />
      <h2 style="font-family:Bangers,Impact,sans-serif;color:#ffd24a">BOUT ${r.bout} · ${r.name}</h2>
      <p>${r.title}</p>
      <p><b>Tell:</b> ${r.tellCue} (${(r.tellMs / 1000).toFixed(2)}s)</p>
      <p><b>Gimmick:</b> ${r.gimmick}</p>
      <p><b>KO Super:</b> ${r.superMoment}</p>
      <p><b>Talk:</b> ${r.trash[0]}</p>
    </article>`;
  }).join("");
  return `<div class="shell codex">
    <div class="row"><button class="btn ghost" data-go="title">BACK</button></div>
    <h1 class="brand" style="font-size:48px">ROSTER CODEX</h1>
    <img class="sheet sprite-sheet" src="${scrapSrc("scrap_guard")}" alt="Scrap" />
    <div class="codex-grid">${cards}</div>
    <img class="poster" src="./art/circuit_1_lineup.jpg" alt="Circuit 1" />
    <img class="poster" src="./art/circuit_2_lineup.jpg" alt="Circuit 2" />
    <img class="poster" src="./art/circuit_3_lineup.jpg" alt="Circuit 3" />
    <img class="poster" src="./art/circuit_4_lineup.jpg" alt="Circuit 4" />
  </div>`;
}

function controlsHtml(): string {
  return `<div class="shell menu">
    <button class="btn ghost" data-go="title">BACK</button>
    <h1 class="brand" style="font-size:48px">CONTROLS</h1>
    <p>Phone: D-pad Left/Right dodge, Up blocks head, Down blocks body. Hold Down + L/R for a body blow. SUPER when the combo meter is full.</p>
    <p>PC: W/↑ Block Head · S/↓ Block Body · A/D or ←/→ Dodge · J/K Punch · Space Super. Hold Down + J/K for a body blow.</p>
    <p>Gamepad: D-pad / stick, Up head guard, Down body guard, X/B punch, RB/Y Super.</p>
    <img class="hero-art" src="./art/00_style_reference.jpg" alt="Style reference" />
  </div>`;
}

function bind(): void {
  app.querySelectorAll<HTMLElement>("[data-go]").forEach((el) => {
    el.addEventListener("click", () => {
      audio.unlock();
      audio.ui();
      const dest = el.dataset.go;
      if (dest === "shop-pre") {
        shopFrom = "vs";
        go("shop");
      } else if (dest === "shop") {
        shopFrom = "hub";
        fight = null;
        go("shop");
      } else go(dest as Screen);
    });
  });
  app.querySelectorAll<HTMLButtonElement>("[data-bout]").forEach((el) => {
    el.addEventListener("click", () => {
      audio.unlock();
      const b = Number(el.dataset.bout);
      startBout(b, save.practice && save.cleared[b - 1] === true);
    });
  });
  app.querySelector("[data-fight]")?.addEventListener("click", () => {
    audio.unlock();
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
  app.querySelectorAll<HTMLButtonElement>("[data-tab]").forEach((el) => {
    el.addEventListener("click", () => {
      shopTab = el.dataset.tab as typeof shopTab;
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
    app.querySelector("#ko-btn")?.addEventListener("pointerdown", () => audio.unlock());
    app.querySelectorAll("[data-punch]").forEach((el) => {
      el.addEventListener("pointerdown", () => audio.unlock());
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
    if (fightPaused) {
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
  if (ko) ko.style.width = `${fight.ko}%`;
  meter?.classList.toggle("max", fight.ko >= 100);
  btn?.classList.toggle("ready", fight.ko >= 100);
  if (btn) btn.textContent = fight.ko >= 100 ? "SUPER!" : "SUPER";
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
