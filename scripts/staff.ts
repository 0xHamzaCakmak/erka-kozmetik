import { randomBytes } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { Secret } from "otpauth";
import { db, transaction } from "../src/server/db";
import { credential, otp } from "../src/server/auth";
async function main() {
  const [username, role] = process.argv.slice(2);
  if (
    !/^[a-zA-Z0-9_.@-]{3,90}$/.test(username || "") ||
    !["sales", "editor", "admin", "disable"].includes(role)
  )
    throw Error("arguments");
  if (role === "disable") {
    await transaction(async (c) => {
      await c.execute("UPDATE staff SET active=0 WHERE username=?", [username]);
      await c.execute(
        "DELETE FROM sessions WHERE staff_id=(SELECT id FROM staff WHERE username=?)",
        [username],
      );
    });
    return;
  }
  const password = randomBytes(24).toString("base64url");
  const secret = process.env.ERKA_LOCAL === "1" ? null : new Secret().base32;
  mkdirSync(".private", { recursive: true, mode: 0o700 });
  await transaction(async (c) => {
    await c.execute(
      "INSERT INTO staff(username,credential,role,otp) VALUES(?,?,?,?)",
      [username, await credential(password), role, secret],
    );
    writeFileSync(
      ".private/" + username + ".txt",
      [
        "ERKA",
        username,
        password,
        secret ? otp(username, secret).toString() : "",
      ].join("\n"),
      { flag: "wx", mode: 0o600 },
    );
  });
  console.log("Created private sign-in file for " + username);
}
main()
  .catch((e) => {
    console.error("Staff operation failed", e.code || e.name);
    process.exitCode = 1;
  })
  .finally(() => db().end());
