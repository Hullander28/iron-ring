import { expect, test, type Page } from "@playwright/test";

type FightSnap = {
  phase: string;
  pose: string;
  swing: { kind: string; resolved: boolean } | null;
  stam: number;
  gassed: boolean;
  hp: number;
  rivalHp: number;
  ko: number;
  combo: number;
  kd: number;
  rivalKd: number;
  clock: number;
  round: number;
};

async function snap(page: Page): Promise<FightSnap> {
  return page.evaluate(() => {
    const f = window.IronRing.fight();
    if (!f) throw new Error("no fight");
    return {
      phase: f.phase,
      pose: f.scrapPose,
      swing: f.scrapSwing,
      stam: f.stamina,
      gassed: f.scrapGassed,
      hp: f.scrapHp,
      rivalHp: f.rivalHp,
      ko: f.ko,
      combo: f.combo,
      kd: f.scrapKd,
      rivalKd: f.rivalKd,
      clock: f.clock,
      round: f.round,
    };
  });
}

async function enterFight(page: Page): Promise<void> {
  await page.goto("/");
  await page.getByRole("button", { name: "ENTER THE RING" }).click();
  await page.waitForFunction(() => {
    const b = document.querySelector<HTMLButtonElement>("[data-fight]");
    return !!b && !b.disabled && (b.textContent || "").includes("FIGHT");
  });
  await page.locator("[data-fight]").click();
  await page.waitForSelector("#ring");
  await page.waitForFunction(() => window.IronRing?.fight()?.phase === "fight");
}

async function openCircuits(page: Page): Promise<void> {
  await page.getByRole("button", { name: "CIRCUITS" }).click();
  await page.waitForSelector(".bout-btn[data-bout='1']");
}

async function assertOnScreen(page: Page, selector: string): Promise<void> {
  const loc = page.locator(selector);
  await expect(loc).toBeVisible();
  const box = await loc.boundingBox();
  expect(box, selector).toBeTruthy();
  const view = page.viewportSize()!;
  expect(box!.x).toBeGreaterThanOrEqual(-1);
  expect(box!.y).toBeGreaterThanOrEqual(-1);
  expect(box!.x + box!.width).toBeLessThanOrEqual(view.width + 2);
  expect(box!.y + box!.height).toBeLessThanOrEqual(view.height + 2);
}

