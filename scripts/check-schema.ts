import { generateMySQLDrizzleJson } from "drizzle-kit/api";
import { isDeepStrictEqual } from "node:util";
import { readFileSync } from "node:fs";
import * as schema from "../database/schema";
import { journal } from "./schema-migrations";
async function check() {
  const last = journal().at(-1)!;
  const saved = JSON.parse(
    readFileSync(
      "database/migrations/meta/" +
        String(last.idx).padStart(4, "0") +
        "_snapshot.json",
      "utf8",
    ),
  );
  const model = await generateMySQLDrizzleJson(schema);
  if (
    !isDeepStrictEqual(saved.tables, JSON.parse(JSON.stringify(model.tables)))
  ) {
    console.error(
      "Schema changed. Run npm run db:generate -- --name <change> and review the generated SQL.",
    );
    process.exitCode = 1;
  } else console.log("Schema matches", last.tag);
}
check();
