import enforceTlsCertificatePolicy from "../../../../src/backend/database/mysql-tls/certificate-policy.mjs";

test("requires certificate and host verification", () => {
  expect(() => enforceTlsCertificatePolicy({ rejectUnauthorized: false })).toThrow(
    "MYSQL_URL TLS certificate checks must remain enabled",
  );
  expect(() => enforceTlsCertificatePolicy({ verifyIdentity: false })).toThrow(
    "MYSQL_URL TLS certificate checks must remain enabled",
  );
  expect(() => enforceTlsCertificatePolicy({})).not.toThrow();
});
