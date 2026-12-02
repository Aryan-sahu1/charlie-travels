/* Local setup only. Run after schema.sql with a functioning local root account. */
const fs = require("node:fs");
const crypto = require("node:crypto");
const mysql = require("mysql2/promise");
require("@next/env").loadEnvConfig(process.cwd());
(async () => {
  const connection = await mysql.createConnection({ host: "127.0.0.1", user: "root" });
  try {
    let addition = "";
    if (!process.env.DB_PASSWORD) {
      const password = crypto.randomBytes(32).toString("base64url");
      await connection.query(
        "CREATE USER IF NOT EXISTS 'charlie_app'@'localhost' IDENTIFIED BY ?",
        [password],
      );
      await connection.query("ALTER USER 'charlie_app'@'localhost' IDENTIFIED BY ?", [password]);
      await connection.query(
        "GRANT SELECT, INSERT, UPDATE, DELETE ON charlie.* TO 'charlie_app'@'localhost'",
      );
      addition += `\nDB_HOST=127.0.0.1\nDB_PORT=3306\nDB_NAME=charlie\nDB_USER=charlie_app\nDB_PASSWORD=${password}\n`;
      const app = await mysql.createConnection({
        host: "127.0.0.1",
        user: "charlie_app",
        password,
        database: "charlie",
      });
      await app.execute("SELECT 1");
      await app.end();
    }
    if (!process.env.ADMIN_PASSWORD_HASH) {
      const password = crypto.randomBytes(18).toString("base64url");
      const salt = crypto.randomBytes(16).toString("hex");
      const hash = crypto.scryptSync(password, salt, 64).toString("hex");
      addition += `\nADMIN_EMAIL=admin@gmail.com\nADMIN_PASSWORD_HASH=${salt}:${hash}\nADMIN_SESSION_SECRET=${crypto.randomBytes(48).toString("base64url")}\n`;
      fs.mkdirSync(".local-backups", { recursive: true });
      fs.writeFileSync(
        ".local-backups/admin-access.txt",
        `Charlie admin login\nEmail: admin@gmail.com\nPassword: ${password}\n\nKeep this local file private. The application stores only the password hash.\n`,
        { mode: 0o600 },
      );
    }
    if (addition) fs.appendFileSync(".env.local", addition, { mode: 0o600 });
    console.log(
      "Local database credentials and server-side admin authentication configured. No secrets printed.",
    );
  } finally {
    await connection.end();
  }
})().catch((error) => {
  console.error("Setup failed:", error.code || error.name);
  process.exitCode = 1;
});
