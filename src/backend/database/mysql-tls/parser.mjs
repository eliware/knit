function parseMysqlTlsJson(value) {
  try {
    return JSON.parse(value);
  } catch {
    throw new Error("MYSQL_SSL ssl parameter must contain valid JSON");
  }
}

export default parseMysqlTlsJson;
