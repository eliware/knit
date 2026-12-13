function createMysqlTlsDriverOptions(ssl) {
  return Object.fromEntries(
    Object.entries(ssl).filter(
      ([name]) => !["rejectUnauthorized", "verifyIdentity"].includes(name),
    ),
  );
}

export default createMysqlTlsDriverOptions;
