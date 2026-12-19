import "../../../test-fixtures/silenceConsole.mjs";
import { jest } from "@jest/globals";
import __knitModule0 from "../../../src/backend/publisher/processor.mjs";
const { processPublisherTask } = __knitModule0;
const makeTask = (overrides = {}) => ({
  raw: "raw",
  parsed: "parsed",
  event: "push",
  deliveryId: "delivery",
  log: {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  },
  ...overrides,
});
const makeRecorder = () => {
  const metrics = {
    processed: 0,
    succeeded: 0,
    failed: 0,
    retried: 0,
  };
  return {
    metrics,
    recordMetric: (name) => (metrics[name] += 1),
  };
};
test("sends a successful task once", async () => {
  const task = makeTask();
  const ConsumerMod = {
    consume: jest.fn().mockResolvedValue(true),
  };
  const { metrics, recordMetric } = makeRecorder();
  await processPublisherTask({
    task,
    ConsumerMod,
    recordMetric,
  });
  expect(ConsumerMod.consume).toHaveBeenCalledTimes(1);
  expect(metrics).toEqual({
    processed: 1,
    succeeded: 1,
    failed: 0,
    retried: 0,
  });
});
test("counts and logs a task failure", async () => {
  const task = makeTask();
  const error = new Error("failure");
  const ConsumerMod = {
    consume: jest.fn().mockRejectedValue(error),
  };
  const { metrics, recordMetric } = makeRecorder();
  await processPublisherTask({
    task,
    ConsumerMod,
    recordMetric,
  });
  expect(metrics).toEqual({
    processed: 1,
    succeeded: 0,
    failed: 1,
    retried: 0,
  });
  expect(task.log.error).toHaveBeenCalledWith("[Publisher] Error sending to Consumer:", error);
});
test("fails once when the consumer returns false", async () => {
  const task = makeTask({
    log: {
      info: jest.fn(),
      error: jest.fn(),
    },
  });
  const ConsumerMod = {
    consume: jest.fn().mockResolvedValue(false),
  };
  const { metrics, recordMetric } = makeRecorder();
  await processPublisherTask({
    task,
    ConsumerMod,
    recordMetric,
  });
  expect(ConsumerMod.consume).toHaveBeenCalledTimes(1);
  expect(task.log.error).toHaveBeenCalledWith(
    "[Publisher] Error sending to Consumer:",
    new Error("Consumer returned false"),
  );
  expect(metrics).toEqual({
    processed: 1,
    succeeded: 0,
    failed: 1,
    retried: 0,
  });
});
test("uses the default task logger", async () => {
  const task = makeTask();
  delete task.log;
  const ConsumerMod = {
    consume: jest.fn().mockResolvedValue(true),
  };
  const { recordMetric } = makeRecorder();
  await processPublisherTask({
    task,
    ConsumerMod,
    recordMetric,
  });
  expect(ConsumerMod.consume).toHaveBeenCalledTimes(1);
});
test("updates a persisted run around task processing", async () => {
  const task = makeTask({
    runId: "run-1",
    runStore: { startRun: jest.fn(), finishRun: jest.fn() },
  });
  const ConsumerMod = { consume: jest.fn().mockResolvedValue(true) };
  const { recordMetric } = makeRecorder();
  await processPublisherTask({ task, ConsumerMod, recordMetric });
  expect(task.runStore.startRun).toHaveBeenCalledWith("run-1");
  expect(task.runStore.finishRun).toHaveBeenCalledWith("run-1", "succeeded");
});
test("marks persisted runs failed when processing throws", async () => {
  const task = makeTask({
    runId: "run-2",
    runStore: { startRun: jest.fn(), finishRun: jest.fn() },
  });
  const { recordMetric } = makeRecorder();
  await processPublisherTask({
    task,
    ConsumerMod: { consume: jest.fn().mockRejectedValue(new Error("failed")) },
    recordMetric,
  });
  expect(task.runStore.finishRun).toHaveBeenCalledWith("run-2", "failed");
});

test("records an ignored delivery without marking it successful", async () => {
  const task = makeTask({
    runId: "run-ignored",
    runStore: { startRun: jest.fn(), finishRun: jest.fn() },
  });
  const { recordMetric } = makeRecorder();
  await expect(
    processPublisherTask({ task, ConsumerMod: { consume: async () => "ignored" }, recordMetric }),
  ).resolves.toBe(true);
  expect(task.runStore.finishRun).toHaveBeenCalledWith("run-ignored", "ignored");
});
test("records a failed consumer result for a persisted run", async () => {
  const task = makeTask({
    runId: "run-3",
    runStore: { startRun: jest.fn(), finishRun: jest.fn() },
  });
  const { recordMetric } = makeRecorder();
  await processPublisherTask({
    task,
    ConsumerMod: { consume: jest.fn().mockResolvedValue(false) },
    recordMetric,
  });
  expect(task.runStore.finishRun).toHaveBeenCalledWith("run-3", "failed");
});

test("continues after failure to persist the failed status", async () => {
  const persistenceError = new Error("database unavailable");
  const task = makeTask({
    runId: "run-4",
    runStore: { startRun: jest.fn(), finishRun: jest.fn().mockRejectedValue(persistenceError) },
  });
  const { metrics, recordMetric } = makeRecorder();
  await expect(
    processPublisherTask({
      task,
      ConsumerMod: { consume: jest.fn().mockRejectedValue(new Error("failure")) },
      recordMetric,
    }),
  ).resolves.toBe(false);
  expect(metrics.failed).toBe(1);
  expect(task.log.error).toHaveBeenCalledWith(
    "[Publisher] Could not record run failure",
    persistenceError,
  );
});
