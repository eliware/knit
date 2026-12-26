import { jest } from "@jest/globals";
import verifySchema from "../../../src/backend/database/migrate.mjs";

test("accepts the applied @eliware/knit schema version", async () => {
  const pool = { execute: jest.fn().mockResolvedValue([[{ version: 1 }], []]) };
  await expect(verifySchema(pool)).resolves.toBe(true);
  expect(pool.execute).toHaveBeenCalledWith(
    "SELECT version FROM schema_migrations WHERE version = 1 LIMIT 1",
  );
});

test("requires schema.sql when version 1 is missing", async () => {
  const pool = { execute: jest.fn().mockResolvedValue([[], []]) };
  await expect(verifySchema(pool)).rejects.toThrow(
    "Apply schema.sql to the @eliware/knit MariaDB database first",
  );
});

test("reports missing migration tables with a schema setup message", async () => {
  const error = Object.assign(new Error("Table does not exist"), { code: "ER_NO_SUCH_TABLE" });
  const pool = { execute: jest.fn().mockRejectedValue(error) };
  await expect(verifySchema(pool)).rejects.toMatchObject({
    message: "Apply schema.sql to the @eliware/knit MariaDB database first",
    cause: error,
  });
});
