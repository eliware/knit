import { jest } from "@jest/globals";

const log = { error: jest.fn() };
const main = jest.fn();
jest.unstable_mockModule("@eliware/common", () => ({ log }));
jest.unstable_mockModule("../../src/backend/main.mjs", () => ({ default: main }));
const { default: start } = await import("../../src/backend/startup.mjs");

test("logs startup errors and exits with status 1", async () => {
  main.mockRejectedValueOnce(new Error("startup failed"));
  const exit = jest.spyOn(process, "exit").mockImplementation(() => undefined);
  try {
    await start();
    expect(log.error).toHaveBeenCalledWith("@eliware/knit could not start", {
      code: undefined,
      message: "startup failed",
    });
    expect(exit).toHaveBeenCalledWith(1);
  } finally {
    exit.mockRestore();
  }
});
