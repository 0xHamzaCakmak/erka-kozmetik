import { strict as assert } from "node:assert";
import { randomUUID } from "node:crypto";
import { credential } from "../src/server/auth";
import { chromium } from "playwright";
import { PDFDocument } from "pdf-lib";
import { db, rows, transaction, config } from "../src/server/db";
const base = "http://127.0.0.1:3124";
const batch = randomUUID();
const email = "erka-" + batch + "@example.invalid";
async function run() {
  assert(
    process.env.ERKA_LOCAL === "1" &&
      !process.env.SMTP_HOST &&
      ["127.0.0.1", "localhost"].includes(config().host),
  );
  const browser = await chromium.launch();
  const username = "qa-" + batch.slice(0, 12),
    password = randomUUID();
  const sku = "QA-" + batch,
    brand = "QA " + batch;
  let staffId = 0;
  try {
    const p = await browser.newPage({ viewport: { width: 320, height: 568 } });
    p.setDefaultTimeout(15000);
    const [tester] = await db().execute<import("mysql2").ResultSetHeader>(
      "INSERT INTO staff(username,credential,role) VALUES(?,?,'admin')",
      [username, await credential(password)],
    );
    staffId = tester.insertId;
    const api = p.request;
    const admin = base + "/api/admin/";
    const anon = await api.get(admin);
    assert.equal(anon.status(), 401);
    const pdf = await PDFDocument.create();
    pdf.addPage();
    const buffer = Buffer.from(await pdf.save());
    const common = {
      company: "ERKA QA " + batch,
      contact: "Test User",
      email,
      country: "TR",
      locale: "tr",
      kind: "quote",
      destination: "DE",
      unit: "2",
    };
    async function post(data: object, key = randomUUID(), origin = base) {
      const res = await fetch(base + "/api/enquiries/", {
        method: "POST",
        headers: { Origin: origin, "Idempotency-Key": key },
        body: Object.entries({ ...common, ...data }).reduce((f, [k, v]) => {
          f.append(k, v);
          return f;
        }, new FormData()),
      });
      const result = await res.json();
      console.log("enquiry", res.status, result.error || "saved");
      return { status: res.status, ...result };
    }
    assert.equal(
      (await post({}, randomUUID(), "https://example.invalid")).status,
      403,
    );
    assert.equal((await post({})).status, 422);
    assert.equal((await post({ item: "Test", quantity: "0.5" })).status, 422);
    assert.equal(
      (await post({ list: new File(["abc"], "notpdf.pdf") })).status,
      422,
    );
    const key = randomUUID(),
      values = { list: new File([buffer], "sample.pdf") };
    const pair = await Promise.all([post(values, key), post(values, key)]);
    assert.deepEqual(pair.map((r) => r.status).sort(), [200, 201]);
    assert.equal(pair[0].ref, pair[1].ref);
    const ref = pair[0].ref;
    assert.equal(
      (await post({ ...values, destination: "IT" }, key)).status,
      409,
    );
    for (const [path, fields] of [
      ["/tr/teklif/", { destination: "Türkiye", item: "Test", quantity: "1" }],
      ["/en/wholesale-enquiry/", { city: "Test" }],
      ["/tr/katalog/", {}],
    ] as const) {
      await p.goto(base + path);
      await p.waitForSelector("#send:enabled");
      for (const [k, v] of Object.entries({
        company: common.company,
        contact: common.contact,
        email,
        ...fields,
      })) {
        await p.fill("[name=" + k + "]", v);
      }
      if (!path.includes("wholesale")) await p.fill("[name=country]", "TR");
      await p.selectOption("[name=category]", "23");
      if (path.includes("wholesale")) {
        await p.selectOption("[name=channel]", "chain");
        await p.check("[name=discuss]");
      }
      if (path.includes("katalog"))
        await p.selectOption("[name=language]", "English");
      await p.click("#send");
      await p.waitForSelector(".receipt");
      console.log(path, "browser receipt");
    }
    const records = await rows<{
      queue: string;
      pending: number;
      scan: string;
    }>(
      "SELECT e.queue,a.scan,(SELECT COUNT(*) FROM outbox o WHERE o.ref=e.ref AND delivered IS NULL) pending FROM enquiries e LEFT JOIN attachments a ON a.ref=e.ref WHERE e.details->>'$.email'=?",
      [email],
    );
    assert.equal(records.length, 4);
    assert.deepEqual(records.map((x) => x.queue).sort(), [
      "catalogue",
      "domestic",
      "domestic",
      "export",
    ]);
    assert(records.every((x) => +x.pending === 2));
    assert(records.some((x) => x.scan === "pending"));
    await p.goto(base + "/admin/");
    await p.fill("[name=username]", username);
    await p.fill("[name=password]", password);
    await p.click(".access button");
    await p.waitForSelector(".tabs");
    const response = await api.get(admin);
    assert.equal(response.status(), 200);
    const data = await response.json();
    const target = data.items.find((i: { ref: string }) => i.ref === ref);
    assert(target);
    const download = await api.get(base + "/api/attachment/?ref=" + ref);
    assert.equal(download.status(), 404);
    const update = {
      action: "update",
      ref,
      state: "replied",
      note: "Görüşme yapıldı",
      owner: data.user.id,
      revision: 1,
    };
    for (const status of [200, 409])
      assert.equal(
        (
          await api.post(admin, { headers: { Origin: base }, data: update })
        ).status(),
        status,
      );
    const [updated] = await rows<{ first_reply: Date }>(
      "SELECT first_reply FROM enquiries WHERE ref=?",
      [ref],
    );
    assert(updated.first_reply);
    await p.fill(".sales-filters [name=search]", ref);
    await p.selectOption(".sales-filters [name=state]", "replied");
    await p.getByText("Filtrele", { exact: true }).click();
    await p.waitForSelector(".sales-event", { state: "attached" });
    assert.equal(await p.locator(".sales-record").count(), 1);
    await p.locator(".sales-record summary").click();
    await p.getByText(update.note, { exact: true }).waitFor();
    for (const width of [320, 768, 1440]) {
      await p.setViewportSize({ width, height: 900 });
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    }
    await p.getByText("Markalar ve ürünler", { exact: true }).click();
    const dialog = p.locator(".catalog-edit");
    const list = p.locator(".manage-row").filter({ hasText: batch });
    const submit = async () => {
      const response = p.waitForResponse(
        (r) =>
          r.url() === base + "/api/catalogue/" &&
          r.request().method() === "POST",
      );
      await dialog.getByText("Kaydet", { exact: true }).click();
      const res = await response;
      assert.equal(res.status(), 200, (await res.json()).error);
      await p.waitForSelector(".inventory-manager [role=status]");
    };
    const upload = (slug: string) =>
      dialog
        .locator("[name=file]")
        .setInputFiles("public/brands/" + slug + ".webp");
    const fill = (name: string, value: string) =>
      dialog.locator("[name=" + name + "]").fill(value);
    const select = (name: string, value: string) =>
      dialog.locator("[name=" + name + "]").selectOption(value);
    await p.getByText("Yeni marka", { exact: true }).click();
    await fill("name", brand);
    await fill("sort_order", "0");
    await fill("description_tr", "Örnek marka");
    await fill("description_en", "Sample brand");
    await upload("reis");
    await select("published", "1");
    await submit();
    await p.getByLabel("Katalogda ara").fill(batch);
    const firstLogo = await list.locator("img").getAttribute("src");
    assert(firstLogo?.startsWith("/api/catalogue/?image="));
    await list.getByText("Düzenle").click();
    await fill("name", brand + " Yeni");
    await upload("yayla");
    await submit();
    assert.equal((await api.get(base + firstLogo)).status(), 404);
    await list.getByText("Ürün ekle").click();
    assert(await dialog.locator("[name=brand_id]").inputValue());
    await select("category_id", "34");
    await select("product_type", "rice");
    await fill("name_tr", "Pirinç " + batch);
    await fill("name_en", "Rice " + batch);
    await fill("sku", sku);
    await upload("yayla");
    await select("published", "1");
    for (const width of [320, 768, 1440]) {
      await p.setViewportSize({ width, height: 800 });
      assert(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth));
    }
    await submit();
    await p.getByLabel("Katalogda ara").fill(batch);
    await list.getByText("Düzenle").click();
    await fill("description_en", "Test description");
    await fill("units_per_case", "12");
    await upload("reis");
    await submit();
    const visitor = await browser.newPage();
    await visitor.goto(base + "/en/brands/");
    const publicBrand = visitor
      .locator(".brand-entry")
      .filter({ hasText: batch });
    assert.match(await publicBrand.innerText(), /Sample brand/);
    await publicBrand
      .locator("img")
      .evaluate((img: HTMLImageElement) => img.decode());
    await visitor.goto(base + "/en/products/?sku=" + sku);
    await visitor
      .locator(".product-detail")
      .getByText("Test description")
      .waitFor();
    await visitor
      .locator(".product-detail img")
      .evaluate((img: HTMLImageElement) => img.decode());
    const req = await post({
      unit: "",
      products: JSON.stringify([{ sku, quantity: 7, unit: 0 }]),
    });
    assert.equal(req.status, 201);
    const inbox = await (
      await api.get(admin + "?kind=quote&state=new&owner=none&search=" + sku)
    ).json();
    assert.equal(inbox.items.length, 1);
    assert.equal(inbox.items[0].ref, req.ref);
    assert.equal(inbox.items[0].details.products[0].units_per_case, 12);
    await list.getByText("Düzenle").click();
    await select("published", "0");
    await submit();
    const page = await visitor.request.get(base + "/en/products/");
    assert(!(await page.text()).includes(sku));
    await visitor.close();
    await p.getByText("Sayfa içerikleri", { exact: true }).click();
    await p.waitForSelector("details textarea", { state: "attached" });
    assert.equal(await p.locator("details").count(), 38);
    assert.equal(
      (
        await api.post(admin, {
          headers: { Origin: base },
          data: { action: "logout" },
        })
      ).status(),
      200,
    );
    assert.equal((await api.get(admin)).status(), 401);
    console.log(
      "Queues, quarantine, concurrent duplicate, admin, update conflict, logout passed",
    );
  } finally {
    await browser.close();
    await transaction(async (c) => {
      const test = await rows<{ ref: string }>(
        "SELECT ref FROM enquiries WHERE details->>'$.email'=? AND details->>'$.company'=?",
        [email, commonName()],
        c,
      );
      for (const { ref } of test) {
        await c.execute(
          "DELETE FROM audit WHERE target=? AND action='update'",
          [ref],
        );
        for (const table of ["attachments", "outbox", "enquiries"])
          await c.execute("DELETE FROM " + table + " WHERE ref=?", [ref]);
      }
      const images = await rows<{ path: string }>(
        "SELECT logo path FROM brands WHERE name IN (?,?) UNION SELECT image path FROM products WHERE sku=?",
        [brand, brand + " Yeni", sku],
        c,
      );
      await c.execute("DELETE FROM products WHERE sku=?", [sku]);
      await c.execute("DELETE FROM brands WHERE name IN (?,?)", [
        brand,
        brand + " Yeni",
      ]);
      for (const { path } of images)
        if (path?.startsWith("/api/catalogue/?image="))
          await c.execute("DELETE FROM catalogue_images WHERE id=?", [
            path.split("=")[1],
          ]);
      if (staffId) {
        await c.execute("DELETE FROM sessions WHERE staff_id=?", [staffId]);
        await c.execute("DELETE FROM audit WHERE staff_id=?", [staffId]);
        await c.execute("DELETE FROM staff WHERE id=? AND username=?", [
          staffId,
          username,
        ]);
      }
    });
    await db().end();
  }
}
function commonName() {
  return "ERKA QA " + batch;
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
