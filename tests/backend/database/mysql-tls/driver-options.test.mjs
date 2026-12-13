import createTlsDriverOptions from "../../../../src/backend/database/mysql-tls/driver-options.mjs";

test("omits caller supplied TLS verification flags", () => {
  expect(
    createTlsDriverOptions({
      ca: "certificate",
      rejectUnauthorized: false,
      verifyIdentity: false,
    }),
  ).toEqual({ ca: "certificate" });
});