async function tapCenter(page: Page, selector: string): Promise<void> {
  const box = await page.locator(selector).boundingBox();
  if (!box) throw new Error(`missing ${selector}`);
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  if (test.info().project.use.hasTouch) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

async function punch(page: Page, side: "L" | "R"): Promise<void> {
  const btn = page.locator(`[data-punch='${side}']`);
  if (await btn.isVisible()) {
    await tapCenter(page, `[data-punch='${side}']`);
    return;
  }
  await page.keyboard.press(side === "L" ? "j" : "k");
}

test.describe("Iron Ring end-to-end", () => {
  test("boots a bout with no console errors and visible controls", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("requestfailed", (req) => errors.push(`requestfailed ${req.url()}`));

    await enterFight(page);
    await expect(page.locator("#ring")).toBeVisible();
    await expect(page.locator("#hp-scrap")).toBeVisible();

    if (test.info().project.use.hasTouch) {
      await expect(page.locator("#dpad")).toBeVisible();
      await expect(page.locator("[data-punch='L']")).toBeVisible();
      await expect(page.locator("[data-punch='R']")).toBeVisible();
      await expect(page.locator("#ko-btn")).toBeVisible();
      const layout = await page.evaluate(() => {
        const ids = ["#dpad", "[data-punch='L']", "[data-punch='R']", "#ko-btn"];
        return ids.map((sel) => {
          const r = document.querySelector(sel)!.getBoundingClientRect();
          return { sel, top: r.top, bottom: r.bottom, left: r.left, right: r.right, h: innerHeight, w: innerWidth };
        });
      });
      for (const box of layout) {
        expect(box.top).toBeGreaterThanOrEqual(0);
        expect(box.left).toBeGreaterThanOrEqual(0);
        expect(box.bottom).toBeLessThanOrEqual(box.h + 1);
        expect(box.right).toBeLessThanOrEqual(box.w + 1);
      }
    }

    expect(errors, errors.join("\n")).toEqual([]);
  });

  test("L/R punches keep working after dodge, block, and rapid taps", async ({ page }) => {
    await enterFight(page);
    await page.evaluate(() => {
      const f = window.IronRing.fight()!;
      f.idleT = 99;
      f.attack = null;
    });

    await punch(page, "L");
    await page.waitForTimeout(40);
    let s = await snap(page);
    expect(s.pose === "punchL" || s.swing?.kind === "jabL").toBeTruthy();

    if (test.info().project.use.hasTouch) {
      const dpad = await page.locator("#dpad").boundingBox();
      await page.touchscreen.tap(dpad!.x + 16, dpad!.y + dpad!.height / 2);
    } else {
      await page.keyboard.press("a");
    }
    await page.waitForTimeout(700);
    await punch(page, "R");
    await page.waitForTimeout(80);
    s = await snap(page);
    expect(s.swing?.kind === "jabR" || s.pose === "punchR").toBeTruthy();

    await page.waitForTimeout(400);
    for (let i = 0; i < 6; i++) {
      await punch(page, i % 2 ? "R" : "L");
      await page.waitForTimeout(90);
    }
    await page.waitForTimeout(400);
    s = await snap(page);
    expect(s.gassed || s.swing !== null || s.pose.startsWith("punch") || s.pose === "guard").toBeTruthy();
    expect(s.swing && !s.swing.resolved && !s.pose.startsWith("punch") && s.pose !== "body" && s.pose !== "super").toBeFalsy();
  });

  test("gassed lockout recovers and Super does not disable later punches", async ({ page }) => {
    await enterFight(page);
    await page.evaluate(() => {
      window.IronRing.setCardio("scrap", 0);
      const f = window.IronRing.fight()!;
      f.idleT = 99;
    });
    await punch(page, "L");
    await page.waitForTimeout(80);
    let s = await snap(page);
    expect(s.gassed).toBeTruthy();

    await page.evaluate(() => window.IronRing.setCardio("scrap", 40));
    await page.waitForTimeout(50);
    await punch(page, "R");
    await page.waitForTimeout(100);
    s = await snap(page);
    expect(s.pose === "punchR" || s.swing?.kind === "jabR").toBeTruthy();

    await page.waitForTimeout(500);
    await page.evaluate(() => {
      window.IronRing.fillKo();
      const f = window.IronRing.fight()!;
      f.rivalHp = 90;
      f.idleT = 99;
    });
    if (await page.locator("#ko-btn").isVisible()) await tapCenter(page, "#ko-btn");
    else await page.keyboard.press("Space");
    await page.waitForTimeout(900);
    s = await snap(page);
    if (s.phase === "fight") {
      await punch(page, "L");
      await page.waitForTimeout(80);
      s = await snap(page);
      expect(s.pose === "punchL" || s.swing?.kind === "jabL" || s.phase !== "fight").toBeTruthy();
    }
  });

  test("knockdown get-up restores punches", async ({ page }) => {
    await enterFight(page);
    await page.evaluate(() => {
      const f = window.IronRing.fight()!;
      f.scrapHp = 1;
      f.rivalPose = "attack";
      f.attack = { id: "t", name: "t", kind: "jab", side: "left", height: "high", damage: 30 };
      f.attackT = 0.35;
      f.rivalResolved = false;
      f.rivalPoseT = 0.31;
      f.hitsLeft = 1;
    });
    await page.waitForFunction(() => {
      const f = window.IronRing.fight();
      return !!f && (f.phase === "knockdown" || f.phase === "count" || f.scrapKd >= 1);
    });
    await page.waitForFunction(() => window.IronRing.fight()?.phase === "fight", undefined, { timeout: 12_000 });
    await page.waitForTimeout(1000);
    await punch(page, "L");
    await page.waitForTimeout(80);
    const s = await snap(page);
    expect(s.phase).toBe("fight");
    expect(s.pose === "punchL" || s.swing?.kind === "jabL").toBeTruthy();
  });

  test("knockdowns keep fighter scale and restore standing size", async ({ page }) => {
    test.setTimeout(180_000);
    const views = [
      { name: "portrait", width: 390, height: 844 },
      { name: "landscape", width: 844, height: 390 },
      { name: "desktop", width: 1280, height: 800 },
    ];

    await page.goto("/");
    await page.evaluate(() => window.IronRing.unlockAll());

    for (const bout of [1, 6, 8, 10]) {
      await openCircuits(page);
      await page.locator(`.bout-btn[data-bout='${bout}']`).click();
      await page.waitForFunction(() => {
        const b = document.querySelector<HTMLButtonElement>("[data-fight]");
        return !!b && !b.disabled && (b.textContent || "").includes("FIGHT");
      });
      await page.locator("[data-fight]").click();
      await page.waitForSelector("#ring");
      await page.waitForFunction(() => window.IronRing?.fight()?.phase === "fight");
      await page.evaluate(() => window.IronRing.pauseFight(true));
      await installFighterDrawProbe(page);

      for (const view of views) {
        await page.setViewportSize({ width: view.width, height: view.height });
        await page.waitForTimeout(80);
        const guard = await sampleFighterDraws(page, {
          phase: "fight",
          scrapPose: "guard",
          scrapPoseT: 1.2,
          rivalPose: "guard",
          rivalPoseT: 1.2,
          attack: null,
          idleT: 99,
          round: 1,
          scrapKd: 0,
          rivalKd: 0,
        });
        expect(guard.scrap, `${view.name} bout ${bout} scrap guard`).toBeTruthy();
        expect(guard.rival, `${view.name} bout ${bout} rival guard`).toBeTruthy();

        const poses: Array<[string, Record<string, unknown>, "scrap" | "rival" | "both"]> = [
          ["rival fall", { phase: "count", kdWho: "rival", rivalPose: "knockdown", rivalPoseT: 0.2, scrapPose: "guard", count: 1, countT: 0.2, rivalKd: 1 }, "rival"],
          ["rival knee", { phase: "fight", rivalPose: "dazed", rivalPoseT: 0.25, scrapPose: "guard", rivalKd: 1, attack: null }, "rival"],
          ["rival rise", { phase: "fight", rivalPose: "dazed", rivalPoseT: 0.42, scrapPose: "guard", rivalKd: 1, attack: null }, "rival"],
          ["rival pushup", { phase: "fight", rivalPose: "dazed", rivalPoseT: 0.1, scrapPose: "guard", rivalKd: 1, attack: null }, "rival"],
          ["rival flat", { phase: "count", kdWho: "rival", rivalPose: "knockdown", rivalPoseT: 1.1, scrapPose: "guard", count: 3, countT: 0.2, rivalKd: 1 }, "rival"],
          ["scrap fall", { phase: "count", kdWho: "scrap", scrapPose: "knockdown", scrapPoseT: 0.2, rivalPose: "guard", scrapKd: 1, count: 1, countT: 0.2 }, "scrap"],
          ["scrap knee", { phase: "count", kdWho: "scrap", scrapPose: "knockdown", scrapPoseT: 1.2, rivalPose: "guard", scrapKd: 1, count: 6, countT: 0.2 }, "scrap"],
          ["scrap rise", { phase: "fight", scrapPose: "dazed", scrapPoseT: 0.32, rivalPose: "guard", scrapKd: 1, attack: null }, "scrap"],
          ["scrap pushup", { phase: "count", kdWho: "scrap", scrapPose: "knockdown", scrapPoseT: 1.2, rivalPose: "guard", scrapKd: 1, count: 5, countT: 0.2 }, "scrap"],
          ["scrap flat", { phase: "count", kdWho: "scrap", scrapPose: "knockdown", scrapPoseT: 1.1, rivalPose: "guard", count: 3, countT: 0.2, scrapKd: 1 }, "scrap"],
          ["scrap punch", { phase: "fight", scrapPose: "punchL", scrapPoseT: 0.28, rivalPose: "guard", attack: null }, "scrap"],
          ["scrap dodge", { phase: "fight", scrapPose: "dodgeL", scrapPoseT: 0.3, rivalPose: "guard", attack: null }, "scrap"],
          ["scrap block", { phase: "fight", scrapPose: "block", scrapPoseT: 0.3, rivalPose: "guard", attack: null }, "scrap"],
          ["scrap duck", { phase: "fight", scrapPose: "duck", scrapPoseT: 0.3, rivalPose: "guard", attack: null }, "scrap"],
          ["scrap dazed", { phase: "fight", scrapPose: "dazed", scrapPoseT: 1.1, rivalPose: "guard", attack: null }, "scrap"],
          [
            "rival body",
            {
              phase: "fight",
              scrapPose: "guard",
              rivalPose: "attack",
              rivalPoseT: 0.34,
              attack: bout === 1
                ? { id: "body", name: "Nervous Body Shot", kind: "jab", side: "center", height: "low", damage: 8 }
                : bout === 6
                  ? { id: "barge", name: "barge", kind: "jab", side: "center", height: "high", damage: 8 }
                  : bout === 8
                    ? { id: "upper", name: "upper", kind: "jab", side: "center", height: "high", damage: 8 }
                    : { id: "flurry", name: "flurry", kind: "jab", side: "center", height: "high", damage: 8 },
              hitIndex: 0,
            },
            "rival",
          ],
        ];

        for (const [label, patch, who] of poses) {
          const sample = await sampleFighterDraws(page, patch);
          if (who !== "rival") expectSameScale(sample.scrap, guard.scrap, `${view.name} bout ${bout} ${label} scrap`);
          if (who !== "scrap" && label !== "rival flat" && label !== "rival pushup" && label !== "rival fall") {
            expectSameScale(sample.rival, guard.rival, `${view.name} bout ${bout} ${label} rival`);
          }
          if (label === "rival fall") expect(sample.rival?.src).toMatch(/kd_fall_/);
          if (label === "rival knee") expect(sample.rival?.src).toContain("kd_knee");
          if (label === "rival pushup") expect(sample.rival?.src).toContain("kd_pushup");
          if (label === "rival flat" || label === "rival pushup" || label === "rival fall") {
            const canvasW = await page.locator("#ring").evaluate((el) => (el as HTMLCanvasElement).width);
            const left = sample.rival?.left ?? 0;
            const right = sample.rival?.right ?? 0;
            const drawn = Math.max(1, right - left);
            const visible = Math.max(0, Math.min(right, canvasW) - Math.max(left, 0));
            expect(left, `${view.name} bout ${bout} ${label} head`).toBeGreaterThan(-4);
            expect(right, `${view.name} bout ${bout} ${label} feet`).toBeLessThan(canvasW + 4);
            expect(visible, `${view.name} bout ${bout} ${label} on mat`).toBeGreaterThan(drawn * 0.96);
            const unit = (sample.rival?.dh ?? 0) / Math.max(1, sample.rival?.nh ?? 1);
            const guardUnit = (guard.rival?.dh ?? 1) / Math.max(1, guard.rival?.nh ?? 1);
            expect(unit, `${view.name} bout ${bout} ${label} not larger than standing`).toBeLessThanOrEqual(guardUnit * 1.01);
            const cssW = await page.locator("#ring").evaluate((el) => (el as HTMLCanvasElement).clientWidth);
            const standingW = (sample.rival?.dw ?? 0) * (guardUnit / Math.max(unit, 0.0001));
            const mustFitMat = standingW > cssW - 16;
            if (mustFitMat) {
              // Wide fallen frames can exceed a phone canvas at the enlarged standing scale.
              // Fit those frames to the mat so the whole body stays visible.
              expect(drawn, `${view.name} bout ${bout} ${label} uses the mat width`).toBeGreaterThan(canvasW * 0.9);
              expect(unit, `${view.name} bout ${bout} ${label} stays readable`).toBeGreaterThan(guardUnit * 0.55);
            } else {
              expect(unit, `${view.name} bout ${bout} ${label} stays near standing scale`).toBeGreaterThan(guardUnit * 0.78);
              expectSameScale(sample.rival, guard.rival, `${view.name} bout ${bout} ${label} rival`);
            }
          }
          if (label === "rival flat") {
            expect(sample.rival?.src).toContain("kd_flat");
            if (view.name === "landscape") {
              const canvas = page.locator("#ring");
              const canvasW = await canvas.evaluate((el) => (el as HTMLCanvasElement).width);
              const cssW = await canvas.evaluate((el) => (el as HTMLCanvasElement).clientWidth);
              const superBox = await page.locator("#ko-btn").boundingBox();
              const canvasBox = await canvas.boundingBox();
              expect(superBox, `${view.name} bout ${bout} super`).toBeTruthy();
              expect(canvasBox, `${view.name} bout ${bout} canvas`).toBeTruthy();
              const superLeft = ((superBox!.x - canvasBox!.x) * canvasW) / Math.max(1, cssW);
              expect(sample.rival?.right ?? 0, `${view.name} bout ${bout} rival flat clear of Super`).toBeLessThan(superLeft - 2);
            }
          }
          if (label === "scrap fall") expect(sample.scrap?.src).toMatch(/scrap_kd_fall_/);
          if (label === "scrap knee") expect(sample.scrap?.src).toContain("scrap_kd_knee");
          if (label === "scrap pushup") expect(sample.scrap?.src).toContain("scrap_kd_pushup");
          if (label === "scrap flat") expect(sample.scrap?.src).toContain("scrap_kd_flat");
          if (label === "rival body") expect(sample.rival?.src).not.toContain("/guard.png");
        }

        for (const kd of [1, 2]) {
          const afterRival = await sampleFighterDraws(page, {
            phase: "fight",
            scrapPose: "guard",
            scrapPoseT: 1.2,
            rivalPose: "guard",
            rivalPoseT: 1.2,
            attack: null,
            rivalKd: kd,
            scrapKd: 0,
            round: kd,
          });
          expectStandingMatch(afterRival, guard, `${view.name} bout ${bout} after rival kd ${kd}`);

          const afterScrap = await sampleFighterDraws(page, {
            phase: "fight",
            scrapPose: "guard",
            scrapPoseT: 1.2,
            rivalPose: "guard",
            rivalPoseT: 1.2,
            attack: null,
            rivalKd: kd,
            scrapKd: kd,
            round: kd,
          });
          expectStandingMatch(afterScrap, guard, `${view.name} bout ${bout} after scrap kd ${kd} round ${kd}`);
        }
      }

      await page.goto("/");
    }
  });
});

