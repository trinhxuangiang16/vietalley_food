#!/usr/bin/env node
/**
 * Chay file db/schema.sql truc tiep len Azure MySQL Flexible Server
 * (dung san mysql2 trong apps/web/node_modules, khong can cai MySQL Workbench).
 *
 * Cach chay:
 *   node db/init_db.mjs
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const require = createRequire(path.join(rootDir, "apps", "web", "package.json"));
const mysql = require("mysql2/promise");

function loadDotEnv(filePath) {
  if (!fs.existsSync(filePath)) return;
  const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    const val = line.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) process.env[key] = val;
  }
}

loadDotEnv(path.join(rootDir, ".env"));
loadDotEnv(path.join(rootDir, "apps", "web", ".env.local"));

async function main() {
  const host = process.env.MYSQL_HOST || "movie-booking-db-server.mysql.database.azure.com";
  const port = Number(process.env.MYSQL_PORT || 3306);
  const user = process.env.MYSQL_USER || "movie_admin";
  const password = process.env.MYSQL_PASSWORD;

  if (!password || password === "YOUR_MYSQL_PASSWORD") {
    console.error("ERROR: Vui long dien MYSQL_PASSWORD that vao file vietalley-food-system/.env truoc.");
    process.exit(1);
  }

  const schemaSql = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8");

  console.log(`Dang ket noi toi Azure MySQL: ${host}:${port} (user: ${user})...`);
  const conn = await mysql.createConnection({
    host,
    port,
    user,
    password,
    ssl: process.env.MYSQL_SSL === "false" ? undefined : { rejectUnauthorized: false },
    multipleStatements: true,
  });

  try {
    const [verRows] = await conn.query("SELECT VERSION() AS version");
    console.log("MySQL Server Version:", verRows[0].version);

    console.log("Dang chay db/schema.sql (tao database vietalley_food + 12 bang)...");
    await conn.query(schemaSql);

    const [tables] = await conn.query(
      "SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA = 'vietalley_food' ORDER BY TABLE_NAME"
    );
    console.log(`THANH CONG! Da tao xong ${tables.length} bang trong database vietalley_food:`);
    for (const row of tables) {
      console.log("  -", row.TABLE_NAME);
    }
  } finally {
    await conn.end();
  }
}

main().catch((err) => {
  console.error("LOI KET NOI / NAP SCHEMA:", err.message);
  process.exit(1);
});
