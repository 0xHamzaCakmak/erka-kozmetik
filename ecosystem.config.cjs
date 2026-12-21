const { join } = require("node:path");
const root = process.env.ERKA_HOME;
const common = {
  cwd: join(root, "current"),
  script: process.execPath,
  interpreter: "none",
  exec_mode: "fork",
  instances: 1,
  kill_timeout: 15000,
  env: { NODE_ENV: "production" },
};
const env = "--env-file=" + join(root, "shared", "runtime.env");
module.exports = {
  apps: [
    {
      ...common,
      name: "erka-web",
      args: [
        env,
        "node_modules/next/dist/bin/next",
        "start",
        "-H",
        "127.0.0.1",
        "-p",
        process.env.ERKA_PORT || "3124",
      ],
    },
    { ...common, name: "erka-worker", args: [env, "scripts/worker-loop.cjs"] },
  ],
};
