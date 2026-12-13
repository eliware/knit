import parseMysqlTlsOptions from "./mysql-tls/options.mjs";

function parseMysqlOptions(
  connectionUrl,
  { production = process.env.NODE_ENV === "production" } = {},
) {
  if (!connectionUrl) throw new Error("Set MYSQL_URL to connect to MariaDB");
  const url = new URL(connectionUrl);
  if (!new Set(["mysql:", "mysql2:"]).has(url.protocol))
    throw new Error("MYSQL_URL must use mysql: or mysql2:");
  if (!url.hostname) throw new Error("MYSQL_URL must include a database host");
  const user = decodeURIComponent(url.username);
  const password = decodeURIComponent(url.password);
  const database = decodeURIComponent(url.pathname.replace(/^\//u, ""));
  if (!user || !password) throw new Error("MYSQL_URL must include a username and password");
  if (!database) throw new Error("MYSQL_URL must include a database name");
  const options = {
    host: url.hostname,
    port: Number(url.port || 3306),
    user,
    password,
    database,
    waitForConnections: true,
    connectionLimit: 10,
    timezone: "Z",
    dateStrings: true,
  };
  const sslValues = url.searchParams.getAll("ssl");
  if (sslValues.length > 1) throw new Error("MYSQL_URL ssl parameter must appear only once");
  if (sslValues.length === 1) options.ssl = parseMysqlTlsOptions(sslValues[0]);
  else if (production)
    throw new Error("Set verified TLS options in MYSQL_URL for production MariaDB");
  return options;
}

export default parseMysqlOptions;
Object.assign(parseMysqlOptions, { parseMysqlOptions });
