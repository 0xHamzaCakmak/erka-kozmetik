import { randomBytes } from "node:crypto";
import { parseEnv } from "node:util";
import { readFileSync } from "node:fs";
import { strict as assert } from "node:assert";
import mysql from "mysql2/promise";
import { config } from "../src/server/db";
import { migrate, journal } from "../scripts/schema-migrations";
async function test() {
  const settings = parseEnv(
    readFileSync("../culinary-architect/backend/.env", "utf8"),
  );
  const cfg = config({ ...settings, DB_NAME: "erka" });
  assert(["127.0.0.1", "localhost", "::1"].includes(cfg.host));
  const c = await mysql.createConnection({ ...cfg, database: undefined });
  const scratch = "erka_test_" + randomBytes(10).toString("hex");
  let created = false;
  try {
    await c.query(
      "CREATE DATABASE ?? CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci",
      [scratch],
    );
    created = true;
    await c.query("USE ??", [scratch]);
    await migrate(c);
    await migrate(c, {
      backup() {
        throw Error("Unexpected re-run");
      },
    });
    const [counts] = await c.query<mysql.RowDataPacket[]>(
      "SELECT (SELECT COUNT(*) FROM pages) pages,(SELECT COUNT(*) FROM brands) brands,(SELECT COUNT(*) FROM categories) categories,(SELECT COUNT(*) FROM schema_history WHERE completed IS NOT NULL) steps",
    );
    assert.deepEqual(counts[0], {
      pages: 38,
      brands: 54,
      categories: 17,
      steps: journal().length,
    });
    await c.query(
      "UPDATE schema_history SET digest=REPEAT('x',64) WHERE seq=0",
    );
    await assert.rejects(migrate(c), /Diverged/);
    console.log("Fresh installation, idempotence, history integrity OK");
  } finally {
    if (created && /^erka_test_[a-f0-9]{20}$/.test(scratch))
      await c.query("DROP DATABASE ??", [scratch]);
    await c.end();
  }
}
test().catch((e) => {
  console.error(e.code || e.message);
  process.exitCode = 1;
});
