import { createSecureContext } from "node:tls";
import enforceMysqlTlsCertificatePolicy from "./certificate-policy.mjs";
import createMysqlTlsDriverOptions from "./driver-options.mjs";
import validateMysqlTlsOptions from "./validator.mjs";
import parseMysqlTlsJson from "./parser.mjs";

function parseMysqlTlsOptions(value) {
  const ssl = parseMysqlTlsJson(value);
  validateMysqlTlsOptions(ssl);
  enforceMysqlTlsCertificatePolicy(ssl);
  const secureOptions = createMysqlTlsDriverOptions(ssl);
  createSecureContext(secureOptions);
  return { ...secureOptions, rejectUnauthorized: true, verifyIdentity: true };
}

export default parseMysqlTlsOptions;
