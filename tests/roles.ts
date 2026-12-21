import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { credential, otp } from "../src/server/auth";
import { Secret } from "otpauth";
import { db, transaction, config } from "../src/server/db";
const base = "http://127.0.0.1:3124";
async function run() {
  assert(
    process.env.ERKA_LOCAL === "1" &&
      ["localhost", "127.0.0.1"].includes(config().host),
  );
  for (const role of ["sales", "editor"]) {
    const username = "qa_" + randomBytes(10).toString("hex"),
      password = randomBytes(20).toString("hex"),
      secret = new Secret().base32;
    await db().execute(
      "INSERT INTO staff(username,credential,role,otp) VALUES(?,?,?,?)",
      [username, await credential(password), role, secret],
    );
    try {
      const url = base + "/api/admin/";
      const code = otp(username, secret).generate();
      const login = () =>
        fetch(url, {
          method: "POST",
          headers: { Origin: base, "Content-Type": "application/json" },
          body: JSON.stringify({ action: "login", username, password, code }),
        });
      const session = await login();
      assert.equal(session.status, 200);
      assert.equal((await login()).status, 401);
      const headers = {
        Cookie: session.headers.get("set-cookie")!.split(";")[0],
        Origin: base,
      };
      assert.equal((await fetch(url + "?view=audit", { headers })).status, 403);
      assert.equal(
        (await fetch(url + "?view=content", { headers })).status,
        role === "editor" ? 200 : 403,
      );
      if (role === "editor") {
        assert.equal(
          (await fetch(base + "/api/attachment/?ref=test", { headers })).status,
          403,
        );
        assert.deepEqual(
          (await (await fetch(url, { headers })).json()).items,
          [],
        );
      }
      console.log(role, "MFA, replay, access restrictions OK");
    } finally {
      await transaction(async (c) => {
        for (const table of ["audit", "sessions"])
          await c.execute(
            "DELETE FROM " +
              table +
              " WHERE staff_id=(SELECT id FROM staff WHERE username=?)",
            [username],
          );
        await c.execute("DELETE FROM staff WHERE username=?", [username]);
      });
    }
  }
}
run()
  .catch((e) => {
    console.error(e.name, e.code);
    process.exitCode = 1;
  })
  .finally(() => db().end());
