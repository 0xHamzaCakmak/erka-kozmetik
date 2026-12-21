import { defineConfig } from "drizzle-kit";
// Generation is offline. Only the dedicated migration runner connects to MySQL.
export default defineConfig({
  dialect: "mysql",
  schema: "./database/schema.ts",
  out: "./database/migrations",
  breakpoints: true,
  strict: true,
});
