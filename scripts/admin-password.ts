import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { randomBytes } from "node:crypto";
import { audit, credential, validPassword } from "../src/server/auth";
import { db, rows, transaction } from "../src/server/db";
import type { ResultSetHeader } from "mysql2";

export async function setAdminPassword(password: string) {
  if (!validPassword(password)) {
    throw Error("Geçerli bir parola girin (15–128 karakter).");
  }
  await save(await credential(password));
}
export async function setupLink() {
  const token = randomBytes(32).toString("hex");
  await save(
    await credential(token + ":123456", "setup-" + (Date.now() + 15 * 60_000)),
  );
  return token;
}
async function save(value: string) {
  const name = "erka-admin";
  await transaction(async (c) => {
    const [user] = await rows<{
      id: number;
      username: string;
      role: string;
      active: number;
    }>(
      "SELECT id,username,role,active FROM staff WHERE username=? FOR UPDATE",
      [name],
      c,
    );
    let id: number;
    if (user) {
      if (user.username !== name || user.role !== "admin" || !user.active)
        throw Error(
          "Mevcut hesap etkin yönetici değil veya kullanıcı adı farklı.",
        );
      id = user.id;
      await c.execute(
        "UPDATE staff SET credential=?,otp=NULL,last_step=0 WHERE id=?",
        [value, id],
      );
      await c.execute("DELETE FROM sessions WHERE staff_id=?", [id]);
    } else {
      const [res] = await c.execute<ResultSetHeader>(
        "INSERT INTO staff(username,credential,role,otp) VALUES(?,?,'admin',NULL)",
        [name, value],
      );
      id = res.insertId;
    }
    await audit(
      c,
      id,
      value.startsWith("setup-")
        ? "setup_link_created"
        : user
          ? "password_reset_no_otp"
          : "admin_created_no_otp",
      name,
    );
  });
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === resolve("scripts/admin-password.ts")
) {
  (process.argv[2] === "--setup"
    ? setupLink()
    : setAdminPassword(readFileSync(0, "utf8"))
  )
    .then((token) => {
      console.log(
        token
          ? "15 dakika geçerli özel bağlantı\n" +
              process.env.APP_ORIGIN +
              "/admin/#setup=" +
              token
          : "erka-admin hazır. Yeni parolanızla giriş yapabilirsiniz.",
      );
    })
    .catch((e) => {
      console.error("ERKA:", e.code || e.message);
      process.exitCode = 1;
    })
    .finally(() => db().end());
}
