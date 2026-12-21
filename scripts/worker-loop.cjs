const { spawn } = require("node:child_process");
let child,
  timer,
  stopping = false;
function run() {
  child = spawn(process.execPath, ["--import", "tsx", "scripts/worker.ts"], {
    stdio: "inherit",
  });
  child.on("exit", (code) => {
    if (stopping) return;
    if (code) console.error("ERKA worker failed", code);
    timer = setTimeout(run, 60000);
  });
}
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () => {
    stopping = true;
    clearTimeout(timer);
    if (child?.exitCode === null) child.kill("SIGTERM");
  });
run();
