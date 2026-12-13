import parseTlsOptions from "../../../../src/backend/database/mysql-tls/options.mjs";

test("returns validated TLS options with verification enabled", () => {
  expect(parseTlsOptions('{"minVersion":"TLSv1.2"}')).toMatchObject({
    minVersion: "TLSv1.2",
    rejectUnauthorized: true,
    verifyIdentity: true,
  });
});