type FighterDraw = { src: string; nh: number; dh: number; dw: number; foot: number; left: number; right: number };

async function installFighterDrawProbe(page: Page): Promise<void> {
  await page.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>("#ring");
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) throw new Error("missing ring canvas");
    const proto = Object.getPrototypeOf(ctx) as CanvasRenderingContext2D & { __ironRingProbe?: boolean };
    if (proto.__ironRingProbe) return;
    proto.__ironRingProbe = true;
    const orig = proto.drawImage;
    proto.drawImage = function (this: CanvasRenderingContext2D, ...args: unknown[]) {
      const img = args[0] as CanvasImageSource & { src?: string; naturalHeight?: number };
      if (this.canvas?.id === "ring" && img?.src && /gameplay\/(scrap|rivals)\//.test(img.src) && args.length >= 5) {
        const dw = (args.length === 5 ? args[3] : args[7]) as number;
        const dh = (args.length === 5 ? args[4] : args[8]) as number;
        const dx = (args.length === 5 ? args[1] : args[5]) as number;
        const dy = (args.length === 5 ? args[2] : args[6]) as number;
        const m = this.getTransform();
        const draws = ((window as unknown as { __draws?: FighterDraw[] }).__draws ??= []);
        draws.push({
          src: img.src.replace(/^.*gameplay\//, ""),
          nh: img.naturalHeight ?? 1,
          dw,
          dh,
          left: m.e + dx * m.a + dy * m.c,
          right: m.e + (dx + dw) * m.a + (dy + dh) * m.c,
          foot: m.f + dy * m.d + dh * m.d,
        });
      }
      return (orig as (...inner: unknown[]) => void).apply(this, args);
    };
  });
}

