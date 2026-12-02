import "server-only";
import mysql, { type Pool } from "mysql2/promise";
import type { PoolConnection } from "mysql2";
import { createHash } from "node:crypto";
import { databaseOptions } from "@/lib/db-options";

const globalDb = globalThis as unknown as { charliePool?: Pool; charliePoolConfig?: string };
export function db() {
  const config = createHash("sha256")
    .update(
      JSON.stringify([
        process.env.DB_HOST,
        process.env.DB_PORT,
        process.env.DB_USER,
        process.env.DB_PASSWORD,
        process.env.DB_NAME,
        process.env.DB_SSL,
        process.env.DB_SSL_CA,
        process.env.DB_SSL_CA_PEM,
      ]),
    )
    .digest("hex");
  if (!globalDb.charliePool || globalDb.charliePoolConfig !== config) {
    const options = databaseOptions();
    const previous = globalDb.charliePool;
    globalDb.charliePool = mysql.createPool(options);
    globalDb.charliePoolConfig = config;
    globalDb.charliePool.pool.on("connection", (connection: PoolConnection) => {
      connection.query("SET time_zone = '+00:00'");
    });
    if (previous) void previous.end().catch(() => {});
  }
  return globalDb.charliePool;
}
