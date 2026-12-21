import { strict as assert } from "node:assert";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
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
  try {
    const p = await browser.newPage({ viewport: { width: 320, height: 568 } });
    p.setDefaultTimeout(5500);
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
    const [, username, password] = readFileSync(
      ".private/erka.txt",
      "utf8",
    ).split(/\r?\n/);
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
    await p.locator("details summary").first().click();
    for (const width of [320, 768, 1440]) {
      await p.setViewportSize({ width, height: 900 });
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    }
    await p.getByText("İçerik ve markalar", { exact: true }).click();
    await p.waitForSelector("details textarea", { state: "attached" });
    assert.equal(await p.locator("details").count(), 39);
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
