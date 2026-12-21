const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const net = require("node:net");
const path = require("node:path");
const os = require("node:os");
const { parseEnv } = require("node:util");
const { select } = require("../scripts/port.cjs");
const { prepare, endpoint, findSource } = require("../scripts/vps-db.cjs");
test("discover a single nested database env without printing credentials", (t) => {
  const root = dir(t);
  assert.throws(() => findSource(root), /Found: none/);
  fs.mkdirSync(path.join(root, "apps", "api"), { recursive: true });
  const file = path.join(root, "apps", "api", ".env.production");
  fs.writeFileSync(file, "DB_HOST=localhost\nDB_PASSWORD=hidden");
  fs.writeFileSync(path.join(root, ".env"), "PUBLIC_URL=example");
  assert.equal(findSource(root), file);
  fs.writeFileSync(
    path.join(root, ".env"),
    "DATABASE_URL=mysql://user:hidden@localhost/test",
  );
  assert.throws(
    () => findSource(root),
    (e) => e.message.includes("MASAMQR_ENV") && !e.message.includes("hidden"),
  );
});
test("explicit socket mode discovers MySQL port without source env", (t) => {
  const root = dir(t);
  prepare(root, "socket", (sql) =>
    sql === "SELECT @@port;" ? "3308" : "3308\t0\t0\t0",
  );
  assert.equal(
    parseEnv(fs.readFileSync(path.join(root, "runtime.env"), "utf8")).DB_PORT,
    "3308",
  );
  fs.unlinkSync(path.join(root, "migration.env"));
  assert.throws(
    () => prepare(root, "auto"),
    (e) => e.code === "ENOENT" && e.path.endsWith("migration.env"),
  );
});
function dir(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "erka-test-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  return root;
}
test("skip nginx reservations, persist choice and reject occupied port", async (t) => {
  const file = path.join(dir(t), "port");
  const port = await select(file, undefined, new Set([3124]), () => false);
  assert.ok(port > 3124);
  const server = net.createServer();
  await new Promise((resolve, reject) =>
    server.on("error", reject).listen(port, "127.0.0.1", resolve),
  );
  t.after(() => server.close());
  await assert.rejects(
    select(file, undefined, new Set(), () => false),
    /unavailable/,
  );
  assert.equal(
    await select(file, undefined, new Set(), (p) => p === port),
    port,
  );
  assert.ok(
    (await select(file + "2", undefined, new Set([3124]), () => false)) > port,
  );
  await assert.rejects(
    select(file, "9999", new Set(), () => true),
    /ERKA_PORT/,
  );
});
test("local endpoints only", () => {
  assert.equal(
    endpoint({ DATABASE_URL: "mysql://test:example@localhost:3307/sample" }),
    3307,
  );
  for (const env of [
    { DB_HOST: "remote" },
    { DB_HOST: "localhost", DB_NAME: "erka" },
    { DB_HOST: "localhost", DB_PORT: "-1" },
  ])
    assert.throws(() => endpoint(env));
});
test("separate accounts, repeatable setup, no source password in ERKA files", (t) => {
  const root = dir(t),
    source = path.join(root, "source");
  fs.writeFileSync(
    source,
    "DB_HOST=localhost\nDB_PORT=3307\nDB_NAME=sample\nDB_PASSWORD=exampleSecret\n",
  );
  for (const s of ["3306\t0\t0\t0", "3307\t1\t0\t0", "3307\t0\t1\t0"])
    assert.throws(() => prepare(root, source, () => s), /mismatch/);
  prepare(root, source, (sql) => {
    if (sql.startsWith("SELECT")) return "3307\t0\t0\t0";
    assert.doesNotMatch(sql, /exampleSecret|sample|DROP|ALTER USER/);
    assert.match(
      sql,
      /GRANT SELECT,INSERT,UPDATE,DELETE ON erka\.\* TO 'erka_app'/,
    );
  });
  const read = (name) =>
    parseEnv(fs.readFileSync(path.join(root, name + ".env"), "utf8"));
  const app = read("runtime"),
    mig = read("migration");
  assert.equal(app.DB_PORT, "3307");
  assert.equal(app.APP_ORIGIN, "https://erkakozmetik.com");
  assert.notEqual(app.DB_PASSWORD, mig.DB_PASSWORD);
  assert.ok(!JSON.stringify([app, mig]).includes("exampleSecret"));
  prepare(root, "absent", () => assert.fail());
  assert.deepEqual(app, read("runtime"));
});
test("failed grants preserve recovery files and never publish runtime", (t) => {
  const root = dir(t),
    source = path.join(root, "source");
  fs.writeFileSync(source, "DB_HOST=127.0.0.1\n");
  assert.throws(
    () =>
      prepare(root, source, (sql) => {
        if (sql.startsWith("SELECT")) return "3306\t0\t0\t1";
        throw Error("grant failed");
      }),
    /grant failed/,
  );
  assert.ok(fs.existsSync(path.join(root, "pending", "runtime.env")));
  assert.ok(!fs.existsSync(path.join(root, "runtime.env")));
});
