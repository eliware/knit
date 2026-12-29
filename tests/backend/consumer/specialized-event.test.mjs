import { jest } from "@jest/globals";
import __knitModule0 from "../../../src/backend/consumer/specialized-event.mjs";
const { processSpecializedEvent } = __knitModule0;

test("propagates specialized handler errors without finalizing presence", async () => {
  const error = new Error("handler failed");
  const presence = { terminal: jest.fn(), end: jest.fn() };
  const options = {
    event: "issues",
    post: {},
    target: {},
    deliveryId: "delivery-1",
    repository: "eliware/knit",
    log: { info: jest.fn() },
    HandlersMod: { dispatch: jest.fn().mockRejectedValue(error) },
    presence,
  };

  await expect(processSpecializedEvent(options)).rejects.toBe(error);
  expect(presence.terminal).not.toHaveBeenCalled();
  expect(presence.end).not.toHaveBeenCalled();
});

test("keeps specialized events without run storage compatible", async () => {
  await expect(
    processSpecializedEvent({
      event: "issues",
      post: {},
      target: {},
      deliveryId: "delivery-4",
      repository: "eliware/knit",
      log: { info: jest.fn() },
      HandlersMod: { dispatch: jest.fn().mockResolvedValue(true) },
      presence: {},
    }),
  ).resolves.toBe(true);
});

test("records specialized event run status", async () => {
  const runStore = { startRun: jest.fn(), finishRun: jest.fn() };
  await processSpecializedEvent({
    event: "issues",
    post: {},
    target: {},
    deliveryId: "delivery-1",
    repository: "eliware/knit",
    log: { info: jest.fn() },
    HandlersMod: { dispatch: jest.fn().mockResolvedValue(true) },
    presence: {},
    runId: "run-1",
    runStore,
  });
  expect(runStore.startRun).toHaveBeenCalledWith("run-1");
  expect(runStore.finishRun).toHaveBeenCalledWith("run-1", "succeeded");
});

test("records failed specialized event runs", async () => {
  const runStore = { startRun: jest.fn(), finishRun: jest.fn() };
  await processSpecializedEvent({
    event: "issues",
    post: {},
    target: {},
    deliveryId: "delivery-2",
    repository: "eliware/knit",
    log: { info: jest.fn() },
    HandlersMod: { dispatch: jest.fn().mockResolvedValue(false) },
    presence: {},
    runId: "run-2",
    runStore,
  });
  expect(runStore.finishRun).toHaveBeenCalledWith("run-2", "failed");
});

test("marks runs failed when specialized handlers throw", async () => {
  const runStore = { startRun: jest.fn(), finishRun: jest.fn() };
  const error = new Error("failed");
  await expect(
    processSpecializedEvent({
      event: "issues",
      post: {},
      target: {},
      deliveryId: "delivery-3",
      repository: "eliware/knit",
      log: { info: jest.fn() },
      HandlersMod: { dispatch: jest.fn().mockRejectedValue(error) },
      presence: {},
      runId: "run-3",
      runStore,
    }),
  ).rejects.toBe(error);
  expect(runStore.finishRun).toHaveBeenCalledWith("run-3", "failed");
});