async function sampleFighterDraws(
  page: Page,
  patch: Record<string, unknown>,
): Promise<{ scrap?: FighterDraw; rival?: FighterDraw }> {
  await page.evaluate((next) => {
    (window as unknown as { __draws: FighterDraw[] }).__draws = [];
    window.IronRing.poseFight(next as never);
  }, patch);
  await page.waitForTimeout(40);
  return page.evaluate(() => {
    const draws = (window as unknown as { __draws?: FighterDraw[] }).__draws ?? [];
    const last: { scrap?: FighterDraw; rival?: FighterDraw } = {};
    for (const draw of draws) last[draw.src.startsWith("scrap/") ? "scrap" : "rival"] = draw;
    return last;
  });
}

function expectSameScale(actual: FighterDraw | undefined, guard: FighterDraw | undefined, label: string): void {
  expect(actual, label).toBeTruthy();
  expect(guard, label).toBeTruthy();
  const unit = actual!.dh / Math.max(1, actual!.nh);
  const guardUnit = guard!.dh / Math.max(1, guard!.nh);
  expect(Math.abs(unit - guardUnit) / guardUnit, `${label} unit ${unit} vs ${guardUnit} (${actual!.src})`).toBeLessThan(0.01);
}

function expectStandingMatch(
  actual: { scrap?: FighterDraw; rival?: FighterDraw },
  guard: { scrap?: FighterDraw; rival?: FighterDraw },
  label: string,
): void {
  for (const who of ["scrap", "rival"] as const) {
    expect(actual[who]?.src, `${label} ${who} sprite`).toBe(guard[who]?.src);
    expect(Math.abs((actual[who]?.dh ?? 0) - (guard[who]?.dh ?? 0)), `${label} ${who} height`).toBeLessThan(0.6);
    expect(Math.abs((actual[who]?.foot ?? 0) - (guard[who]?.foot ?? 0)), `${label} ${who} feet`).toBeLessThan(1.2);
  }
}

