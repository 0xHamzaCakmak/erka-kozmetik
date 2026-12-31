import { chromium } from "playwright";
import fs from "node:fs";
import sharp from "sharp";
const { pages } = JSON.parse(fs.readFileSync("src/content.json"));
const base = process.env.BASE_URL || "http://127.0.0.1:3124";
fs.mkdirSync("tmp", { recursive: true });
const sizes =
  "320x568 360x640 374x667 375x667 375x812 390x844 393x852 412x915 414x896 430x932 479x900 480x900 568x320 599x960 600x960 767x1024 768x1024 820x1180 834x1194 1023x768 1024x768 1024x1366 1180x820 1199x800 1200x800 1280x720 1366x768 1439x900 1440x900 1536x864 1600x900 1920x1080 2560x1440 3840x2160".split(
    " ",
  );
const shots = [0, 5, 6, 1, 12, 13];
const quick = process.argv.includes("--quick");
const out = quick ? "tmp" : "docs/screens";
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch();
const results = [],
  errors = [],
  api = [];
function inspect() {
  const doc = document.documentElement;
  const issues = [];
  if (doc.scrollWidth > doc.clientWidth)
    issues.push("document " + doc.scrollWidth);
  if (document.querySelectorAll("h1").length !== 1) issues.push("heading");
  for (const el of document.querySelectorAll(
    "header,nav,section,h1,h2,h3,p,a,button,summary,select,textarea,img,input,footer,.cards span,.bar,.tools",
  )) {
    const r = el.getBoundingClientRect();
    if (
      !r.width ||
      el.closest("dialog") ||
      (el.closest("details:not([open])") && el.tagName !== "SUMMARY")
    )
      continue;
    if (
      r.left < -0.6 ||
      r.right > innerWidth + 0.6 ||
      (!el.matches("input,select,textarea") &&
        el.scrollWidth > el.clientWidth + 1)
    )
      issues.push(
        el.tagName + "." + el.className + " " + el.innerText?.slice(0, 25),
      );
    if (
      el.matches("img") &&
      el.naturalWidth &&
      Math.abs(r.width / r.height - el.naturalWidth / el.naturalHeight) > 0.04
    )
      issues.push("ratio " + el.src);
    if (el.matches("a,button,summary,input,select,textarea") && r.height < 43.9)
      issues.push("short " + el.innerText);
  }
  if (
    document.querySelector("header").offsetHeight > (innerWidth < 768 ? 64 : 76)
  )
    issues.push("header wrapped");
  for (const row of document.querySelectorAll(
    ".bar,nav,.tools,.cards,.brandsGrid,.foot,.actions,form,.split,.legal",
  )) {
    const boxes = [...row.children]
      .map((el) => el.getBoundingClientRect())
      .filter((r) => r.width && r.height);
    for (let i = 0; i < boxes.length; i++)
      for (const other of boxes.slice(i + 1)) {
        const box = boxes[i];
        if (
          Math.min(box.right, other.right) - Math.max(box.left, other.left) >
            1 &&
          Math.min(box.bottom, other.bottom) - Math.max(box.top, other.top) > 1
        )
          issues.push("overlap " + row.className);
      }
  }
  return [...new Set(issues)];
}
const queue = pages.flatMap((p, i) =>
  quick && !shots.includes(i) ? [] : p.url.map((url) => ({ url, i })),
);
async function worker() {
  const page = await b.newPage();
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("request", (r) => {
    if (["fetch", "xhr"].includes(r.resourceType())) api.push(r.url());
  });
  while (queue.length) {
    const { url, i } = queue.shift();
    // Let lazy images load without mutating server HTML during hydration.
    await page.setViewportSize({ width: 1280, height: 12000 });
    const response = await page.goto(base + url);
    if (!response.ok()) errors.push(url + response.status());
    await page.evaluate(async () => {
      await Promise.all([...document.images].map((x) => x.decode()));
      await document.fonts.ready;
    });
    for (const size of quick
      ? ["320x568", "768x1024", "1200x800", "1440x900"]
      : sizes) {
      const [width, height] = size.split("x").map(Number);
      await page.setViewportSize({ width, height });
      const issues = await page.evaluate(inspect);
      if (i === 1 && (width === 320 || width === 1200)) {
        const mobile = width === 320;
        if (mobile) await page.locator(".hamb").click();
        const links = page.locator(
          mobile ? "header dialog[open] .panel > a" : "header nav > a",
        );
        const lang = pages[1].url.indexOf(url);
        for (const n of [0, 1]) {
          if ((await links.nth(n).getAttribute("href")) !== pages[n].url[lang])
            issues.push("header order");
        }
        if (mobile) await page.keyboard.press("Escape");
        if ((await page.locator(".company-work li").count()) !== 4)
          issues.push("workflow");
      }
      results.push({ url, size, issues });
      if (
        shots.includes(i) &&
        ["320x568", "768x1024", "1440x900"].includes(size)
      ) {
        const key = url.slice(1, 3) + "-" + pages[i].id + "-" + width;
        const png = await page.screenshot({
          fullPage: true,
          animations: "disabled",
        });
        await sharp(png)
          .webp({ quality: 87 })
          .toFile(out + "/" + key + ".webp");
      }
    }
  }
}
try {
  await Promise.all(Array.from({ length: 3 }, worker));
} finally {
  await b.close();
}
fs.writeFileSync(
  out + "/matrix.json",
  JSON.stringify({ results, errors, api }, null, 1),
);
const fails = results.filter((x) => x.issues.length);
console.log(
  results.length,
  fails.length,
  [...new Set(fails.flatMap((x) => x.issues))].slice(0, 30),
  errors.slice(0, 3),
  api.length,
);
if (fails.length || errors.length) process.exitCode = 1;
for (const l of ["tr", "en", "ru", "ar"])
  for (const w of [320, 768, 1440]) {
    const width = w === 320 ? 142 : w === 768 ? 225 : 300;
    const tiles = await Promise.all(
      shots.map(async (i, j) => {
        const input = await sharp(
          out + "/" + l + "-" + pages[i].id + "-" + w + ".webp",
        )
          .resize(width)
          .png()
          .toBuffer();
        return { input, left: j * (width + 4), top: 0 };
      }),
    );
    const height = Math.max(
      ...(await Promise.all(
        tiles.map(async ({ input }) => (await sharp(input).metadata()).height),
      )),
    );
    await sharp({
      create: {
        width: (width + 4) * 6,
        height,
        channels: 3,
        background: "#aaa",
      },
    })
      .composite(tiles)
      .jpeg({ quality: 90 })
      .toFile("tmp/" + l + w + ".jpg");
  }
