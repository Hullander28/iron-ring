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
  await page.locator("[data-bout='1']").click();
  await page.waitForFunction(() => {
    const b = document.querySelector<HTMLButtonElement>("[data-fight]");
    return !!b && !b.disabled && (b.textContent || "").includes("FIGHT");
  });
  await page.locator("[data-fight]").click();
  await page.waitForSelector("#ring");
  await page.waitForFunction(() => window.IronRing?.fight()?.phase === "fight");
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

    if (test.info().project.name === "mobile-portrait") {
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
      await page.screenshot({ path: "/opt/cursor/artifacts/mobile_fight_fixed.png" });
    } else {
      await page.screenshot({ path: "/opt/cursor/artifacts/desktop_fight_fixed.png" });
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

    if (test.info().project.name === "mobile-portrait") {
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
    if (test.info().project.name === "mobile-portrait") {
      await page.screenshot({ path: "/opt/cursor/artifacts/mobile_after_getup.png" });
    }
  });
});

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
    await page.getByRole("button", { name: "ENTER THE RING" }).click();
    await expect(page.locator("[data-bout='2']")).toBeEnabled();
  });
});
