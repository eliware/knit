import { jest } from "@jest/globals";
import { body, deployment, target } from "../../../../test-fixtures/repo.mjs";
import __knitModule0 from "../../../../src/backend/repo/deployment/run.mjs";
const { runDeployments } = __knitModule0;
test("redacts credential text from command output before returning it", async () => {
  const sshExec = jest.fn().mockResolvedValue([
    {
      command: "deploy --password=sample-secret",
      result: "Authorization: Bearer sample-token",
      stderr: "",
      code: 0,
      duration: 15,
    },
  ]);
  const result = await runDeployments({
    deployments: [deployment()],
    targets: {
      dev: target,
    },
    body,
    event: "push",
    deliveryId: "delivery-1",
    sshExec,
    stopOnError: true,
    log: {
      error: jest.fn(),
      info: jest.fn(),
    },
  });
  expect(result.output).not.toContain("sample-secret");
  expect(result.output).not.toContain("sample-token");
});
test("returns formatted output and records an SSH execution failure", async () => {
  const sshExec = jest.fn().mockRejectedValue(
    Object.assign(new Error("connection failed"), {
      stderr: "offline",
      code: 2,
    }),
  );
  const log = {
    error: jest.fn(),
  };
  const result = await runDeployments({
    deployments: [deployment()],
    targets: {
      dev: target,
    },
    body,
    event: "push",
    sshExec,
    stopOnError: true,
    log,
  });
  expect(result).toEqual({
    output: expect.stringContaining("Exit Code: 2"),
    failed: true,
  });
  expect(log.error).toHaveBeenCalledWith(
    "[Repo] Deployment failed",
    expect.objectContaining({
      stage: "ssh_execution",
      error: "connection failed",
    }),
  );
});
test("rejects repositories outside the target allowlist before SSH execution", async () => {
  const sshExec = jest.fn();
  const log = {
    error: jest.fn(),
  };
  await expect(
    runDeployments({
      deployments: [deployment()],
      targets: {
        dev: {
          ...target,
          allowedRepositories: ["eliware/approved"],
        },
      },
      body: {
        ...body,
        repository: {
          full_name: "eliware/other",
        },
      },
      event: "push",
      sshExec,
      stopOnError: true,
      log,
    }),
  ).rejects.toThrow("Repository is not approved for target: dev");
  expect(sshExec).not.toHaveBeenCalled();
  expect(log.error).toHaveBeenCalledWith(
    "[Repo] Deployment failed",
    expect.objectContaining({
      stage: "target_validation",
      target: "dev",
    }),
  );
});
test("records successful steps and skips commands after an execution failure", async () => {
  const steps = [];
  const result = await runDeployments({
    deployments: [deployment({ commands: ["first", "later"] }), deployment({ commands: ["next"] })],
    targets: { dev: target },
    body,
    event: "push",
    sshExec: jest.fn(async ({ commands }) => [
      { command: commands[0], result: "ok", stdout: "ok", stderr: "", code: 0, duration: 1 },
    ]),
    stopOnError: true,
    log: { info: jest.fn(), error: jest.fn() },
    onStep: (step) => {
      steps.push(step);
      return false;
    },
  });
  expect(result.failed).toBe(false);
  expect(steps.map((step) => step.status)).toEqual(["succeeded", "succeeded", "succeeded"]);
});
test("omits later output and stops after the database reaches its size limit", async () => {
  const steps = [];
  const result = await runDeployments({
    deployments: [deployment({ commands: ["first", "later"] }), deployment({ commands: ["next"] })],
    targets: { dev: target },
    body,
    event: "push",
    sshExec: jest.fn(async ({ commands }) => [
      { command: commands[0], result: "ok", stdout: "ok", stderr: "", code: 0, duration: 1 },
    ]),
    stopOnError: true,
    log: { info: jest.fn(), error: jest.fn() },
    onStep: (step) => (steps.push(step), steps.length === 1),
  });
  expect(result.failed).toBe(true);
  expect(steps.map((step) => step.status)).toEqual(["succeeded", "skipped", "skipped"]);
});

test("stops later deployments at the output cap when stopOnError is false", async () => {
  const steps = [];
  const sshExec = jest
    .fn()
    .mockResolvedValue([
      { command: "first", result: "ok", stdout: "ok", stderr: "", code: 0, duration: 1 },
    ]);
  const result = await runDeployments({
    deployments: [deployment({ commands: ["first"] }), deployment({ commands: ["next"] })],
    targets: { dev: target },
    body,
    event: "push",
    sshExec,
    stopOnError: false,
    log: { info: jest.fn(), error: jest.fn() },
    onStep: (step) => (steps.push(step), steps.length === 1),
  });
  expect(result.failed).toBe(true);
  expect(sshExec).toHaveBeenCalledTimes(1);
  expect(steps.map((step) => step.status)).toEqual(["succeeded", "skipped"]);
});
test("records an error when SSH returns no command result", async () => {
  const steps = [];
  const result = await runDeployments({
    deployments: [deployment({ commands: ["first", "later"] })],
    targets: { dev: target },
    body,
    event: "push",
    sshExec: jest.fn().mockResolvedValue([]),
    stopOnError: true,
    log: { info: jest.fn(), error: jest.fn() },
    onStep: (step) => {
      steps.push(step);
      return false;
    },
  });
  expect(result.failed).toBe(true);
  expect(steps.map((step) => step.status)).toEqual(["failed", "skipped"]);
});
test("stops after a failed command and records later commands as skipped", async () => {
  const steps = [];
  const result = await runDeployments({
    deployments: [deployment({ commands: ["first", "later"] }), deployment({ commands: ["next"] })],
    targets: { dev: target },
    body,
    event: "push",
    sshExec: jest.fn(async ({ commands }) => [{ command: commands[0], result: "failed", code: 2 }]),
    stopOnError: true,
    log: { info: jest.fn(), error: jest.fn() },
    onStep: (step) => {
      steps.push(step);
      return false;
    },
  });
  expect(result.failed).toBe(true);
  expect(steps.map((step) => step.status)).toEqual(["failed", "skipped", "skipped"]);
});
test("uses blank output when the SSH result has no output fields", async () => {
  const steps = [];
  await runDeployments({
    deployments: [deployment({ commands: ["first"] })],
    targets: { dev: target },
    body,
    event: "push",
    sshExec: jest.fn().mockResolvedValue([{ code: 0, duration: null, result: null }]),
    stopOnError: true,
    log: { info: jest.fn(), error: jest.fn() },
    onStep: (step) => steps.push(step),
  });
  expect(steps[0]).toEqual(
    expect.objectContaining({ durationMs: expect.any(Number), stdout: "", stderr: "" }),
  );
});
test("normalizes empty SSH errors before saving them", async () => {
  const steps = [];
  const failure = Object.assign(new Error(""), { code: 0 });
  const result = await runDeployments({
    deployments: [deployment({ commands: ["first"] })],
    targets: { dev: target },
    body,
    event: "push",
    sshExec: jest.fn().mockRejectedValue(failure),
    stopOnError: true,
    log: { info: jest.fn(), error: jest.fn() },
    onStep: (step) => steps.push(step),
  });
  expect(result.failed).toBe(true);
  expect(steps[0]).toEqual(expect.objectContaining({ exitCode: 1, stderr: "" }));
});
