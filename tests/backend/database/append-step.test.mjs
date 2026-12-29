import { jest } from "@jest/globals";
import appendStep from "../../../src/backend/database/append-step.mjs";

test("stores a redacted step in order inside a transaction", async () => {
  const connection = {
    beginTransaction: jest.fn().mockResolvedValue(undefined),
    execute: jest
      .fn()
      .mockResolvedValueOnce([[{ id: "run-1" }], []])
      .mockResolvedValueOnce([[{ output_bytes: 0, position: 0 }], []])
      .mockResolvedValueOnce([{ affectedRows: 1 }, []]),
    commit: jest.fn().mockResolvedValue(undefined),
    rollback: jest.fn().mockResolvedValue(undefined),
    release: jest.fn(),
  };
  const pool = { getConnection: jest.fn().mockResolvedValue(connection) };
  await expect(
    appendStep(
      pool,
      "run-1",
      {
        command: "deploy --password=sample-secret",
        status: "succeeded",
        exitCode: null,
        durationMs: 0,
        stdout: "password=sample-secret",
        stderr: "",
      },
      { timestamp: () => "2026-12-13 00:00:00.000", maxOutputBytes: 1000 },
    ),
  ).resolves.toBe(false);
  const storedValues = connection.execute.mock.calls[2][1];
  expect(storedValues[1]).toBe(1);
  expect(storedValues.join(" ")).not.toContain("sample-secret");
  expect(connection.commit).toHaveBeenCalled();
  expect(connection.release).toHaveBeenCalled();
});

test("stores empty optional step text", async () => {
  const connection = {
    beginTransaction: jest.fn(),
    execute: jest
      .fn()
      .mockResolvedValueOnce([[{ id: "run-1" }], []])
      .mockResolvedValueOnce([[{ output_bytes: 0, position: 0 }], []])
      .mockResolvedValueOnce([{ affectedRows: 1 }, []]),
    commit: jest.fn(),
    rollback: jest.fn(),
    release: jest.fn(),
  };
  await appendStep(
    { getConnection: jest.fn().mockResolvedValue(connection) },
    "run-1",
    { command: "", stdout: "", stderr: "", status: "succeeded" },
    { timestamp: () => "2026-12-13 00:00:00.000", maxOutputBytes: 100 },
  );
  expect(connection.execute.mock.calls[2][1].slice(4)).toEqual([null, 0, "", ""]);
});

test("rolls back when the output limit is reached", async () => {
  const connection = {
    beginTransaction: jest.fn().mockResolvedValue(undefined),
    execute: jest
      .fn()
      .mockResolvedValueOnce([[{ id: "run-1" }], []])
      .mockResolvedValueOnce([[{ output_bytes: 0, position: 0 }], []])
      .mockResolvedValueOnce([{ affectedRows: 1 }, []])
      .mockResolvedValueOnce([{ affectedRows: 1 }, []]),
    commit: jest.fn().mockResolvedValue(undefined),
    rollback: jest.fn().mockResolvedValue(undefined),
    release: jest.fn(),
  };
  const pool = { getConnection: jest.fn().mockResolvedValue(connection) };
  await expect(
    appendStep(
      pool,
      "run-1",
      {
        command: "deploy",
        status: "succeeded",
        durationMs: 1,
        stdout: "output",
        stderr: "",
      },
      { timestamp: () => "2026-12-13 00:00:00.000", maxOutputBytes: 1 },
    ),
  ).resolves.toBe(true);
  expect(connection.execute.mock.calls[2][1][2]).toBe("");
  expect(connection.execute.mock.calls[2][1][3]).toBe("failed");
  expect(connection.execute.mock.calls[2][1].slice(6)).toEqual(["", "1"]);
  expect(connection.execute.mock.calls[3][0]).toContain("storage_limit_reached = 1");
  expect(connection.commit).toHaveBeenCalled();
  expect(connection.release).toHaveBeenCalled();
});

test("keeps a multibyte limit marker within the remaining byte allowance", async () => {
  const connection = {
    beginTransaction: jest.fn(),
    execute: jest
      .fn()
      .mockResolvedValueOnce([[{ id: "run-1" }], []])
      .mockResolvedValueOnce([[{ output_bytes: 0, position: 0 }], []])
      .mockResolvedValueOnce([{ affectedRows: 1 }, []])
      .mockResolvedValueOnce([{ affectedRows: 1 }, []]),
    commit: jest.fn(),
    rollback: jest.fn(),
    release: jest.fn(),
  };
  await appendStep(
    { getConnection: jest.fn().mockResolvedValue(connection) },
    "run-1",
    { command: "too long", status: "succeeded", durationMs: 1 },
    { timestamp: () => "2026-12-13 00:00:00.000", maxOutputBytes: 2 },
  );
  const values = connection.execute.mock.calls[2][1];
  expect(Buffer.byteLength(values[7])).toBeLessThanOrEqual(2);
});

test("rolls back when the run is missing and defaults optional step values", async () => {
  const connection = {
    beginTransaction: jest.fn().mockResolvedValue(undefined),
    execute: jest
      .fn()
      .mockResolvedValueOnce([[], []])
      .mockResolvedValueOnce([[{ output_bytes: 0, position: 0 }], []])
      .mockResolvedValueOnce([{ affectedRows: 1 }, []]),
    commit: jest.fn().mockResolvedValue(undefined),
    rollback: jest.fn().mockResolvedValue(undefined),
    release: jest.fn(),
  };
  const pool = { getConnection: jest.fn().mockResolvedValue(connection) };
  await expect(
    appendStep(
      pool,
      "missing",
      { status: "succeeded", durationMs: 0, exitCode: null },
      { timestamp: () => "2026-12-13 00:00:00.000", maxOutputBytes: 100 },
    ),
  ).rejects.toThrow("Run was not found");
  expect(connection.rollback).toHaveBeenCalled();
  expect(connection.release).toHaveBeenCalled();
});
