import parseTlsJson from "../../../../src/backend/database/mysql-tls/parser.mjs";

test("parses TLS JSON", () => {
  expect(parseTlsJson('{"minVersion":"TLSv1.2"}')).toEqual({ minVersion: "TLSv1.2" });
});

test("rejects invalid TLS JSON", () => {
  expect(() => parseTlsJson("bad-json")).toThrow("MYSQL_URL ssl parameter must contain valid JSON");
});
