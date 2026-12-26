import { jest } from "@jest/globals";
import createDatabase from "../../../src/backend/database/create-database.mjs";

test("connects and checks for the applied @eliware/knit schema", async () => {
  const pool = {
    execute: jest
      .fn()
      .mockResolvedValueOnce([[], []])
      .mockResolvedValueOnce([[{ version: 1 }], []]),
    end: jest.fn(),
  };
  const createPoolFunction = jest.fn(() => pool);
  await expect(
    createDatabase({
      environment: {
        MYSQL_HOST: "localhost",
        MYSQL_USER: "knit",
        MYSQL_PASSWORD: "password",
        MYSQL_DATABASE: "knit",
      },
      createPoolFunction,
    }),
  ).resolves.toBe(pool);
  expect(pool.execute).toHaveBeenNthCalledWith(1, "SELECT 1");
  expect(pool.execute).toHaveBeenNthCalledWith(2, expect.stringContaining("schema_migrations"));
  expect(createPoolFunction).toHaveBeenCalledWith(expect.objectContaining({ database: "knit" }));
});

test("closes the pool when the schema check fails", async () => {
  const error = new Error("Database is unavailable");
  const pool = { execute: jest.fn().mockRejectedValue(error), end: jest.fn() };
  await expect(
    createDatabase({
      environment: {
        MYSQL_HOST: "localhost",
        MYSQL_USER: "knit",
        MYSQL_PASSWORD: "password",
        MYSQL_DATABASE: "knit",
      },
      createPoolFunction: () => pool,
    }),
  ).rejects.toBe(error);
  expect(pool.end).toHaveBeenCalledTimes(1);
});

test("requires MYSQL_HOST", async () => {
  await expect(createDatabase({ environment: {}, createPoolFunction: jest.fn() })).rejects.toThrow(
    "Set MYSQL_HOST",
  );
  const previous = process.env.MYSQL_HOST;
  delete process.env.MYSQL_HOST;
  try {
    await expect(createDatabase()).rejects.toThrow("Set MYSQL_HOST");
  } finally {
    if (previous !== undefined) process.env.MYSQL_HOST = previous;
  }
});
