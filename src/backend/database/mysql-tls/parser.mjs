function parseMysqlTlsJson(value) {
  try {
    return JSON.parse(value);
  } catch {
    throw new Error("MYSQL_URL ssl parameter must contain valid JSON");
  }
}

export default parseMysqlTlsJson;
