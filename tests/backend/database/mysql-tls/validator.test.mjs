import validateTlsOptions from "../../../../src/backend/database/mysql-tls/validator.mjs";

test("accepts supported TLS options", () => {
  expect(() => validateTlsOptions({ ca: "certificate", minVersion: "TLSv1.2" })).not.toThrow();
});

test("rejects unsupported TLS options and invalid values", () => {
  expect(() => validateTlsOptions(null)).toThrow("must contain a TLS options object");
  expect(() => validateTlsOptions([])).toThrow("must contain a TLS options object");
  expect(() => validateTlsOptions({ rejectUnauthorized: "false" })).toThrow(
    "TLS verification options must be booleans",
  );
  expect(() => validateTlsOptions({ rejectUnauthorized: true, verifyIdentity: "yes" })).toThrow(
    "TLS verification options must be booleans",
  );
  expect(() => validateTlsOptions({ servername: "db.example" })).toThrow(
    "TLS option is not supported: servername",
  );
  expect(() => validateTlsOptions({ minVersion: 12 })).toThrow(
    "TLS option minVersion must be a string",
  );
  expect(() => validateTlsOptions({ cert: 12 })).toThrow("must be a string or an array");
  expect(() => validateTlsOptions({ ca: ["cert", 12] })).toThrow("must be a string or an array");
  expect(() => validateTlsOptions({ secureOptions: -1 })).toThrow("non-negative integer");
  expect(() => validateTlsOptions({ secureOptions: 1.5 })).toThrow("non-negative integer");
});

test("accepts certificate arrays and secure option flags", () => {
  expect(() => validateTlsOptions({ ca: ["one", "two"], secureOptions: 0 })).not.toThrow();
});
