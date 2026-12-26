async function verifySchema(pool) {
  try {
    const [rows] = await pool.execute(
      "SELECT version FROM schema_migrations WHERE version = 1 LIMIT 1",
    );
    if (!rows.length)
      throw new Error("Apply schema.sql to the @eliware/knit MariaDB database first");
    return true;
  } catch (error) {
    if (error.code === "ER_NO_SUCH_TABLE")
      throw new Error("Apply schema.sql to the @eliware/knit MariaDB database first", {
        cause: error,
      });
    throw error;
  }
}

export default verifySchema;
Object.assign(verifySchema, { verifySchema });
