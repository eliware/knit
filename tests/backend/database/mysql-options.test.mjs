import parseMysqlOptions from "../../../src/backend/database/mysql-options.mjs";
const env = {
  MYSQL_HOST: "db.example",
  MYSQL_PORT: "3307",
  MYSQL_USER: "knit",
  MYSQL_PASSWORD: "password",
  MYSQL_DATABASE: "knit",
};
test("parses database settings", () => {
  expect(parseMysqlOptions(env)).toMatchObject({
    host: "db.example",
    port: 3307,
    user: "knit",
    password: "password",
    database: "knit",
  });
  expect(parseMysqlOptions({ ...env, MYSQL_PORT: undefined }).port).toBe(3306);
});
test("requires verified TLS in production", () => {
  expect(() => parseMysqlOptions(env, { production: true })).toThrow("Set MYSQL_SSL");
  expect(parseMysqlOptions({ ...env, MYSQL_SSL: "true" }, { production: true }).ssl).toMatchObject({
    rejectUnauthorized: true,
    verifyIdentity: true,
  });
  expect(() => parseMysqlOptions({ ...env, MYSQL_SSL: "invalid" })).toThrow("Invalid MYSQL_SSL");
});
test("rejects missing settings and invalid ports", () => {
  expect(() => parseMysqlOptions({})).toThrow("Set MYSQL_HOST");
  expect(() => parseMysqlOptions({ ...env, MYSQL_PORT: "0" })).toThrow("Invalid MYSQL_PORT");
  expect(
    parseMysqlOptions({ ...env, MYSQL_SSL: "true", MYSQL_TLS_CA_FILE: "schema.sql" }).ssl.ca,
  ).toContain("schema_migrations");
});

test("reads the process environment by default", () => {
  const original = process.env;
  try {
    process.env = { ...original, ...env, NODE_ENV: "test" };
    expect(parseMysqlOptions().host).toBe(env.MYSQL_HOST);
  } finally {
    process.env = original;
  }
});
