import { chromium } from "playwright";
import fs from "node:fs";
const browser = await chromium.launch();
const base = process.env.BASE_URL || "http://127.0.0.1:3124";
const results = [];
for (const lang of ["tr", "en"])
  for (const width of [390, 1440]) {
    const p = await browser.newPage({ viewport: { width, height: 850 } });
    await p.addInitScript(() => {
      window.vitals = { cls: 0 };
      new PerformanceObserver((list) => {
        for (const e of list.getEntries())
          if (!e.hadRecentInput) window.vitals.cls += e.value;
      }).observe({ type: "layout-shift", buffered: true });
      new PerformanceObserver((list) => {
        window.vitals.lcp = list.getEntries().at(-1).startTime;
      }).observe({ type: "largest-contentful-paint", buffered: true });
    });
    await p.goto(base + "/" + lang + "/");
    await p.waitForTimeout(1400);
    results.push({
      lang,
      width,
      ...(await p.evaluate(() => {
        const entries = performance
          .getEntriesByType("resource")
          .concat(performance.getEntriesByType("navigation"));
        return {
          ...window.vitals,
          bytes: entries.reduce((n, e) => n + e.transferSize, 0),
          js: entries
            .filter((e) => e.name.includes(".js"))
            .reduce((n, e) => n + e.encodedBodySize, 0),
          requests: entries.length,
        };
      })),
    });
    await p.close();
  }
await browser.close();
console.log(results);
fs.writeFileSync("docs/performance.json", JSON.stringify(results, null, 2));
