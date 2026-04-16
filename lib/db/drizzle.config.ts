import { defineConfig } from "drizzle-kit";
import path from "path";

const host = process.env.MYSQL_HOST;
const user = process.env.MYSQL_USER;
const password = process.env.MYSQL_PASSWORD;
const database = process.env.MYSQL_DATABASE;

if (!host || !user || !database) {
  throw new Error("MYSQL_HOST, MYSQL_USER, and MYSQL_DATABASE must be set");
}

export default defineConfig({
  schema: path.join(__dirname, "./src/schema/index.ts"),
  dialect: "mysql",
  dbCredentials: {
    host,
    user,
    password: password ?? "",
    database,
    port: Number(process.env.MYSQL_PORT) || 3306,
  },
});
