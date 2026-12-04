const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const tls = require("node:tls");
const { databaseOptions } = require("../src/lib/db-options.ts");
const local = {
  DB_HOST: "127.0.0.1",
  DB_PORT: "3306",
  DB_USER: "test-user",
  DB_PASSWORD: "unit-test-only",
  DB_NAME: "test-db",
};
const remote = { ...local, DB_HOST: "db.example.com", DB_PORT: "3306", DB_SSL: "true" };
assert.equal(databaseOptions(local).ssl, undefined);
const options = databaseOptions(remote);
assert.equal(options.port, 3306);
assert.equal(options.ssl.rejectUnauthorized, true);
assert.equal(options.ssl.verifyIdentity, true);
assert.equal(options.ssl.minVersion, "TLSv1.2");
assert.equal(options.multipleStatements, false);
assert.equal(databaseOptions({ ...remote, DB_SSL: undefined }).ssl, undefined);
assert.equal(databaseOptions({ ...remote, DB_SSL: "false" }).ssl, undefined);
assert.throws(() => databaseOptions({ ...remote, DB_SSL: "invalid" }), /DB_SSL/);
assert.throws(() => databaseOptions({ ...remote, DB_PASSWORD: "" }), /DB_PASSWORD/);
for (const port of ["NaN", "0", "65536"])
  assert.throws(() => databaseOptions({ ...remote, DB_PORT: port }), /DB_PORT/);
assert.throws(
  () => databaseOptions({ ...remote, DB_HOST: remote.DB_HOST + "\\" }),
  /trailing backslash/,
);
const directory = fs.mkdtempSync(path.join(os.tmpdir(), "db-options-"));
const certificatePath = path.join(directory, "root.pem");
try {
  const certificate = tls.rootCertificates[0];
  fs.writeFileSync(certificatePath, certificate);
  const fromPath = databaseOptions({ ...remote, DB_SSL_CA: certificatePath });
  assert.equal(fromPath.ssl.ca, certificate);
  tls.createSecureContext(fromPath.ssl);
  const inline = databaseOptions({
    ...remote,
    DB_SSL_CA_PEM: certificate.replace(/\n/g, "\\n"),
    DB_SSL_CA: path.join(directory, "absent.pem"),
  });
  assert.equal(inline.ssl.ca, certificate);
  assert.throws(
    () => databaseOptions({ ...remote, DB_SSL_CA: path.join(directory, "absent.pem") }),
    /could not be read/,
  );
  assert.throws(
    () => databaseOptions({ ...remote, DB_SSL_CA_PEM: "invalid certificate" }),
    /PEM certificate/,
  );
} finally {
  fs.unlinkSync(certificatePath);
  fs.rmdirSync(directory);
}
console.log(
  "PASS: local MySQL, explicit verified TLS, CA file/PEM/system roots, invalid settings. No network requests made.",
);
