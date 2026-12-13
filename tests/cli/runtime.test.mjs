import { jest } from "@jest/globals";

test("removes signal and error handlers when the CLI runtime closes", async () => {
  const removeErrorHandlers = jest.fn();
  const removeSignalHandlers = jest.fn();
  jest.unstable_mockModule("@eliware/common", () => ({
    registerHandlers: jest.fn(() => ({ removeHandlers: removeErrorHandlers })),
    registerSignals: jest.fn(() => ({ removeHandlers: removeSignalHandlers })),
  }));
  const { default: setupRuntime } = await import("../../src/cli/runtime.mjs?runtime-test");
  const runtime = setupRuntime({ processObj: {}, log: {} });
  const signalOptions = jest
    .mocked((await import("@eliware/common")).registerSignals)
    .mock.calls.at(-1)[0];
  signalOptions.shutdownHook();
  runtime.removeHandlers();
  expect(removeSignalHandlers).toHaveBeenCalledTimes(1);
  expect(removeErrorHandlers).toHaveBeenCalledTimes(2);
});

test("uses the default process for CLI handlers", async () => {
  const { default: setupRuntime } = await import("../../src/cli/runtime.mjs?default-runtime-test");
  const runtime = setupRuntime();
  runtime.removeHandlers();
});
