const fs = require("node:fs");
const { join, resolve } = require("node:path");
const { parseEnv } = require("node:util");
const { randomBytes } = require("node:crypto");
const { spawnSync } = require("node:child_process");
const origin = "https://erkakozmetik.com";
function endpoint(env) {
  let u;
  try {
    if (env.DATABASE_URL) u = new URL(env.DATABASE_URL);
  } catch {
    throw Error("Invalid DATABASE_URL");
  }
  const host = env.DB_HOST || u?.hostname;
  const port = Number(env.DB_PORT || u?.port || 3306);
  if (
    !["localhost", "127.0.0.1"].includes(host) ||
    (u && u.protocol !== "mysql:") ||
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535 ||
    [env.DB_NAME, env.DB_DATABASE, u?.pathname.slice(1)].some(
      (n) => n?.toLowerCase() === "erka",
    )
  )
    throw Error("Expected a separate local MySQL database. See docs/VPS.md");
  return port;
}
function sql(input) {
  const r = spawnSync("mysql", ["--protocol=socket", "-u", "root", "-BN"], {
    input,
    encoding: "utf8",
  });
  if (r.status !== 0)
    throw Error(
      "Check MySQL socket administrator access and permissions. See docs/VPS.md",
    );
  return r.stdout.trim();
}
function findSource(root) {
  const candidates = [];
  function visit(dir, depth) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith(".") && !entry.name.startsWith(".env"))
        continue;
      const file = join(dir, entry.name);
      if (
        entry.isDirectory() &&
        depth &&
        !["node_modules", "vendor", "dist", "build", "backups"].includes(
          entry.name,
        )
      ) {
        visit(file, depth - 1);
      } else if (
        entry.isFile() &&
        [
          ".env",
          ".env.production",
          ".env.prod",
          ".env.production.local",
        ].includes(entry.name)
      ) {
        const env = parseEnv(fs.readFileSync(file, "utf8"));
        if (env.DB_HOST || env.DATABASE_URL) candidates.push(file);
      }
    }
  }
  if (fs.existsSync(root)) visit(root, 3);
  if (candidates.length !== 1) {
    throw Error(
      "Expected one MySQL env file under " +
        root +
        ". Found: " +
        (candidates.join(", ") || "none") +
        ". Set MASAMQR_ENV=/absolute/path/.env or use MASAMQR_ENV=socket for local MySQL.",
    );
  }
  return candidates[0];
}
function prepare(shared, source, query = sql) {
  const runtime = join(shared, "runtime.env"),
    migration = join(shared, "migration.env");
  const read = (f) => parseEnv(fs.readFileSync(f, "utf8"));
  if (fs.existsSync(runtime) || fs.existsSync(migration)) {
    const cfg = read(runtime),
      account = read(migration);
    if (
      cfg.APP_ORIGIN !== origin ||
      cfg.DB_NAME !== "erka" ||
      cfg.DB_HOST !== "127.0.0.1" ||
      cfg.DB_USERNAME !== "erka_app" ||
      account.DB_USERNAME !== "erka_migrator" ||
      !account.DB_PASSWORD ||
      !cfg.DB_PASSWORD ||
      cfg.TRUST_PROXY !== "1"
    )
      throw Error("Existing ERKA settings differ. No overwrite.");
    return;
  }
  if (source === "auto") source = findSource(resolve("../masamqr"));
  const port =
    source === "socket"
      ? endpoint({
          DB_HOST: "127.0.0.1",
          DB_PORT: query("SELECT @@port;") || "invalid",
        })
      : endpoint(read(source));
  const status = query(
    "SELECT @@port, (SELECT COUNT(*) FROM information_schema.schemata WHERE schema_name='erka'), (SELECT COUNT(*) FROM mysql.user WHERE User IN ('erka_app','erka_migrator')), @@skip_name_resolve;",
  );
  const [actual, db, users, skip] = status.split("\t");
  if (
    +actual !== port ||
    db !== "0" ||
    users !== "0" ||
    !["0", "1"].includes(skip)
  )
    throw Error(
      "MySQL port mismatch or ERKA database/accounts already exist. No overwrite.",
    );
  const host = skip === "1" ? "127.0.0.1" : "localhost";
  const key = () => randomBytes(32).toString("hex");
  const app = "Er9_" + key(),
    migrator = "Er9_" + key();
  const pending = join(shared, "pending");
  fs.mkdirSync(pending, { mode: 0o700 });
  const save = (name, lines) =>
    fs.writeFileSync(join(pending, name), lines.join("\n") + "\n", {
      flag: "wx",
      mode: 0o600,
    });
  save("runtime.env", [
    "DB_HOST=127.0.0.1",
    "DB_PORT=" + port,
    "DB_NAME=erka",
    "DB_USERNAME=erka_app",
    "DB_PASSWORD=" + app,
    "RATE_SECRET=" + key(),
    "APP_ORIGIN=" + origin,
    "ERKA_LOCAL=0",
    "TRUST_PROXY=1",
  ]);
  save("migration.env", [
    "DB_USERNAME=erka_migrator",
    "DB_PASSWORD=" + migrator,
  ]);
  query(
    [
      "CREATE DATABASE erka CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;",
      "CREATE USER 'erka_app'@'" +
        host +
        "' IDENTIFIED BY '" +
        app +
        "', 'erka_migrator'@'" +
        host +
        "' IDENTIFIED BY '" +
        migrator +
        "';",
      "GRANT SELECT,INSERT,UPDATE,DELETE ON erka.* TO 'erka_app'@'" +
        host +
        "';",
      "GRANT SELECT,INSERT,UPDATE,DELETE,CREATE,INDEX,ALTER,REFERENCES ON erka.* TO 'erka_migrator'@'" +
        host +
        "';",
    ].join("\n"),
  );
  for (const name of ["migration.env", "runtime.env"]) {
    fs.linkSync(join(pending, name), join(shared, name));
    fs.unlinkSync(join(pending, name));
  }
  fs.rmdirSync(pending);
}
module.exports = { prepare, endpoint, findSource };
if (require.main === module) {
  try {
    prepare(...process.argv.slice(2));
  } catch (e) {
    console.error(
      "ERKA MySQL:",
      e.code
        ? [e.code, e.syscall, e.path].filter(Boolean).join(" ")
        : e.message,
    );
    process.exitCode = 1;
  }
}
