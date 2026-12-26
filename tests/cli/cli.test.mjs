import { jest } from "@jest/globals";
import runCli from "../../src/cli/cli.mjs";

test("prints help and version without starting the runtime", async () => {
  const write = jest.fn();
  const setupRuntime = jest.fn();
  expect(await runCli(["--help"], { write, setupRuntime })).toBe(0);
  expect(await runCli(["--version"], { version: "19.0.0", write, setupRuntime })).toBe(0);
  expect(write.mock.calls[0][0]).toContain("Usage:");
  expect(write.mock.calls.at(-1)).toEqual(["19.0.0"]);
  expect(setupRuntime).not.toHaveBeenCalled();
});

test("uses default output writers", async () => {
  const stdout = jest.spyOn(process.stdout, "write").mockReturnValue(true);
  const stderr = jest.spyOn(process.stderr, "write").mockReturnValue(true);
  try {
    expect(await runCli(["unknown"])).toBe(2);
    expect(stderr).toHaveBeenCalledWith("Unknown command or arguments: unknown\n");
    expect(stdout).toHaveBeenCalled();
  } finally {
    stdout.mockRestore();
    stderr.mockRestore();
  }
});

test("reports unsupported commands with exit code 2", async () => {
  const writeError = jest.fn();
  const write = jest.fn();
  expect(await runCli(["unknown"], { write, writeError })).toBe(2);
  expect(writeError).toHaveBeenCalledWith("Unknown command or arguments: unknown");
});

test("lists and inspects runs through the API client", async () => {
  const request = jest.fn(async (path) =>
    path === "/api/runs" ? { runs: [] } : { run: { id: "123" } },
  );
  const write = jest.fn();
  const apiClientFactory = jest.fn(() => request);
  expect(await runCli(["runs"], { apiClientFactory, write })).toBe(0);
  expect(await runCli(["run", "123"], { apiClientFactory, write })).toBe(0);
  expect(request).toHaveBeenNthCalledWith(1, "/api/runs");
  expect(request).toHaveBeenNthCalledWith(2, "/api/runs/123");
});

test("reads and follows logs until a run reaches a final state", async () => {
  const request = jest
    .fn()
    .mockResolvedValueOnce({ steps: [{ position: 1 }], status: "running" })
    .mockResolvedValueOnce({ steps: [{ position: 2 }], status: "succeeded" });
  const wait = jest.fn().mockResolvedValue(undefined);
  const write = jest.fn();
  expect(
    await runCli(["logs", "1", "--follow"], {
      apiClientFactory: () => request,
      wait,
      write,
    }),
  ).toBe(0);
  expect(request).toHaveBeenNthCalledWith(1, "/api/runs/1/logs?after=0");
  expect(request).toHaveBeenNthCalledWith(2, "/api/runs/1/logs?after=1");
  expect(wait).toHaveBeenCalledWith(1000);
  expect(write).toHaveBeenCalledTimes(2);
});

test("uses the default wait interval when following logs", async () => {
  jest.useFakeTimers();
  try {
    const request = jest
      .fn()
      .mockResolvedValueOnce({ steps: [], status: "running" })
      .mockResolvedValueOnce({ steps: [], status: "succeeded" });
    const result = runCli(["logs", "1", "--follow"], {
      apiClientFactory: () => request,
      write: jest.fn(),
    });
    await jest.advanceTimersByTimeAsync(1000);
    await expect(result).resolves.toBe(0);
  } finally {
    jest.useRealTimers();
  }
});

test("reports API errors and removes runtime handlers", async () => {
  const writeError = jest.fn();
  const removeHandlers = jest.fn();
  expect(
    await runCli(["runs"], {
      apiClientFactory: () => async () => {
        throw new Error("@eliware/knit API returned HTTP 401");
      },
      setupRuntime: () => ({ removeHandlers }),
      writeError,
    }),
  ).toBe(1);
  expect(writeError).toHaveBeenCalledWith("@eliware/knit API returned HTTP 401");
  expect(removeHandlers).toHaveBeenCalledTimes(1);
});

test("requires KNIT_API_TOKEN for the default API client", async () => {
  const previous = process.env.KNIT_API_TOKEN;
  delete process.env.KNIT_API_TOKEN;
  try {
    const writeError = jest.fn();
    expect(await runCli(["runs"], { writeError })).toBe(1);
    expect(writeError).toHaveBeenCalledWith(
      "Set KNIT_API_TOKEN before using the @eliware/knit API.",
    );
  } finally {
    if (previous !== undefined) process.env.KNIT_API_TOKEN = previous;
  }
});
