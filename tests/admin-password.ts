import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { parseEnv } from "node:util";
import { readFileSync } from "node:fs";
import mysql from "mysql2/promise";
import { NextRequest } from "next/server";
import { Secret } from "otpauth";
import { login, otp, changePassword } from "../src/server/auth";
import { config, rows } from "../src/server/db";
import { setAdminPassword, setupLink } from "../scripts/admin-password";
import { migrate } from "../scripts/schema-migrations";

async function test() {
  const cfg = config({
    ...parseEnv(readFileSync("../culinary-architect/backend/.env", "utf8")),
    DB_NAME: "erka",
  });
  assert(["127.0.0.1", "localhost", "::1"].includes(cfg.host));
  const c = await mysql.createConnection({ ...cfg, database: undefined });
  const scratch = "erka_test_" + randomBytes(10).toString("hex");
  let pool: mysql.Pool | undefined;
  let created = false;
  try {
    await c.query(
      "CREATE DATABASE ?? CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci",
      [scratch],
    );
    created = true;
    await c.query("USE ??", [scratch]);
    await migrate(c);
    pool = mysql.createPool({ ...cfg, database: scratch });
    Object.assign(globalThis, { erkaPool: pool });
    process.env.ERKA_LOCAL = "0";
    process.env.RATE_SECRET = randomBytes(32).toString("hex");
    const req = new NextRequest("https://example.test/api/admin/");
    const name = "erka-admin",
      pw = randomBytes(24).toString("hex"),
      next = randomBytes(24).toString("hex");
    const signIn = (pass: string, code = "", user = name) =>
      login(req, user, pass, code);
    await assert.rejects(setAdminPassword("short"));
    const token = await setupLink();
    await assert.rejects(signIn("123456"), { status: 401 });
    await assert.rejects(changePassword(req, "123456", pw, "a".repeat(64)), {
      status: 403,
    });
    await assert.rejects(changePassword(req, "wrong", pw, token), {
      status: 403,
    });
    await changePassword(req, "123456", pw, token);
    await assert.rejects(changePassword(req, "123456", next, token), {
      status: 403,
    });
    const session = await signIn(pw);
    const signed = new NextRequest(req.url, {
      headers: { cookie: session.headers.get("set-cookie")!.split(";")[0] },
    });
    await assert.rejects(changePassword(signed, "wrong", next), {
      status: 403,
    });
    await changePassword(signed, pw, next);
    await assert.rejects(changePassword(signed, next, pw), { status: 401 });
    await assert.rejects(signIn(pw), { status: 401 });
    await signIn(next);
    process.env.RATE_SECRET = randomBytes(32).toString("hex");
    await setAdminPassword(pw);
    assert.equal((await signIn(pw)).status, 200);
    const secret = new Secret().base32;
    await pool.execute("UPDATE staff SET otp=? WHERE username=?", [
      secret,
      name,
    ]);
    await assert.rejects(signIn(pw), { status: 401 });
    assert.equal((await signIn(pw, otp(name, secret).generate())).status, 200);
    await setAdminPassword(next);
    assert.equal((await rows("SELECT * FROM sessions")).length, 0);
    await assert.rejects(signIn(pw), { status: 401 });
    assert.equal((await signIn(next)).status, 200);
    await pool.execute(
      "INSERT INTO staff(username,credential,role) SELECT 'other',credential,role FROM staff WHERE username=?",
      [name],
    );
    await assert.rejects(signIn(next, "", "other"), { status: 401 });
    await pool.execute("UPDATE staff SET role='sales' WHERE username=?", [
      name,
    ]);
    await assert.rejects(signIn(next), { status: 401 });
    await assert.rejects(setAdminPassword(next));
    console.log(
      "Admin creation, OTP, password rotation, session revocation and role restrictions passed",
    );
  } finally {
    await pool?.end();
    if (created && /^erka_test_[a-f0-9]{20}$/.test(scratch))
      await c.query("DROP DATABASE ??", [scratch]);
    await c.end();
  }
}
test().catch((e) => {
  console.error(e.code || e.message);
  process.exitCode = 1;
});
