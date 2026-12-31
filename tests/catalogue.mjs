import { strict as assert } from "node:assert";
import { chromium } from "playwright";

const baseURL = process.env.BASE_URL || "http://127.0.0.1:3124";
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ baseURL });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(10000);
  const $ = (selector) => page.locator(selector);
  await page.goto("/tr/urunler/");
  await $(".add-product:enabled").first().waitFor();
  assert.equal(await $(".language").innerText(), "TR");
  assert.equal(await $(".product-card").count(), 24);
  assert.equal(await $(".result-bar strong").innerText(), "464 ürün");
  await $(".pagination button").last().click();
  assert.equal(new URL(page.url()).searchParams.get("page"), "2");
  await $(".catalog-intro input").fill("8690511994411");
  await page.waitForSelector(".catalog-chips");
  assert.equal(await $(".product-card").count(), 1);
  await $(".product-open").click();
  await $("dialog[open]").waitFor();
  assert.match(await $(".product-detail").innerText(), /35\.18193/);
  await $(".product-detail .add-product").click();
  await $(".product-detail .quantity button").last().click();
  assert.equal(await $(".catalog-switch").innerText(), "TR");
  await $(".catalog-switch").click();
  await $(".language-options:visible a[hreflang=en]").click();
  await $(".product-detail .quantity").waitFor();
  assert.equal(await $(".catalog-switch").innerText(), "EN");
  assert.match(await $(".product-detail").innerText(), /2 Cases/);
  assert.match(page.url(), /\/en\/products\//);
  await $(".catalog-close").click();
  await $(".catalog-intro input").fill("28.16231");
  await $(".add-product").click();
  await $(".catalog-head .quote-open").click();
  await $(".quote-row").nth(1).waitFor();
  await $(".quote-row input").nth(1).fill("12");
  await $(".quote-row select").nth(1).selectOption("1");
  await $(".catalog-sheet a.btn").click();
  await $("form .quote-row").nth(1).waitFor();
  assert.equal(await $("form .quote-row input").nth(1).inputValue(), "12");
  assert.equal(await $("form .quote-row select").nth(1).inputValue(), "1");
  assert.equal(await $("form [name=item]").count(), 0);
  for (const [key, value] of Object.entries({
    company: "Test Ltd",
    contact: "Test Person",
    email: "test@example.com",
    country: "DE",
    destination: "DE",
  }))
    await $("[name=" + key + "]").fill(value);
  assert.equal(await $(".language").innerText(), "EN");
  await $(".language").click();
  await $(".language-options:visible a[hreflang=tr]").click();
  await $("form .quote-row").nth(1).waitFor();
  assert.equal(await $(".language").innerText(), "TR");
  assert.equal(await $("[name=company]").inputValue(), "Test Ltd");
  const download = page.waitForEvent("download");
  await $("form button[type=submit]").first().click();
  const stream = await (await download).createReadStream();
  let file = "";
  for await (const chunk of stream) file += chunk;
  assert.match(file, /35\.18193.*2 Koli/);
  assert.match(file, /28\.16231.*12 Adet/);
  // Intercept the form locally. Never deliver a test enquiry to the sales queue.
  let body = "";
  await page.route("**/api/enquiries/**", async (route) => {
    body = route.request().postData();
    await route.fulfill({ json: { ref: "ERKA-TEST" } });
  });
  await $("#send").click();
  await $(".receipt").waitFor();
  assert(body.includes('"sku":"28.16231","quantity":12,"unit":1'));
  await page.goto("/tr/markalar/");
  assert.equal(await $(".brand-entry").count(), 123);
  assert.equal(await $(".brand-entry img").count(), 123);
  for (const brand of ["Nutella", "Reis", "Monster", "Yayla"])
    assert.equal(
      await $('.brand-entry[href*="brand=' + brand + '"]').count(),
      1,
    );
  assert.equal(await $('.brand-entry[href*="brand=MagicTab"]').count(), 1);
  assert.equal(
    await $(
      '.brand-entry[href*="brand=Cricket"], .brand-entry[href*="brand=BIC"]',
    ).count(),
    0,
  );
  for (const width of [320, 390, 768, 980, 981, 1200, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    const issues = await $(".brand-entry img").evaluateAll(async (images) => {
      await document.fonts.ready;
      return (
        await Promise.all(
          images.map(async (img) => {
            const copy = img;
            copy.loading = "eager";
            await copy.decode();
            const card = img.parentElement.getBoundingClientRect();
            const r = img.getBoundingClientRect();
            const scale = Math.min(
              107.5 / copy.naturalWidth,
              65 / copy.naturalHeight,
            );
            if (
              r.left < card.left ||
              r.right > card.right ||
              r.top < card.top ||
              r.bottom > card.bottom ||
              Math.abs(r.width - copy.naturalWidth * scale) > 1 ||
              Math.abs(r.height - copy.naturalHeight * scale) > 1
            )
              return img.src;
          }),
        )
      ).filter(Boolean);
    });
    assert.deepEqual(issues, [], width + "px logo dimensions");
  }
  await $('.brand-entry[href*="brand=Fairy"]').click();
  await $(".catalog-chips").waitFor();
  assert.equal((await $(".product-brand").count()) > 0, true);
  assert.match(await $(".product-open").first().innerText(), /Fairy/);
  await page.goto("/tr/kategoriler/gida-temel-tuketim/");
  await $('a.row[href*="type=beans"]').click();
  await $(".catalog-chips").waitFor();
  assert.equal(await $(".product-card").count(), 2);
  assert.match(await $(".product-open").first().innerText(), /Kuru fasulye/);
  await $(".language").click();
  await $(".language-options:visible a[hreflang=en]").click();
  await $(".catalog-chips").waitFor();
  assert.match(await $(".product-open").first().innerText(), /Dried beans/);
  await page.goto("/en/products/?sku=36.18417");
  await $('.product-detail img[src="/brands/wonow.webp"]').waitFor();
  await $(".catalog-close").click();
  for (const width of [320, 375, 390, 500, 501, 768, 981, 1200, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    const issues = await page.evaluate(() =>
      Array.from(
        document.querySelectorAll(
          "header,.product-card,.quantity,.result-bar,.catalog-head,.pagination,.mobile-filters,.product-open",
        ),
      )
        .filter(
          (el) =>
            el.scrollWidth > el.clientWidth + 1 ||
            el.getBoundingClientRect().right > innerWidth + 1,
        )
        .map((el) => el.className),
    );
    assert.deepEqual(issues, [], String(width) + "px " + issues.join(","));
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await $(".mobile-filters").first().click();
  await $(".facets").first().getByText("Hair Care", { exact: true }).click();
  await $(".mobile-filters").last().click();
  assert.equal(await $(".result-bar strong").innerText(), "80 products");
  assert.equal(await $(".language").innerText(), "EN");
  await $(".language").click();
  await $(".language-options:visible a[hreflang=tr]").click();
  await $(".catalog-chips").waitFor();
  assert.equal(await $(".language").innerText(), "TR");
  assert.equal(await $(".result-bar strong").innerText(), "80 ürün");
  assert.deepEqual(errors, []);
  console.log(
    "Catalogue, filters, SKU, language, list, mock submission and responsive layouts OK",
  );
} finally {
  await browser.close();
}
