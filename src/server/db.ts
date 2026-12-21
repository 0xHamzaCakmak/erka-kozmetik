import mysql, {
  type Pool,
  type PoolConnection,
  type RowDataPacket,
} from "mysql2/promise";
import { readFileSync } from "node:fs";
export function config(env: NodeJS.ProcessEnv = process.env) {
  const u = env.DATABASE_URL ? new URL(env.DATABASE_URL) : null;
  const host = env.DB_HOST || u?.hostname;
  const user = env.DB_USERNAME || decodeURIComponent(u?.username || "");
  const password = env.DB_PASSWORD || decodeURIComponent(u?.password || "");
  const database = env.DB_NAME || u?.pathname.slice(1);
  if (
    !host ||
    !user ||
    !password ||
    database !== "erka" ||
    (u && u.protocol !== "mysql:")
  )
    throw Error("ERKA MySQL configuration missing or wrong database");
  const local = ["localhost", "127.0.0.1", "::1"].includes(host);
  return {
    host,
    user,
    password,
    database,
    port: Number(env.DB_PORT || u?.port || 3306),
    charset: "utf8mb4",
    timezone: "Z",
    connectTimeout: 5000,
    allowPublicKeyRetrieval: local && !env.DB_SERVER_PUBLIC_KEY_FILE,
    serverPublicKey: env.DB_SERVER_PUBLIC_KEY_FILE
      ? readFileSync(env.DB_SERVER_PUBLIC_KEY_FILE, "utf8")
      : undefined,
    ssl:
      !local || env.DB_SSL_CA
        ? {
            rejectUnauthorized: true,
            verifyIdentity: true,
            ca: env.DB_SSL_CA ? readFileSync(env.DB_SSL_CA) : undefined,
          }
        : undefined,
  };
}
const ctx = globalThis as typeof globalThis & { erkaPool?: Pool };
export function db() {
  if (!ctx.erkaPool) {
    const options = config();
    if (options.user === "root") throw Error("Use an ERKA service account");
    ctx.erkaPool = mysql.createPool({
      ...options,
      connectionLimit: 8,
      queueLimit: 100,
    });
  }
  return ctx.erkaPool;
}
export async function rows<T>(
  sql: string,
  params: unknown[] = [],
  c: Pool | PoolConnection = db(),
): Promise<T[]> {
  const [result] = await c.query<RowDataPacket[]>(sql, params);
  return result as T[];
}
export async function transaction<T>(fn: (c: PoolConnection) => Promise<T>) {
  const c = await db().getConnection();
  try {
    await c.beginTransaction();
    const value = await fn(c);
    await c.commit();
    return value;
  } catch (e) {
    await c.rollback();
    throw e;
  } finally {
    c.release();
  }
}
