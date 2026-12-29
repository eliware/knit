function mysqlTimestamp(value) {
  return new Date(value).toISOString().replace("T", " ").replace("Z", "");
}

export default mysqlTimestamp;
Object.assign(mysqlTimestamp, { mysqlTimestamp });
