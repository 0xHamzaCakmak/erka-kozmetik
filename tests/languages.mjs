import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chromium } from "playwright";

const baseURL = process.env.BASE_URL || "http://localhost:3000";
const { pages } = JSON.parse(readFileSync("src/content.json", "utf8"));
const translations = JSON.parse(
  readFileSync("src/translations/pages.json", "utf8"),
);
const codes = ["tr", "en", "ru", "ar"];
const routes = pages
  .map((p) => p.url)
  .concat([
    ["/tr/urunler/", "/en/products/", "/ru/products/", "/ar/products/"],
  ]);
for (const { id, rows, name } of pages) {
  assert.equal(name.length, 4);
  assert.equal(translations[id].length, rows.length, id);
  for (const pair of translations[id])
    assert(pair.length === 2 && pair.every((s) => !!s.trim()), id);
}
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    baseURL,
    viewport: { width: 390, height: 830 },
  });
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const jobs = routes.flatMap((urls) =>
    urls.map((url, i) => ({ url, i, urls })),
  );
  async function inspectRoutes() {
    while (jobs.length) {
      const { url, i, urls } = jobs.shift();
      const res = await page.request.get(url);
      assert.equal(res.status(), 200, url);
      const html = await res.text();
      assert(
        html.includes(
          'lang="' + codes[i] + '" dir="' + (i === 3 ? "rtl" : "ltr") + '"',
        ),
        url,
      );
      for (const dest of urls)
        assert(html.includes('href="' + dest + '"'), url + " -> " + dest);
      const main = html.match(/<main[^>]*>([\s\S]+?)<\/main>/)?.[1];
      assert(main && !main.includes(">undefined<"), url);
      if (i >= 2)
        assert((i === 2 ? /[а-яё]/i : /[\u0600-\u06ff]/).test(main), url);
      for (const match of main.matchAll(/href="\/(tr|en|ru|ar)\//g)) {
        if (urls === routes.at(-1)) continue;
        assert.equal(match[1], codes[i], url);
      }
      await res.dispose();
    }
  }
  await Promise.all([inspectRoutes(), inspectRoutes(), inspectRoutes()]);
  const $ = (q) => page.locator(q);
  async function switchTo(code, button = ".language") {
    await $(button).click();
    const choices = $(".language-options:visible a");
    assert.deepEqual(
      await choices.evaluateAll((items) => items.map((a) => a.hreflang)),
      codes,
    );
    await $('.language-options:visible a[hreflang="' + code + '"]').click();
    await page.waitForURL((url) => url.pathname.startsWith("/" + code + "/"));
    assert.equal(await $("html").getAttribute("lang"), code);
    assert.equal(await $(".language").innerText(), code.toUpperCase());
  }
  await page.goto("/tr/kurumsal/?source=qa#how-we-work");
  await switchTo("ar");
  assert(page.url().endsWith("/ar/about/?source=qa#how-we-work"));
  await page.goto("/");
  assert.equal(new URL(page.url()).pathname, "/ar/");
  await page.goto("/ar/products/");
  await $(".add-product:enabled").first().waitFor();
  await $(".catalog-intro input").fill("شامبو");
  await $(".catalog-chips").waitFor();
  assert.match(await $(".product-open").first().innerText(), /شامبو/);
  await $(".product-open").first().click();
  await $(".product-detail .add-product").click();
  const sku = new URL(page.url()).searchParams.get("sku");
  await switchTo("ru", ".catalog-switch");
  assert.equal(new URL(page.url()).searchParams.get("sku"), sku);
  await $(".product-detail .quantity").waitFor();
  assert.match(await $(".product-detail h2").innerText(), /шампунь/i);
  await $(".catalog-close").click();
  await $(".catalog-intro input").fill("фасоль");
  await $("button.product-open")
    .first()
    .getByText(/фасоль/i)
    .first()
    .waitFor();
  assert.equal(await $(".product-open").count(), 2);
  await page.goto("/ru/quote/?list=1");
  await $("form .quote-row").waitFor();
  await $("[name=company]").fill("Тест");
  await switchTo("ar");
  await $("form .quote-row").waitFor();
  assert.equal(await $("[name=company]").inputValue(), "Тест");
  for (const [name, value] of Object.entries({
    contact: "محمد",
    email: "qa@example.invalid",
    country: "تركيا",
    destination: "تركيا",
  }))
    await $("[name=" + name + "]").fill(value);
  let body = "";
  await page.route("**/api/enquiries/**", async (route) => {
    body = route.request().postData();
    await route.fulfill({ json: { ref: "ERKA-TEST" } });
  });
  await $("#send").click();
  await $(".receipt").waitFor();
  assert.match(body, /name="locale"\s+ar/);
  assert(body.includes(sku));
  await page.goto("/ar/catalogue/");
  assert.equal(await $("select[name=language] option").count(), 5);
  await switchTo("en");
  await switchTo("tr");
  await page.goto("/admin/");
  assert.equal(await $("html").getAttribute("lang"), "tr");
  assert.equal(await $(".language-picker").count(), 0);
  assert.deepEqual(errors, []);
  console.log(
    "Verified " +
      routes.length * 4 +
      " pages, navigation, cookies, search, product dialog, draft and localised quote form.",
  );
} finally {
  await browser.close();
}
