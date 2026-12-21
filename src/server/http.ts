import { createHash, createHmac } from "node:crypto";
import { db, rows } from "./db";
export const hash = (s: string | Buffer) =>
  createHash("sha256").update(s).digest("hex");
export class Failure extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export function fail(status: number, code: string): never {
  throw new Failure(status, code);
}
export function json(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
export async function handle(fn: () => Promise<Response>) {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof Failure) return json({ error: e.message }, e.status);
    console.error(
      "ERKA backend:",
      (e as { code?: string }).code || "unavailable",
    );
    return json({ error: "unavailable" }, 503);
  }
}
export const local = () => process.env.ERKA_LOCAL === "1";
export function origin(r: Request, limit = 64000) {
  const src = r.headers.get("origin");
  if (
    !src ||
    !/^https?:\/\//.test(src) ||
    new URL(src).host !== r.headers.get("host") ||
    !(local()
      ? /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(src)
      : src.startsWith("https://") && src === process.env.APP_ORIGIN)
  )
    fail(403, "origin");
  const length = Number(r.headers.get("content-length"));
  if (!length || length > limit) fail(413, "size");
}
export async function throttle(r: Request, key: string, max: number) {
  const ip =
    process.env.TRUST_PROXY === "1" ? r.headers.get("x-real-ip") : "direct";
  const bucket = createHmac("sha256", process.env.RATE_SECRET!)
    .update(key + "|" + ip + "|" + Math.floor(Date.now() / 600000))
    .digest("hex");
  await db().execute(
    "INSERT INTO throttles VALUES(?,1,UTC_TIMESTAMP()+INTERVAL 20 MINUTE) ON DUPLICATE KEY UPDATE hits=hits+1",
    [bucket],
  );
  const [row] = await rows<{ hits: number }>(
    "SELECT hits FROM throttles WHERE bucket=?",
    [bucket],
  );
  if (row.hits > max) fail(429, "limit");
}
