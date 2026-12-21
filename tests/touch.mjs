import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch();
try {
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  });
  for (const l of ["tr", "en"]) {
    await p.goto(
      (process.env.BASE_URL || "http://127.0.0.1:3124") + "/" + l + "/",
    );
    await p.waitForTimeout(500);
    await p.tap(".hamb");
    await p.waitForSelector("dialog[open]");
    await p.tap(".panel>button");
    await p.fill("dialog input", "eti");
    await p.tap("dialog .brandsGrid a");
    await p.waitForSelector("form button:enabled");
    assert.equal(await p.inputValue("[name=brand]"), "ETİ");
    await p.setInputFiles("[type=file]", {
      name: "invalid.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("sample"),
    });
    assert.equal(await p.$eval("[type=file]", (e) => e.validity.valid), false);
    await p.tap(".footSmall summary");
    await p.evaluate(() => {
      document.querySelector("h1").textContent = "Internationalisation".repeat(
        10,
      );
    });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth === innerWidth,
      ),
    );
    console.log(l, "touch search, file type, footer, long word OK");
  }
} finally {
  await b.close();
}
