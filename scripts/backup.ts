import { spawnSync } from "node:child_process";
import {
  closeSync,
  openSync,
  mkdirSync,
  mkdtempSync,
  renameSync,
  unlinkSync,
  rmdirSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import type { config } from "../src/server/db";
export function backup(cfg: ReturnType<typeof config>, directory: string) {
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const dest = join(
    directory,
    "erka-" + new Date().toISOString().replace(/[:.]/g, "-") + ".sql",
  );
  const temp = mkdtempSync(join(tmpdir(), "erka-"));
  const options = join(temp, "client.cnf");
  try {
    writeFileSync(
      options,
      "[client]\npassword=" + JSON.stringify(cfg.password) + "\n",
      { mode: 0o600 },
    );
    const out = openSync(dest + ".part", "wx", 0o600);
    try {
      const args = [
        "--defaults-file=" + options,
        "--protocol=TCP",
        "--host=" + cfg.host,
        "--port=" + cfg.port,
        "--user=" + cfg.user,
        "--single-transaction",
        "--quick",
        "--hex-blob",
        "--no-tablespaces",
        "--set-gtid-purged=OFF",
        "--skip-triggers",
      ];
      if (cfg.ssl) args.push("--ssl-mode=VERIFY_IDENTITY");
      if (process.env.DB_SSL_CA) args.push("--ssl-ca=" + process.env.DB_SSL_CA);
      const result = spawnSync(
        process.env.MYSQLDUMP || "mysqldump",
        [...args, cfg.database],
        { stdio: ["ignore", out, "inherit"] },
      );
      if (result.status !== 0)
        throw Error("Backup failed. No migration started.");
    } finally {
      closeSync(out);
    }
    renameSync(dest + ".part", dest);
    console.log("Backup:", dest);
  } finally {
    try {
      unlinkSync(options);
    } finally {
      rmdirSync(temp);
    }
  }
}
