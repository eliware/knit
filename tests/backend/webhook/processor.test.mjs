import "../../../test-fixtures/silenceConsole.mjs";
import { jest } from "@jest/globals";
import createWebhookProcessor from "../../../src/backend/webhook/processor.mjs";
function makeHarness({ runStore, publisher = { publish: jest.fn() }, validationError } = {}) {
  process.env.GITHUB_WEBHOOK_SECRET = validationError === "secret" ? "" : "configured";
  const log = { info: jest.fn(), error: jest.fn() };
  const response = { code: jest.fn(), send: jest.fn() };
  response.code.mockReturnValue(response);
  const validator = {
    validate: jest.fn(() => {
      if (validationError) throw new Error(validationError);
      return true;
    }),
  };
  const processor = createWebhookProcessor({
    publisher,
    runStore,
    log,
    SignatureValidatorMod: validator,
  });
  return { processor, publisher, log, response, validator };
}
async function send(harness, { body = {}, headers = { "x-hub-signature-256": "sig" } } = {}) {
  await harness.processor.process({ rawBody: "payload", body, headers }, harness.response);
}
afterEach(() => delete process.env.GITHUB_WEBHOOK_SECRET);
test("validates and publishes a webhook without waiting for publisher completion", async () => {
  const publisher = { publish: jest.fn(() => new Promise(() => {})) };
  const h = makeHarness({ publisher });
  await send(h, {
    body: { action: "completed" },
    headers: {
      "x-hub-signature-256": "sig",
      "x-github-event": "release",
      "x-github-delivery": "d-1",
    },
  });
  expect(h.validator.validate).toHaveBeenCalledWith({
    data: "payload",
    secret: "configured",
    signature: "sig",
  });
  expect(publisher.publish).toHaveBeenCalledWith(
    expect.objectContaining({
      raw: "payload",
      parsed: { action: "completed" },
      event: "release",
      deliveryId: "d-1",
      log: h.log,
    }),
  );
  expect(h.response.code).toHaveBeenCalledWith(200);
});
test("uses default event and delivery headers", async () => {
  const h = makeHarness();
  await send(h);
  expect(h.publisher.publish).toHaveBeenCalledWith(
    expect.objectContaining({ event: "push", deliveryId: null }),
  );
});
test("rejects missing secrets, signatures, and invalid requests", async () => {
  for (const options of [
    { validationError: "Request not permitted: Missing secret or signature." },
    { validationError: "Request not permitted: Invalid signature." },
  ]) {
    const h = makeHarness(options);
    await send(h);
    expect(h.response.code).toHaveBeenCalledWith(400);
    expect(h.response.send).toHaveBeenCalledWith("Webhook processing failed.");
  }
  const h = makeHarness({ validationError: "secret" });
  await send(h);
  expect(h.validator.validate).not.toHaveBeenCalled();
  expect(h.response.code).toHaveBeenCalledWith(400);
});
test("handles publisher errors and queue limits", async () => {
  for (const [error, status] of [
    [Object.assign(new Error("publish failed"), { code: "PUBLISH_FAILED" }), 500],
    [Object.assign(new Error("full"), { code: "PUBLISHER_QUEUE_FULL" }), 503],
    ["failed", 500],
  ]) {
    const h = makeHarness({
      publisher: {
        publish: jest.fn(() => {
          throw error;
        }),
      },
    });
    await send(h);
    expect(h.response.code).toHaveBeenCalledWith(status);
    expect(h.log.error).toHaveBeenCalled();
  }
});
test("persists new deliveries and forwards run context", async () => {
  const runStore = {
    createRun: jest.fn(async () => ({ id: "run-1", duplicate: false })),
    finishRun: jest.fn(),
  };
  const h = makeHarness({ runStore });
  await send(h, {
    body: {
      ref: "refs/heads/main",
      before: "a",
      after: "b",
      repository: { full_name: "eliware/knit" },
    },
    headers: { "x-hub-signature-256": "sig", "x-github-delivery": "d-1" },
  });
  expect(runStore.createRun).toHaveBeenCalledWith(
    expect.objectContaining({
      deliveryId: "d-1",
      repository: "eliware/knit",
      ref: "refs/heads/main",
      before: "a",
      after: "b",
    }),
  );
  expect(h.publisher.publish).toHaveBeenCalledWith(
    expect.objectContaining({ runId: "run-1", runStore }),
  );
  expect(h.response.code).toHaveBeenCalledWith(200);
});
test("acknowledges duplicate deliveries without queueing", async () => {
  const runStore = { createRun: jest.fn(async () => ({ id: "run-1", duplicate: true })) };
  const h = makeHarness({ runStore });
  await send(h, { headers: { "x-hub-signature-256": "sig", "x-github-delivery": "d-1" } });
  expect(h.publisher.publish).not.toHaveBeenCalled();
  expect(h.response.code).toHaveBeenCalledWith(200);
});
test("returns service unavailable when persistence fails", async () => {
  const runStore = {
    createRun: jest.fn(() => {
      throw new Error("disk full");
    }),
  };
  const h = makeHarness({ runStore });
  await send(h);
  expect(h.response.code).toHaveBeenCalledWith(503);
});
test("marks a stored run failed when publisher submission fails", async () => {
  const runStore = {
    createRun: jest.fn(async () => ({ id: "run-1", duplicate: false })),
    finishRun: jest.fn(),
  };
  const h = makeHarness({
    runStore,
    publisher: {
      publish: jest.fn(() => {
        throw new Error("publish failed");
      }),
    },
  });
  await send(h);
  expect(runStore.finishRun).toHaveBeenCalledWith("run-1", "failed");
  expect(h.response.code).toHaveBeenCalledWith(500);
});

test("removes a queued record when the publisher rejects a full queue", async () => {
  const runStore = {
    createRun: jest.fn(async () => ({ id: "run-1", duplicate: false })),
    discardQueuedRun: jest.fn(),
    finishRun: jest.fn(),
  };
  const h = makeHarness({
    runStore,
    publisher: {
      publish: () => {
        throw Object.assign(new Error("full"), { code: "PUBLISHER_QUEUE_FULL" });
      },
    },
  });
  await send(h);
  expect(runStore.discardQueuedRun).toHaveBeenCalledWith("run-1");
  expect(runStore.finishRun).not.toHaveBeenCalled();
  expect(h.response.code).toHaveBeenCalledWith(503);
});
test("uses default processor dependencies when configuration is absent", async () => {
  const processor = createWebhookProcessor();
  const response = { code: jest.fn(), send: jest.fn() };
  response.code.mockReturnValue(response);
  await processor.process({ rawBody: "payload", body: {}, headers: {} }, response);
  expect(response.code).toHaveBeenCalledWith(400);
});
