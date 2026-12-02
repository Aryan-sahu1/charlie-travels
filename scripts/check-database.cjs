// Read-only connection diagnostic. Never prints credentials.
require("@next/env").loadEnvConfig(process.cwd());
const mysql = require("mysql2/promise");
const { databaseOptions } = require("../src/lib/db-options.ts");
(async () => {
  let connection;
  try {
    const options = databaseOptions();
    connection = await mysql.createConnection(options);
    await connection.execute("SELECT 1 AS connected");
    const [rows] = await connection.execute(
      "SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME IN ('blog','seo_management')",
    );
    console.log(
      `Database connection verified${options.ssl ? " with certificate and hostname verification" : ""}.`,
    );
    const tables = new Set(rows.map((row) => row.TABLE_NAME));
    const missing = ["blog", "seo_management"].filter((table) => !tables.has(table));
    if (missing.length) {
      console.error(
        `Missing application tables: ${missing.join(", ")}. Apply the schema to the selected database before publishing.`,
      );
      process.exitCode = 1;
    } else console.log("Both application tables are present.");
  } catch (error) {
    const code = error.code;
    console.error(
      code
        ? `Database check failed (${code}). Check credentials, network access and database name.`
        : error.message,
    );
    process.exitCode = 1;
  } finally {
    if (connection) await connection.end();
  }
})();
