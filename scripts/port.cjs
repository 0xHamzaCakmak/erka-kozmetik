const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const net = require("node:net");
const path = require("node:path");

function available(port) {
  return new Promise((resolve, reject) => {
    const s = net.createServer();
    s.once("error", (e) =>
      e.code === "EADDRINUSE" ? resolve(false) : reject(e),
    );
    s.listen(port, "127.0.0.1", () => s.close(() => resolve(true)));
  });
}
async function select(file, requested, reserved, owned) {
  const saved = fs.existsSync(file) && fs.readFileSync(file, "utf8").trim();
  const fixed = saved || requested;
  if (
    (saved && requested && saved !== requested) ||
    (fixed &&
      (!/^[1-9]\d{0,4}$/.test(fixed) || +fixed < 1024 || +fixed > 65535))
  )
    throw Error("Check ERKA_PORT and shared/port");
  for (let p = Number(fixed || 3124); p <= Number(fixed || 3199); p++) {
    if (reserved.has(p)) continue;
    if (owned(p) || (await available(p))) {
      if (!saved) fs.writeFileSync(file, p + "\n", { flag: "wx", mode: 0o600 });
      return p;
    }
  }
  throw Error("ERKA port unavailable. No process stopped.");
}
function main() {
  const run = (cmd, ...args) =>
    execFileSync(cmd, args, {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      maxBuffer: 8388608,
    });
  const home = fs.realpathSync(process.env.ERKA_HOME);
  const file = path.join(home, "shared", "port");
  const apps = JSON.parse(run("pm2", "jlist"));
  for (const { name, pm2_env: env } of apps) {
    if (!["erka-web", "erka-worker"].includes(name)) continue;
    const cwd = env.pm_cwd || "";
    if (
      cwd !== path.join(home, "current") &&
      !cwd.startsWith(path.join(home, "releases") + "/")
    )
      throw Error("Another PM2 project uses " + name);
  }
  const web = apps.find((a) => a.name === "erka-web");
  const owned = (p) => {
    const listeners = run("ss", "-H", "-ltnp", "sport", "=", ":" + p)
      .trim()
      .split("\n");
    return Boolean(
      web?.pid &&
      listeners.length === 1 &&
      listeners[0].includes("127.0.0.1:" + p + " ") &&
      listeners[0].includes("pid=" + web.pid + ","),
    );
  };
  if (process.argv[2] === "--verify") {
    if (!owned(Number(fs.readFileSync(file, "utf8"))))
      throw Error("ERKA listener mismatch");
    return;
  }
  const reserved = new Set();
  if (process.env.ERKA_NGINX_CHECK === "1") {
    for (const block of run("nginx", "-T").split(/^# configuration file /m)) {
      if (
        block.startsWith("/etc/nginx/conf.d/erkakozmetik.com.conf:") &&
        block.includes("# managed by ERKA vps.sh")
      )
        continue;
      if (/^\s*server_name\s+[^;]*\berkakozmetik\.com\b/im.test(block))
        throw Error("Existing ERKA nginx host");
      for (const m of block.matchAll(
        /(?:127\.0\.0\.1|localhost|\[::1\]|0\.0\.0\.0):(\d+)/g,
      ))
        reserved.add(+m[1]);
    }
  }
  return select(file, process.env.ERKA_PORT, reserved, owned).then((p) =>
    console.log(p),
  );
}
module.exports = { select };
if (require.main === module)
  Promise.resolve()
    .then(main)
    .catch((e) => {
      console.error(
        e.code || e instanceof SyntaxError
          ? "Check pm2, ss, nginx and shared/port"
          : e.message,
      );
      process.exitCode = 1;
    });
