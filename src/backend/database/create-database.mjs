import { createPool } from "mysql2/promise";
import parseMysqlOptions from "./mysql-options.mjs";
import verifySchema from "./migrate.mjs";

async function createDatabase({ environment = process.env, createPoolFunction = createPool } = {}) {
  const pool = createPoolFunction(
    parseMysqlOptions(environment.MYSQL_URL, { production: environment.NODE_ENV === "production" }),
  );
  try {
    await pool.execute("SELECT 1");
    await verifySchema(pool);
    return pool;
  } catch (error) {
    await pool.end();
    throw error;
  }
}

export default createDatabase;
Object.assign(createDatabase, { createDatabase, parseMysqlOptions });
