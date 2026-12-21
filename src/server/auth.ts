import { scrypt, randomBytes, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { Secret, TOTP } from "otpauth";
import { NextRequest, NextResponse } from "next/server";
import { db, rows, transaction } from "./db";
import { fail, hash, local, throttle } from "./http";
import type { PoolConnection } from "mysql2/promise";
export type Staff = {
  id: number;
  username: string;
  role: "admin" | "sales" | "editor";
};
export function validPassword(value: string) {
  const length = Array.from(value).length;
  return (
    length >= 15 && length <= 128 && !!value.trim() && !/[\r\n\0]/.test(value)
  );
}
export async function credential(
  password: string,
  salt = randomBytes(16).toString("hex"),
) {
  const key = (await promisify(scrypt)(password, salt, 64)) as Buffer;
  return salt + ":" + key.toString("hex");
}
export function otp(username: string, secret: string) {
  return new TOTP({
    issuer: "ERKA",
    label: username,
    secret: Secret.fromBase32(secret),
  });
}
export function audit(
  c: PoolConnection,
  id: number,
  action: string,
  target: string,
  details: object = {},
) {
  return c.execute(
    "INSERT INTO audit(staff_id,action,target,at_time,details) VALUES(?,?,?,UTC_TIMESTAMP(3),?)",
    [id, action, target, JSON.stringify(details)],
  );
}
const cookie = "erka_session";
export async function staff(r: NextRequest) {
  const token = r.cookies.get(cookie)?.value;
  if (!token) fail(401, "login");
  const [user] = await rows<Staff>(
    "SELECT s.id,s.username,s.role FROM staff s JOIN sessions t ON s.id=t.staff_id WHERE t.digest=? AND s.active=1 AND t.expires_at>UTC_TIMESTAMP()",
    [hash(token)],
  );
  if (!user) fail(401, "login");
  return user;
}
export async function login(
  r: NextRequest,
  username: string,
  password: string,
  code: string,
) {
  await throttle(r, "login", 25);
  await throttle(r, "login:" + username.toLowerCase(), 8);
  const [u] = await rows<Staff & { credential: string; otp: string | null }>(
    "SELECT * FROM staff WHERE username=? AND active=1",
    [username],
  );
  const pass = await credential(password, u?.credential.split(":")[0]);
  if (
    !u ||
    u.credential.startsWith("setup-") ||
    !timingSafeEqual(Buffer.from(pass), Buffer.from(u.credential)) ||
    (!u.otp &&
      !local() &&
      !(u.otp === null && u.username === "erka-admin" && u.role === "admin"))
  )
    fail(401, "login");
  const token = randomBytes(32).toString("hex");
  await transaction(async (c) => {
    // Serialize login with password resets so an old password cannot open a new session.
    const [current] = await rows<{ credential: string; otp: string | null }>(
      "SELECT credential,otp FROM staff WHERE id=? AND active=1 AND role=? AND username=? FOR UPDATE",
      [u.id, u.role, u.username],
      c,
    );
    if (
      !current ||
      current.credential !== u.credential ||
      current.otp !== u.otp
    )
      fail(401, "login");
    if (u.otp) {
      const now = Date.now(),
        delta = otp(u.username, u.otp).validate({
          token: code,
          timestamp: now,
          window: 1,
        });
      if (delta === null) fail(401, "login");
      const step = Math.floor(now / 30000) + delta;
      const [res] = await c.execute<import("mysql2").ResultSetHeader>(
        "UPDATE staff SET last_step=? WHERE id=? AND last_step<?",
        [step, u.id, step],
      );
      if (!res.affectedRows) fail(401, "login");
    }
    await c.execute(
      "INSERT INTO sessions VALUES(?,?,UTC_TIMESTAMP()+INTERVAL 8 HOUR)",
      [hash(token), u.id],
    );
    await audit(c, u.id, "login", u.username);
  });
  const response = NextResponse.json({ ok: true });
  response.cookies.set(cookie, token, {
    httpOnly: true,
    secure: !local(),
    sameSite: "strict",
    path: "/",
    maxAge: 28800,
  });
  return response;
}
export async function logout(r: NextRequest) {
  await db().execute("DELETE FROM sessions WHERE digest=?", [
    hash(r.cookies.get(cookie)?.value || ""),
  ]);
  const response = NextResponse.json({ ok: true });
  response.cookies.delete(cookie);
  return response;
}

export async function changePassword(
  r: NextRequest,
  current: string,
  next: string,
  setup?: string,
) {
  const user = setup ? null : await staff(r);
  await throttle(r, "password:" + (user?.id ?? "setup"), 8);
  if (!validPassword(next) || current === next) fail(422, "password");
  const [account] = await rows<
    Staff & { credential: string; otp: string | null }
  >(
    user
      ? "SELECT * FROM staff WHERE id=? AND active=1"
      : "SELECT * FROM staff WHERE username=? AND active=1",
    [user?.id ?? "erka-admin"],
  );
  if (!account) fail(403, "password");
  const [salt] = account.credential.split(":");
  if (setup) {
    if (
      account.username !== "erka-admin" ||
      account.role !== "admin" ||
      account.otp !== null ||
      !/^setup-\d+$/.test(salt) ||
      Number(salt.slice(6)) <= Date.now()
    )
      fail(403, "password");
  } else if (salt.startsWith("setup-")) fail(403, "password");
  const expected = await credential(
    setup ? setup + ":" + current : current,
    salt,
  );
  if (!timingSafeEqual(Buffer.from(expected), Buffer.from(account.credential)))
    fail(403, "password");
  const value = await credential(next);
  await transaction(async (c) => {
    const [result] = await c.execute<import("mysql2").ResultSetHeader>(
      "UPDATE staff SET credential=? WHERE id=? AND active=1 AND role=? AND BINARY credential=?",
      [value, account.id, account.role, account.credential],
    );
    if (!result.affectedRows) fail(403, "password");
    await c.execute("DELETE FROM sessions WHERE staff_id=?", [account.id]);
    await audit(
      c,
      account.id,
      setup ? "password_setup" : "password_changed",
      account.username,
    );
  });
  const response = NextResponse.json({ ok: true });
  response.cookies.delete(cookie);
  return response;
}
