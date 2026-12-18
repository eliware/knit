import createMysqlTlsOptions from "../../../../src/backend/database/mysql-tls/options.mjs";

test("requires verified TLS", () => {
  expect(createMysqlTlsOptions()).toEqual({
    minVersion: "TLSv1.2",
    rejectUnauthorized: true,
    verifyIdentity: true,
  });
});

test("reads the configured certificate authority", () => {
  expect(createMysqlTlsOptions("schema.sql").ca).toContain("schema_migrations");
});