test.describe("mobile d-pad", () => {
  test.skip(({ isMobile }) => !isMobile, "touch d-pad only");

  test("d-pad directions, slide-off, and hold-plus-punch work", async ({ page }) => {
    await enterFight(page);
    const dpad = page.locator("#dpad");
    const box = (await dpad.boundingBox())!;

    await page.touchscreen.tap(box.x + 16, box.y + box.height / 2);
    await page.waitForTimeout(80);
    expect((await snap(page)).pose === "dodgeL" || (await snap(page)).pose === "guard").toBeTruthy();

    await page.waitForTimeout(350);
    await page.touchscreen.tap(box.x + box.width - 16, box.y + box.height / 2);
    await page.waitForTimeout(80);

    await page.touchscreen.tap(box.x + box.width / 2, box.y + 16);
    await page.waitForTimeout(50);
    await expect(dpad).toHaveClass(/up|dpad/);

    const client = await page.context().newCDPSession(page);
    await client.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height - 18, id: 1 }],
    });
    await page.waitForTimeout(40);
    await expect(dpad).toHaveClass(/down/);
    const punchBox = (await page.locator("[data-punch='L']").boundingBox())!;
    await client.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [
        { x: box.x + box.width / 2, y: box.y + box.height - 18, id: 1 },
        { x: punchBox.x + punchBox.width / 2, y: punchBox.y + punchBox.height / 2, id: 2 },
      ],
    });
    await page.waitForTimeout(80);
    const held = await snap(page);
    expect(held.pose === "body" || held.swing?.kind === "body" || held.pose === "blockLow").toBeTruthy();
    await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await page.waitForTimeout(50);
    await expect(dpad).not.toHaveClass(/down|up|left|right/);

    await client.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: box.x + 16, y: box.y + box.height / 2, id: 3 }],
    });
    await page.waitForTimeout(30);
    await expect(dpad).toHaveClass(/left/);
    await client.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: 8, y: 420, id: 3 }],
    });
    await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await page.waitForTimeout(40);
    await expect(dpad).not.toHaveClass(/left|right|up|down/);
  });
});

