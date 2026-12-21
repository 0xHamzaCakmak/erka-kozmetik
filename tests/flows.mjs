import { chromium, webkit, firefox } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const base = process.env.BASE_URL || "http://127.0.0.1:3124";
const logs = [];
for (const engine of [chromium, firefox, webkit]) {
  let browser;
  try {
    browser = await engine.launch();
    const p = await browser.newPage({
      viewport: { width: 320, height: 568 },
      acceptDownloads: true,
    });
    p.setDefaultTimeout(6500);
    const log = (s) => {
      logs.push(engine.name() + " " + s);
      console.log(logs.at(-1));
    };
    const go = async (u) => {
      const r = await p.goto(base + u);
      await p.waitForTimeout(350);
      return r.status();
    };
    const check = async () =>
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    await go("/en/");
    await p.evaluate(() => scrollTo(0, 350));
    // Avoid locator auto-scroll on the sticky header. Click where it is painted.
    const rect = await p.locator(".hamb").boundingBox();
    await p.mouse.click(rect.x + rect.width / 2, rect.y + rect.height / 2);
    await p.waitForSelector("dialog[open]");
    await p.click("dialog summary");
    await check();
    await p.keyboard.press("Escape");
    await p.waitForSelector("dialog", { state: "hidden" });
    assert.equal(await p.evaluate(() => scrollY), 350);
    log("menu ESC scroll OK");
    await go("/en/categories/");
    assert.equal(await p.locator(".cats .cards a").count(), 17);
    await p.selectOption(".filters select", "0");
    await p.locator(".cards a").nth(2).click();
    await p.waitForURL("**/hair-care/");
    await p.waitForTimeout(300);
    await p.click(".language");
    await p.waitForURL("**/sac-bakimi/");
    await check();
    log("K03 TR OK");
    await go("/tr/markalar/");
    assert.equal(await p.locator(".brandsGrid a").count(), 54);
    for (const [q, b] of [
      ["xyzxyz", ""],
      ["eti", "ETİ"],
      ["loreal", "L’Oréal Paris"],
    ]) {
      await p.fill("input[type=search]", q);
      if (b) await p.getByText(b, { exact: true }).first().waitFor();
      else await p.getByText("Eşleşme yok.", { exact: false }).waitFor();
    }
    await p.keyboard.press("ArrowDown");
    assert.equal(
      await p.evaluate(() => document.activeElement.textContent),
      "L’Oréal Paris",
    );
    await p.keyboard.press("Enter");
    await p.waitForURL("**/teklif/**");
    await p.waitForFunction(
      () => document.querySelector("[name=brand]")?.value === "L’Oréal Paris",
    );
    log("54 brands search keyboard OK");
    await p.click("form button");
    assert.equal(
      await p.evaluate(() => document.activeElement.name),
      "company",
    );
    for (const [key, val] of Object.entries({
      company: "Test Co",
      contact: "QA Test",
      email: "qa@example.com",
      country: "TR",
      destination: "DE",
      item: "Test item",
      quantity: "1",
    }))
      await p.fill("[name=" + key + "]", val);
    await p.setInputFiles("[type=file]", {
      name: "sample.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("sample"),
    });
    await p.click(".language");
    await p.waitForURL("**/quote/**");
    await p.getByText("Language changed.", { exact: false }).waitFor();
    assert.equal(await p.inputValue("[name=company]"), "Test Co");
    await p.setViewportSize({ width: 320, height: 300 });
    await p.focus("textarea");
    await p.locator("textarea").scrollIntoViewIfNeeded();
    await check();
    await Promise.all([p.waitForEvent("download"), p.click("form button")]);
    log("validation language file warning short viewport download OK");
    await p.setViewportSize({ width: 1440, height: 900 });
    await go("/tr/");
    await p.click("nav button");
    await p.waitForSelector(".mega");
    assert.equal(await p.locator(".mega a").count(), 17);
    await p.keyboard.press("Escape");
    await check();
    log("mega OK");
    log("missing " + (await go("/tr/yok/")));
  } catch (e) {
    logs.push(engine.name() + " FAIL " + String(e).slice(0, 450));
    console.log(logs.at(-1));
    process.exitCode = 1;
  } finally {
    await browser?.close();
  }
}
fs.writeFileSync("docs/flows.txt", logs.join("\n"));
