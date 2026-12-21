// Provision only runtime settings. Migration credentials stay in a separate file.
const { randomBytes } = require("node:crypto");
const { existsSync, readFileSync, writeFileSync } = require("node:fs");
const { parseEnv } = require("node:util");
const [file, mode] = process.argv.slice(2);
function check(condition, message) {
  if (!condition) {
    console.error(message);
    process.exit(1);
  }
}
const origin = (s) => {
  try {
    return s.startsWith("https://") && new URL(s).origin === s;
  } catch {
    return false;
  }
};
if (mode === "init" && !existsSync(file)) {
  const url = process.env.APP_ORIGIN;
  check(
    origin(url),
    "Set APP_ORIGIN=https://your.domain without a trailing slash",
  );
  const key = () => randomBytes(32).toString("hex");
  writeFileSync(
    file,
    [
      "DB_HOST=127.0.0.1",
      "DB_PORT=3306",
      "DB_NAME=erka",
      "DB_USERNAME=erka_app",
      "DB_PASSWORD=Er9_" + key(),
      "ERKA_CREATE_USER_HOST=localhost",
      "RATE_SECRET=" + key(),
      "APP_ORIGIN=" + url,
      "ERKA_LOCAL=0",
      "TRUST_PROXY=1",
      "",
    ].join("\n"),
    { mode: 0o600, flag: "wx" },
  );
}
check(existsSync(file), "Missing runtime.env. See docs/DEPLOYMENT.md");
const cfg = parseEnv(readFileSync(file, "utf8"));
check(
  cfg.ERKA_LOCAL === "0" &&
    origin(cfg.APP_ORIGIN) &&
    cfg.RATE_SECRET?.length >= 32,
  "Check ERKA_LOCAL, APP_ORIGIN and RATE_SECRET",
);
check(
  !cfg.ERKA_MIGRATOR_FILE && !cfg.ERKA_BACKUP_DIR,
  "Keep migration settings separate from runtime.env",
);
