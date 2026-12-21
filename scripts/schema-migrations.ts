import type { Connection, RowDataPacket } from "mysql2/promise";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { pages, brands } from "../src/content.json";
import { group } from "../src/model";

const dir = "database/migrations/";
type Key = { columns: string[]; isUnique?: boolean };
type Table = {
  columns: Record<
    string,
    { type: string; notNull: boolean; autoincrement: boolean }
  >;
  foreignKeys: Record<
    string,
    { columnsFrom: string[]; columnsTo: string[]; tableTo: string }
  >;
  indexes: Record<string, Key>;
  uniqueConstraints: Record<string, Key>;
  compositePrimaryKeys: Record<string, Key>;
};
export function journal() {
  const entries: { idx: number; tag: string }[] = JSON.parse(
    readFileSync(dir + "meta/_journal.json", "utf8"),
  ).entries;
  if (entries[0]?.tag !== "0000_baseline") throw Error("Missing baseline");
  return entries.map(({ idx, tag }, i) => {
    if (idx !== i || !/^\d+_[\w-]+$/.test(tag)) throw Error("Migration order");
    const sql = readFileSync(dir + tag + ".sql", "utf8").replaceAll(
      "\r\n",
      "\n",
    );
    return {
      idx,
      tag,
      digest: createHash("sha256").update(sql).digest("hex"),
      statements: sql
        .split("--> statement-breakpoint")
        .map((x) => x.trim())
        .filter(Boolean),
    };
  });
}
async function query(c: Connection, sql: string) {
  return (await c.query<RowDataPacket[]>(sql))[0];
}
export async function verifySchema(c: Connection, idx: number) {
  const tables: Record<string, Table> = JSON.parse(
    readFileSync(
      dir + "meta/" + String(idx).padStart(4, "0") + "_snapshot.json",
      "utf8",
    ),
  ).tables;
  const cols = await query(
    c,
    "SELECT TABLE_NAME t,COLUMN_NAME n,COLUMN_TYPE typ,IS_NULLABLE nullable,EXTRA extra FROM information_schema.columns WHERE table_schema=DATABASE()",
  );
  const keys = await query(
    c,
    "SELECT TABLE_NAME t, INDEX_NAME n, NON_UNIQUE nu, GROUP_CONCAT(COLUMN_NAME ORDER BY SEQ_IN_INDEX) cols FROM information_schema.statistics WHERE table_schema=DATABASE() GROUP BY TABLE_NAME,INDEX_NAME,NON_UNIQUE",
  );
  const relations = await query(
    c,
    "SELECT TABLE_NAME t,CONSTRAINT_NAME n,REFERENCED_TABLE_NAME dest,GROUP_CONCAT(COLUMN_NAME ORDER BY ORDINAL_POSITION) src_cols,GROUP_CONCAT(REFERENCED_COLUMN_NAME ORDER BY ORDINAL_POSITION) dest_cols FROM information_schema.key_column_usage WHERE table_schema=DATABASE() AND REFERENCED_TABLE_NAME IS NOT NULL GROUP BY TABLE_NAME,CONSTRAINT_NAME,REFERENCED_TABLE_NAME",
  );
  for (const [name, table] of Object.entries(tables)) {
    const fields = cols.filter((x) => x.t === name);
    if (fields.length !== Object.keys(table.columns).length)
      throw Error("Unexpected columns: " + name);
    for (const [field, col] of Object.entries(table.columns)) {
      const actual = fields.find((x) => x.n === field);
      if (
        !actual ||
        actual.typ !== col.type.replace(/^boolean$/, "tinyint(1)") ||
        col.notNull !== (actual.nullable === "NO") ||
        !!col.autoincrement !== actual.extra.includes("auto_increment")
      )
        throw Error("Column mismatch: " + name + "." + field);
    }
    const check = (n: string, columns: string[], unique: boolean) => {
      if (
        !keys.some(
          (k) =>
            k.t === name &&
            k.n === n &&
            k.cols === columns.join(",") &&
            Boolean(k.nu) !== unique,
        )
      )
        throw Error("Index mismatch: " + name + "." + n);
    };
    for (const key of Object.values(table.compositePrimaryKeys))
      check("PRIMARY", key.columns, true);
    for (const [n, key] of Object.entries(table.uniqueConstraints))
      check(n, key.columns, true);
    for (const [n, key] of Object.entries(table.indexes))
      check(n, key.columns, !!key.isUnique);
    for (const [n, f] of Object.entries(table.foreignKeys))
      if (
        !relations.some(
          (k) =>
            k.t === name &&
            k.n === n &&
            k.dest === f.tableTo &&
            k.src_cols === f.columnsFrom.join(",") &&
            k.dest_cols === f.columnsTo.join(","),
        )
      )
        throw Error("Foreign key mismatch: " + name + "." + n);
  }
}
async function seed(c: Connection, versions: number[]) {
  if (!versions.includes(1)) {
    for (const [i, p] of pages.entries()) {
      await c.execute(
        "INSERT INTO pages(code,slug_tr,slug_en,content) VALUES(?,?,?,?)",
        [p.id, ...p.url, JSON.stringify(p.rows)],
      );
      if (i >= 21)
        await c.execute(
          "INSERT INTO categories(id,code,group_id,name_tr,name_en) VALUES(?,?,?,?,?)",
          [i, p.id, group(i), ...p.name],
        );
    }
    for (const brand of brands)
      await c.execute("INSERT INTO brands(name,published) VALUES(?,1)", [
        brand,
      ]);
    await c.query("INSERT INTO migrations VALUES(1,UTC_TIMESTAMP())");
  }
  if (!versions.includes(2)) {
    for (const p of pages.filter((p) =>
      ["P12", "P14", "P15", "P16"].includes(p.id),
    ))
      await c.execute(
        "UPDATE pages SET content=? WHERE code=? AND revision=1",
        [JSON.stringify(p.rows), p.id],
      );
    await c.query("INSERT INTO migrations VALUES(2,UTC_TIMESTAMP())");
  }
}
export async function migrate(
  c: Connection,
  options: { status?: boolean; backup?: () => void } = {},
) {
  const [{ locked }] = await query(
    c,
    "SELECT GET_LOCK(CONCAT(DATABASE(),':schema'),30) locked",
  );
  if (!locked) throw Error("Migration lock busy");
  try {
    const plan = journal();
    const tables = (
      await query(
        c,
        "SELECT TABLE_NAME t FROM information_schema.tables WHERE table_schema=DATABASE()",
      )
    ).map((t) => t.t);
    const versions = tables.includes("migrations")
      ? (await query(c, "SELECT version FROM migrations")).map((v) => v.version)
      : [];
    const applied = tables.includes("schema_history")
      ? await query(c, "SELECT * FROM schema_history ORDER BY seq")
      : [];
    if (
      !applied.length &&
      !versions.includes(1) &&
      tables.some((t) => !["migrations", "schema_history"].includes(t))
    )
      throw Error(
        "Unrecognized database. Initial installation requires an empty schema.",
      );
    for (const [i, row] of applied.entries()) {
      if (
        row.seq !== i ||
        row.tag !== plan[i]?.tag ||
        row.digest !== plan[i]?.digest ||
        !row.completed
      )
        throw Error("Diverged or interrupted migration: " + row.tag);
    }
    if (applied.length || versions.includes(1))
      await verifySchema(c, Math.max(0, applied.length - 1));
    const pending = plan.slice(applied.length);
    console.log(
      "Applied:",
      applied.length,
      "Pending:",
      pending.map((p) => p.tag).join(", ") || "none",
    );
    if (options.status || !pending.length) return;
    if (tables.length) options.backup?.();
    await c.query(
      "CREATE TABLE IF NOT EXISTS migrations(version INT PRIMARY KEY, applied_at DATETIME NOT NULL)",
    );
    await c.query(
      "CREATE TABLE IF NOT EXISTS schema_history(seq INT PRIMARY KEY,tag VARCHAR(255) UNIQUE NOT NULL,digest CHAR(64) NOT NULL,completed DATETIME NULL)",
    );
    for (const step of pending) {
      // MySQL DDL implicitly commits. Persist the unfinished marker before any DDL.
      await c.execute(
        "INSERT INTO schema_history(seq,tag,digest) VALUES(?,?,?)",
        [step.idx, step.tag, step.digest],
      );
      if (step.idx !== 0 || !versions.includes(1)) {
        for (const sql of step.statements) await c.query(sql);
      }
      await verifySchema(c, step.idx);
      await c.beginTransaction();
      try {
        if (step.idx === 0) await seed(c, versions);
        await c.execute(
          "UPDATE schema_history SET completed=UTC_TIMESTAMP() WHERE seq=?",
          [step.idx],
        );
        await c.commit();
      } catch (e) {
        await c.rollback();
        throw e;
      }
      console.log("Completed", step.tag);
    }
  } finally {
    await c.query("SELECT RELEASE_LOCK(CONCAT(DATABASE(),':schema'))");
  }
}
