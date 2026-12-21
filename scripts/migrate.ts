import { parseEnv } from "node:util";
import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import mysql from "mysql2/promise";
import { config } from "../src/server/db";
import { migrate } from "./schema-migrations";
import { backup } from "./backup";

async function run() {
  const local = process.argv.includes("--local"),
    init = process.argv.includes("--init"),
    status = process.argv.includes("--status");
  const source = local
    ? parseEnv(readFileSync("../culinary-architect/backend/.env", "utf8"))
    : process.env;
  const account =
    process.env.ERKA_MIGRATOR_FILE && !local
      ? parseEnv(readFileSync(process.env.ERKA_MIGRATOR_FILE, "utf8"))
      : null;
  if (account && (!account.DB_USERNAME || !account.DB_PASSWORD))
    throw Error("Set both DB_USERNAME and DB_PASSWORD in migration.env");
  const cfg = config({
    ...source,
    ...(local ? { DB_NAME: "erka" } : {}),
    ...(account
      ? { DB_USERNAME: account.DB_USERNAME, DB_PASSWORD: account.DB_PASSWORD }
      : {}),
  });
  if (local && !["127.0.0.1", "localhost", "::1"].includes(cfg.host))
    throw Error("Local only");
  const bootstrap = !status && (init || (local && !existsSync(".env.local")));
  if (account && (config().user === cfg.user || config().user === "root"))
    throw Error("Separate runtime and migration accounts required");
  const c = await mysql.createConnection({
    ...cfg,
    database: bootstrap ? undefined : "erka",
  });
  try {
    if (bootstrap) {
      const password = local
        ? randomBytes(32).toString("hex")
        : config().password;
      const grantHost = local ? "localhost" : process.env.ERKA_CREATE_USER_HOST;
      if (
        !local &&
        grantHost &&
        (!account ||
          config().user !== "erka_app" ||
          !/^[a-zA-Z0-9.:_-]+$/.test(grantHost))
      )
        throw Error("Invalid bootstrap account or host");
      await c.query(
        "CREATE DATABASE " +
          (local ? "" : "IF NOT EXISTS ") +
          "erka CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci",
      );
      if (grantHost) {
        if (!local && !/^[A-Za-z0-9_-]{24,128}$/.test(password))
          throw Error(
            "Use a random base64url app password (24-128 characters)",
          );
        await c.query(
          "CREATE USER IF NOT EXISTS 'erka_app'@? IDENTIFIED BY ?",
          [grantHost, password],
        );
        await c.query(
          "GRANT SELECT,INSERT,UPDATE,DELETE ON erka.* TO 'erka_app'@?",
          [grantHost],
        );
      }
      if (local)
        writeFileSync(
          ".env.local",
          [
            "DB_HOST=" + cfg.host,
            "DB_PORT=" + cfg.port,
            "DB_NAME=erka",
            "DB_USERNAME=erka_app",
            "DB_PASSWORD=" + password,
            "ERKA_LOCAL=1",
            "RATE_SECRET=" + randomBytes(32).toString("hex"),
            "",
          ].join("\n"),
          { mode: 0o600, flag: "wx" },
        );
      await c.query("USE erka");
    }
    if (local) {
      const app = config(parseEnv(readFileSync(".env.local", "utf8")));
      if (
        app.host !== cfg.host ||
        app.port !== cfg.port ||
        app.user !== "erka_app"
      )
        throw Error("Local database mismatch");
    }
    if (local || account) {
      const app = local
        ? config(parseEnv(readFileSync(".env.local", "utf8")))
        : config();
      const check = await mysql.createConnection(app);
      await check.end();
    }
    const dir = process.env.ERKA_BACKUP_DIR;
    await migrate(c, {
      status,
      backup: dir ? () => backup(cfg, dir) : undefined,
    });
  } finally {
    await c.end();
  }
}
run().catch((e) => {
  console.error("ERKA migration:", e.code || e.message);
  process.exitCode = 1;
});
