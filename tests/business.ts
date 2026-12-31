import { strict as assert } from "node:assert";
import { deadlines } from "../src/server/calendar";
import { domestic } from "../src/server/enquiry";
import { inspect } from "../src/server/files";
import { PDFDocument } from "pdf-lib";
import { config } from "../src/server/db";
async function test() {
  const env = {
    WORK_WEEK: "1,2,3,4,5",
    WORK_OPEN: "09:00",
    WORK_CLOSE: "18:00",
    HOLIDAYS: "2026-12-21",
    NODE_ENV: "test" as const,
  };
  const received = new Date("2026-12-18T14:30:00Z");
  const [warn, due] = deadlines(received, env);
  assert.equal(warn?.toISOString(), "2026-12-22T07:00:00.000Z");
  assert.equal(due?.toISOString(), "2026-12-22T07:30:00.000Z");
  assert.deepEqual(deadlines(received, { NODE_ENV: "test" }), [null, null]);
  for (const s of [
    "TR",
    "Türkiye",
    "turkiye",
    "TÜRKİYE",
    "Turkey",
    "Турция",
    "تركيا",
  ])
    assert(domestic(s));
  assert(!domestic("DE"));
  assert.throws(() =>
    config({
      DATABASE_URL: "mysql://user:secret@localhost/unrelated",
      NODE_ENV: "test",
    }),
  );
  const cloud = config({
    DATABASE_URL: "mysql://user:secret@db.example.com/erka",
    NODE_ENV: "test",
  });
  assert(cloud.ssl?.rejectUnauthorized && !cloud.allowPublicKeyRetrieval);
  await assert.rejects(inspect(new File(["fake"], "test.xlsx")));
  await assert.rejects(inspect(new File(["fake"], "test.pdf")));
  const pdf = await PDFDocument.create();
  pdf.addPage();
  const bytes = Buffer.from(await pdf.save());
  const valid = await inspect(new File([bytes], "test.pdf"));
  assert(valid.data.equals(bytes));
  console.log("Calendar, routing, configuration and file checks passed");
}
test();