test.describe("campaign flow", () => {
  test("round end, rematch, shop, save reload", async ({ page }) => {
    await enterFight(page);
    await page.evaluate(() => {
      const f = window.IronRing.fight()!;
      f.clock = 0.05;
      f.idleT = 99;
    });
    await page.waitForSelector("[data-next-round]", { timeout: 5000 });
    await page.locator("[data-tab='train']").click();
    await page.locator("[data-tab='gear']").click();
    await page.locator("[data-tab='supps']").click();
    await page.locator("[data-next-round]").click();
    await page.waitForFunction(() => window.IronRing.fight()?.phase === "fight" && window.IronRing.fight()?.round === 2);

    await page.evaluate(() => {
      const f = window.IronRing.fight()!;
      f.rivalHp = 0;
      f.rivalKd = 3;
      f.phase = "boutend";
      f.winner = "scrap";
      f.stats.won = true;
      f.stats.tko = true;
    });
    await page.waitForSelector("text=WINNER!", { timeout: 5000 });
    const cash = await page.evaluate(() => window.IronRing.save.cash);
    await page.getByRole("button", { name: "REMATCH" }).click();
    await page.waitForSelector("[data-fight]");
    await page.locator("[data-fight]").click();
    await page.waitForFunction(() => window.IronRing.fight()?.phase === "fight");
    await punch(page, "L");
    await page.waitForTimeout(80);
    expect((await snap(page)).pose === "punchL" || (await snap(page)).swing?.kind === "jabL").toBeTruthy();

    await page.reload();
    const persisted = await page.evaluate(() => window.IronRing.save.cash);
    expect(persisted).toBe(cash);
    await openCircuits(page);
    await expect(page.locator(".bout-btn[data-bout='2']")).toBeEnabled();
  });
});

