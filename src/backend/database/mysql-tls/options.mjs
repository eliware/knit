import fs from "node:fs";

function createMysqlTlsOptions(caFile) {
  const options = { minVersion: "TLSv1.2", rejectUnauthorized: true, verifyIdentity: true };
  if (caFile) options.ca = fs.readFileSync(caFile, "utf8");
  return options;
}

export default createMysqlTlsOptions;
