import fs from "node:fs";
import parseMysqlTlsOptions from "./mysql-tls/options.mjs";
function parseMysqlOptions(env = process.env, { production = env.NODE_ENV === "production" } = {}) {
  for (const name of ["MYSQL_HOST", "MYSQL_USER", "MYSQL_PASSWORD", "MYSQL_DATABASE"]) {
    if (!env[name]) throw new Error("Set " + name + " to connect to MariaDB");
  }
  const port = Number(env.MYSQL_PORT || 3306);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid MYSQL_PORT");
  const sslEnabled = env.MYSQL_SSL === "true";
  if (env.MYSQL_SSL && !["true", "false"].includes(env.MYSQL_SSL))
    throw new Error("Invalid MYSQL_SSL");
  if (production && !sslEnabled) throw new Error("Set MYSQL_SSL to true for production MariaDB");
  const options = {
    host: env.MYSQL_HOST,
    port,
    user: env.MYSQL_USER,
    password: env.MYSQL_PASSWORD,
    database: env.MYSQL_DATABASE,
    waitForConnections: true,
    connectionLimit: 10,
    timezone: "Z",
    dateStrings: true,
  };
  if (sslEnabled) {
    options.ssl = parseMysqlTlsOptions('{"minVersion":"TLSv1.2"}');
    if (env.MYSQL_TLS_CA_FILE) options.ssl.ca = fs.readFileSync(env.MYSQL_TLS_CA_FILE, "utf8");
  }
  return options;
}
export default parseMysqlOptions;
Object.assign(parseMysqlOptions, { parseMysqlOptions });