test.describe("fighter scale", () => {
  test("rival standing height is 1.2x Scrap across views and bouts", async ({ page }) => {
    test.setTimeout(90_000);
    const views = [
      { name: "portrait", width: 412, height: 915 },
      { name: "landscape", width: 915, height: 412 },
      { name: "desktop", width: 1280, height: 800 },
    ];
    await page.goto("/");
    await page.evaluate(() => window.IronRing.unlockAll());

    for (const bout of [1, 8, 20]) {
      await openCircuits(page);
      await page.locator(`.bout-btn[data-bout='${bout}']`).click();
      await page.waitForFunction(() => {
        const b = document.querySelector<HTMLButtonElement>("[data-fight]");
        return !!b && !b.disabled && (b.textContent || "").includes("FIGHT");
      });
      await page.locator("[data-fight]").click();
      await page.waitForSelector("#ring");
      await page.waitForFunction(() => window.IronRing?.fight()?.phase === "fight");
      await page.evaluate(() => window.IronRing.pauseFight(true));
      await installFighterDrawProbe(page);

      for (const view of views) {
        await page.setViewportSize({ width: view.width, height: view.height });
        await page.waitForTimeout(80);
        const guard = await sampleFighterDraws(page, {
          phase: "fight",
          scrapPose: "guard",
          scrapPoseT: 1.2,
          rivalPose: "guard",
          rivalPoseT: 1.2,
          attack: null,
          idleT: 99,
        });
        expect(guard.scrap, `${view.name} bout ${bout} scrap`).toBeTruthy();
        expect(guard.rival, `${view.name} bout ${bout} rival`).toBeTruthy();
        const ratio = guard.rival!.dh / Math.max(1, guard.scrap!.dh);
        expect(Math.abs(ratio - 1.2), `${view.name} bout ${bout} ratio ${ratio}`).toBeLessThan(0.02);

        const punch = await sampleFighterDraws(page, {
          phase: "fight",
          scrapPose: "punchL",
          scrapPoseT: 0.28,
          rivalPose: "hit",
          rivalPoseT: 0.12,
          attack: null,
        });
        expectSameScale(punch.scrap, guard.scrap, `${view.name} bout ${bout} scrap punch`);
        expectSameScale(punch.rival, guard.rival, `${view.name} bout ${bout} rival hit`);
      }
      await page.goto("/");
      await page.evaluate(() => window.IronRing.unlockAll());
    }
  });
});

