function validateMysqlTlsOptions(ssl) {
  if (!ssl || typeof ssl !== "object" || Array.isArray(ssl)) {
    throw new Error("MYSQL_URL ssl parameter must contain a TLS options object");
  }
  if (
    ("rejectUnauthorized" in ssl && typeof ssl.rejectUnauthorized !== "boolean") ||
    ("verifyIdentity" in ssl && typeof ssl.verifyIdentity !== "boolean")
  ) {
    throw new Error("MYSQL_URL TLS verification options must be booleans");
  }
  const allowed = new Set([
    "pfx",
    "key",
    "passphrase",
    "cert",
    "ca",
    "crl",
    "ciphers",
    "minVersion",
    "maxVersion",
    "secureProtocol",
    "secureOptions",
    "ecdhCurve",
    "sigalgs",
    "sessionIdContext",
    "rejectUnauthorized",
    "verifyIdentity",
  ]);
  for (const name of Object.keys(ssl))
    if (!allowed.has(name)) throw new Error(`MYSQL_URL TLS option is not supported: ${name}`);
  const stringOptions = new Set([
    "passphrase",
    "ciphers",
    "minVersion",
    "maxVersion",
    "secureProtocol",
    "ecdhCurve",
    "sigalgs",
    "sessionIdContext",
  ]);
  const certificateOptions = new Set(["pfx", "key", "cert", "ca", "crl"]);
  for (const [name, option] of Object.entries(ssl)) {
    if (stringOptions.has(name) && typeof option !== "string") {
      throw new Error(`MYSQL_URL TLS option ${name} must be a string`);
    }
    if (
      certificateOptions.has(name) &&
      !(
        typeof option === "string" ||
        (Array.isArray(option) && Array.from(option).every((item) => typeof item === "string"))
      )
    ) {
      throw new Error(`MYSQL_URL TLS option ${name} must be a string or an array of strings`);
    }
    if (name === "secureOptions" && (!Number.isSafeInteger(option) || option < 0)) {
      throw new Error("MYSQL_URL TLS option secureOptions must be a non-negative integer");
    }
  }
}

export default validateMysqlTlsOptions;
