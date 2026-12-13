import parseMysqlOptions from "../../../src/backend/database/mysql-options.mjs";

test("parses a MariaDB URL with encoded credentials", () => {
  expect(parseMysqlOptions("mysql://knit:p%40ss@db.example:3307/knit")).toMatchObject({
    host: "db.example",
    port: 3307,
    user: "knit",
    password: "p@ss",
    database: "knit",
    waitForConnections: true,
    connectionLimit: 10,
    timezone: "Z",
    dateStrings: true,
  });
});

test("requires verified TLS for production connections", () => {
  expect(() =>
    parseMysqlOptions("mysql://knit:password@db.example/knit", { production: true }),
  ).toThrow("Set verified TLS options in MYSQL_URL");
  const tls = encodeURIComponent(JSON.stringify({ minVersion: "TLSv1.2" }));
  expect(
    parseMysqlOptions(`mysql://knit:password@db.example/knit?ssl=${tls}`, { production: true }).ssl,
  ).toMatchObject({ rejectUnauthorized: true, verifyIdentity: true });
});

test("rejects duplicate TLS parameters and disabled certificate checks", () => {
  expect(() =>
    parseMysqlOptions("mysql://knit:password@db.example/knit?ssl=%7B%7D&ssl=%7B%7D"),
  ).toThrow("ssl parameter must appear only once");
  const disabled = encodeURIComponent(JSON.stringify({ rejectUnauthorized: false }));
  expect(() => parseMysqlOptions(`mysql://knit:password@db.example/knit?ssl=${disabled}`)).toThrow(
    "TLS certificate checks must remain enabled",
  );
});

test("rejects invalid URLs and missing connection fields", () => {
  expect(() => parseMysqlOptions("https://knit:password@db.example/knit")).toThrow(
    "MYSQL_URL must use mysql:",
  );
  expect(() => parseMysqlOptions("mysql:///knit")).toThrow("must include a database host");
  expect(() => parseMysqlOptions("mysql://db.example/knit")).toThrow(
    "must include a username and password",
  );
  expect(() => parseMysqlOptions("mysql://knit:password@db.example/")).toThrow(
    "must include a database name",
  );
});
