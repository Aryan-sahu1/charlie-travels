// Node-only configuration, consumed by the server-only database module and CLI.
import { readFileSync } from "node:fs";
import { isAbsolute, resolve } from "node:path";
import type { PoolOptions, SslOptions } from "mysql2";

export function databaseOptions(env: NodeJS.ProcessEnv = process.env): PoolOptions {
  const host = (env.DB_HOST || "127.0.0.1").trim();
  const user = env.DB_USER?.trim();
  const password = env.DB_PASSWORD;
  if (!user || !password || password === "YOUR_TIDB_PASSWORD") {
    throw new Error(
      "Set the real DB_USER and DB_PASSWORD in your server environment. The TiDB password placeholder cannot connect.",
    );
  }
  if (host.includes("\\") || host.includes("://"))
    throw new Error("DB_HOST must be a hostname without a URL prefix or trailing backslash.");
  const tidb = /(?:^|\.)tidbcloud\.com$/i.test(host);
  const port = Number(env.DB_PORT || (tidb ? 4000 : 3306));
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw new Error("DB_PORT must be a valid port number.");
  const sslFlag = env.DB_SSL?.trim().toLowerCase();
  if (sslFlag && sslFlag !== "true" && sslFlag !== "false")
    throw new Error("DB_SSL must be true or false.");
  if (tidb && sslFlag === "false")
    throw new Error("TiDB Cloud requires verified TLS. Set DB_SSL=true.");
  const caPath = env.DB_SSL_CA?.trim();
  const caPem = env.DB_SSL_CA_PEM?.replace(/\\n/g, "\n").trim();
  let ssl: SslOptions | undefined;
  if (tidb || sslFlag === "true" || caPath || caPem) {
    let ca = caPem;
    if (!ca && caPath) {
      try {
        ca = readFileSync(isAbsolute(caPath) ? caPath : resolve(process.cwd(), caPath), "utf8");
      } catch {
        throw new Error(
          "DB_SSL_CA could not be read on this server. Use an accessible certificate path, DB_SSL_CA_PEM, or leave the CA path empty to use Node's trusted certificates.",
        );
      }
    }
    if (ca && !ca.includes("-----BEGIN CERTIFICATE-----"))
      throw new Error("The database CA must contain a PEM certificate.");
    ssl = {
      rejectUnauthorized: true,
      verifyIdentity: true,
      minVersion: "TLSv1.2",
      ...(ca ? { ca } : {}),
    };
  }
  return {
    host,
    port,
    user,
    password,
    database: env.DB_NAME?.trim() || "charlie",
    ssl,
    connectionLimit: 5,
    maxIdle: 5,
    idleTimeout: 60000,
    waitForConnections: true,
    queueLimit: 50,
    connectTimeout: 10000,
    charset: "utf8mb4",
    timezone: "Z",
    dateStrings: true,
    multipleStatements: false,
  };
}
