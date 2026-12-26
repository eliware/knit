import { jest } from "@jest/globals";
import "../../../test-fixtures/silenceConsole.mjs";
import __knitModule0 from "../../../src/backend/repo/notifications.mjs";
import get from "../../../src/backend/repo/loader.mjs";
import { body as fixtureBody, deployment, target } from "../../../test-fixtures/repo.mjs";
const { isTagUpdate, notifyPush, notifyTag, notifyUpdate } = __knitModule0;
async function loadFixtureRepo({ body, workflow, sshExec, sendNotification }) {
  return get({
    name: "eliware/knit",
    body,
    targetLoader: { load: () => ({ targets: { dev: target } }) },
    workflowLoader: async () => ({ workflow }),
    sshExec,
    sendNotification,
  });
}
const values = {
  repo: {},
  body: {
    ref: "refs/tags/v15.0.1",
  },
  event: "push",
  packageJson: {},
  log: {},
};
test("classifies tag updates", () => {
  expect(isTagUpdate(values.body)).toBe(true);
  expect(
    isTagUpdate({
      ref: "refs/heads/main",
    }),
  ).toBe(false);
  expect(isTagUpdate({})).toBe(false);
});
test("routes tag and push updates with the expected notification fields", async () => {
  const notifyFn = jest.fn();
  await notifyUpdate({
    ...values,
    notifyFn,
  });
  expect(notifyFn).toHaveBeenCalledTimes(1);
  expect(notifyFn).toHaveBeenLastCalledWith({
    repo: values.repo,
    body: values.body,
    event: values.event,
    logOutput: "",
    hasError: false,
    log: values.log,
  });
  await notifyUpdate({
    ...values,
    body: {
      ref: "refs/heads/main",
    },
    notifyFn,
    output: "out",
    failed: true,
  });
  expect(notifyFn).toHaveBeenLastCalledWith({
    repo: values.repo,
    body: {
      ref: "refs/heads/main",
    },
    logOutput: "out",
    hasError: true,
    log: values.log,
  });
});
test("uses the notifier module when no handler is injected", async () => {
  const NotifierMod = {
    send: jest.fn(),
  };
  await notifyTag({
    ...values,
    NotifierMod,
  });
  expect(NotifierMod.send).toHaveBeenCalledWith({
    post: values.body,
    packageJson: values.packageJson,
    event: values.event,
    logOutput: "",
    hasError: false,
    log: values.log,
  });
});
test("uses the injected handler for push notifications", async () => {
  const notifyFn = jest.fn();
  await notifyPush({
    ...values,
    notifyFn,
    output: "deploy log",
    failed: true,
  });
  expect(notifyFn).toHaveBeenCalledWith({
    repo: values.repo,
    body: values.body,
    logOutput: "deploy log",
    hasError: true,
    log: values.log,
  });
});
test("uses the notifier module for push notifications without a handler", async () => {
  const NotifierMod = {
    send: jest.fn(),
  };
  await notifyPush({
    ...values,
    NotifierMod,
    output: "deploy log",
    failed: false,
  });
  expect(NotifierMod.send).toHaveBeenCalledWith({
    post: values.body,
    packageJson: values.packageJson,
    event: values.event,
    logOutput: "deploy log",
    hasError: false,
    log: values.log,
  });
});

test("runs matching tag deployments and reports their results offline", async () => {
  const command = "printf release";
  const post = {
    ...fixtureBody,
    ref: "refs/tags/v26.0.0",
    after: "a".repeat(40),
    repository: { full_name: "eliware/knit" },
  };
  const sshExec = jest.fn(async ({ commands }) => [
    {
      command: commands[0],
      result: "release complete",
      stdout: "release complete",
      stderr: "",
      code: 0,
      duration: 1,
    },
  ]);
  const sendNotification = jest.fn();
  const repo = await loadFixtureRepo({
    body: post,
    workflow: {
      version: 1,
      on: {
        push: { deployments: [] },
        tags: { "v*": { deployments: [deployment({ commands: [command] })] } },
      },
    },
    sshExec,
    sendNotification,
  });

  await expect(repo.update({ body: post })).resolves.toBe(true);
  expect(sshExec).toHaveBeenCalledTimes(1);
  expect(sshExec).toHaveBeenCalledWith(expect.objectContaining({ commands: [command] }));
  expect(sendNotification).toHaveBeenCalledWith(
    expect.objectContaining({
      body: post,
      hasError: false,
      logOutput: expect.stringContaining("release complete"),
    }),
  );
});

test("keeps matching tags with empty deployment lists notification-only", async () => {
  const post = { ...fixtureBody, ref: "refs/tags/v26.0.0" };
  const sshExec = jest.fn();
  const sendNotification = jest.fn();
  const repo = await loadFixtureRepo({
    body: post,
    workflow: {
      version: 1,
      on: { push: { deployments: [] }, tags: { "v*": { deployments: [] } } },
    },
    sshExec,
    sendNotification,
  });

  await expect(repo.update({ body: post })).resolves.toBe(true);
  expect(sshExec).not.toHaveBeenCalled();
  expect(sendNotification).toHaveBeenCalledWith(
    expect.objectContaining({ body: post, hasError: false, logOutput: "" }),
  );
});

test("does not select an action for an unmatched version tag", async () => {
  const post = { ...fixtureBody, ref: "refs/tags/release-candidate" };
  const sshExec = jest.fn();
  const sendNotification = jest.fn();
  const repo = await loadFixtureRepo({
    body: post,
    workflow: {
      version: 1,
      on: {
        push: { deployments: [] },
        tags: { "v*": { deployments: [deployment()] } },
      },
    },
    sshExec,
    sendNotification,
  });

  expect(repo).toBeNull();
  expect(sshExec).not.toHaveBeenCalled();
  expect(sendNotification).not.toHaveBeenCalled();
});

test("keeps ordinary branch pushes on the push deployment action", async () => {
  const command = "printf branch";
  const post = { ...fixtureBody, ref: "refs/heads/main" };
  const sshExec = jest.fn(async ({ commands }) => [
    {
      command: commands[0],
      result: "branch complete",
      stdout: "branch complete",
      stderr: "",
      code: 0,
      duration: 1,
    },
  ]);
  const sendNotification = jest.fn();
  const repo = await loadFixtureRepo({
    body: post,
    workflow: {
      version: 1,
      on: {
        push: { deployments: [deployment({ commands: [command] })] },
        tags: { "v*": { deployments: [] } },
      },
    },
    sshExec,
    sendNotification,
  });

  await expect(repo.update({ body: post })).resolves.toBe(true);
  expect(sshExec).toHaveBeenCalledTimes(1);
  expect(sshExec).toHaveBeenCalledWith(expect.objectContaining({ commands: [command] }));
  expect(sendNotification).toHaveBeenCalledWith(
    expect.objectContaining({
      body: post,
      hasError: false,
      logOutput: expect.stringContaining("branch complete"),
    }),
  );
});