test.describe("ui polish", () => {
  test("menus, pause, settings, and shop stay on screen", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("button", { name: "ENTER THE RING" })).toBeVisible();
    await assertOnScreen(page, "[data-fight-now]");
    await page.getByRole("button", { name: "SETTINGS" }).click();
    await expect(page.getByText("Mute Sound")).toBeVisible();
    await page.getByLabel("Back").click();
    await openCircuits(page);
    await expect(page.locator(".bout-btn[data-bout='1']")).toBeVisible();
    await expect(page.getByRole("button", { name: /FIGHT BOUT/ })).toBeVisible();
    await assertOnScreen(page, ".bout-btn[data-bout='20']");
    await assertOnScreen(page, ".screen-foot .btn");
    await page.locator(".bout-btn[data-bout='1']").click();
    await page.waitForFunction(() => {
      const b = document.querySelector<HTMLButtonElement>("[data-fight]");
      return !!b && !b.disabled && (b.textContent || "").includes("FIGHT");
    });
    await assertOnScreen(page, "[data-fight]");
    await page.locator("[data-go='shop-pre']").click();
    await expect(page.locator("[data-tab='supps']")).toBeVisible();
    await page.locator("[data-tab='train']").click();
    await page.locator("[data-tab='gear']").click();
    await page.getByRole("button", { name: "BACK TO VS" }).click();
    await page.locator("[data-fight]").click();
    await page.waitForSelector("#ring");
    await page.waitForFunction(() => window.IronRing?.fight()?.phase === "fight");
    await expect(page.locator("#pause-btn")).toBeVisible();
    await assertOnScreen(page, "#pause-btn");
    await page.locator("#pause-btn").click();
    await expect(page.getByRole("button", { name: "RESUME" })).toBeVisible();
    await assertOnScreen(page, "[data-resume]");
    await assertOnScreen(page, "[data-quit-fight]");
    await page.getByRole("button", { name: "RESUME" }).click();
    await expect(page.getByRole("button", { name: "RESUME" })).toHaveCount(0);
    await page.evaluate(() => {
      const f = window.IronRing.fight()!;
      f.clock = 0.05;
      f.idleT = 99;
    });
    await page.waitForSelector("[data-next-round]", { timeout: 5000 });
    await assertOnScreen(page, "[data-next-round]");
  });
});
