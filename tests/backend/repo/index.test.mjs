import * as yaml from "js-yaml";
import notifierState from "../../../src/discord/notifier/state.mjs";
import get from "../../../src/backend/repo/loader.mjs";
import "../../../test-fixtures/silenceConsole.mjs";
import { jest } from "@jest/globals";
import { body, deployment, target } from "../../../test-fixtures/repo.mjs";
import __knitModule0 from "../../../src/backend/repo/factory.mjs";
const { createSshRepo } = __knitModule0;
test("records a deployment step in the run store", async () => {
  const sshExec = jest.fn(async ({ commands }) => [
    { command: commands[0], result: "done", stdout: "done", stderr: "", code: 0, duration: 1 },
  ]);
  const runStore = { appendStep: jest.fn() };
  const repo = createSshRepo({
    config: { deployments: [deployment()] },
    targets: { dev: target },
    sshExec,
    sendNotification: jest.fn(),
  });
  await expect(repo.update({ body, runId: "run-1", runStore })).resolves.toBe(true);
  expect(runStore.appendStep).toHaveBeenCalledWith(
    "run-1",
    expect.objectContaining({ command: "one", status: "succeeded" }),
  );
});
test("rejects unknown targets before execution", async () => {
  const sshExec = jest.fn();
  const repo = createSshRepo({
    config: {
      deployments: [
        deployment({
          target: "unknown",
        }),
      ],
    },
    targets: {
      dev: target,
    },
    sshExec,
  });
  await expect(
    repo.update({
      body,
    }),
  ).rejects.toThrow("Unknown deployment target");
  expect(sshExec).not.toHaveBeenCalled();
});
test("rejects cwd outside the trusted target root", async () => {
  const sshExec = jest.fn();
  const repo = createSshRepo({
    config: {
      deployments: [
        deployment({
          cwd: "/outside/app",
        }),
      ],
    },
    targets: {
      dev: {
        ...target,
        allowedCwdRoot: "/opt",
      },
    },
    sshExec,
  });
  await expect(
    repo.update({
      body,
    }),
  ).rejects.toThrow("outside target root");
  expect(sshExec).not.toHaveBeenCalled();
});
test("allows any absolute cwd when the trusted target root is filesystem root", async () => {
  const sshExec = jest.fn(async ({ commands }) => [
    { command: commands[0], result: "", stdout: "", stderr: "", code: 0, duration: 1 },
  ]);
  const repo = createSshRepo({
    config: {
      deployments: [
        deployment({
          cwd: "/opt/knit",
        }),
      ],
    },
    targets: {
      dev: {
        ...target,
        allowedCwdRoot: "/",
      },
    },
    sshExec,
  });
  await expect(
    repo.update({
      body,
    }),
  ).resolves.toBe(true);
  expect(sshExec).toHaveBeenCalled();
});
test("handles invalid bodies, tags, connection errors, and continue-on-error", async () => {
  const sshExec = jest
    .fn()
    .mockRejectedValueOnce(
      Object.assign(new Error("offline"), {
        stdout: "out",
        stderr: "err",
      }),
    )
    .mockResolvedValueOnce([
      {
        command: "deploy",
        result: "",
        code: 1,
      },
    ])
    .mockResolvedValueOnce([
      {
        command: "later",
        result: "ok",
        code: 0,
      },
    ]);
  const notify = jest.fn();
  const repo = createSshRepo({
    config: {
      stopOnError: false,
      deployments: [
        deployment({
          commands: ["first"],
        }),
        deployment({
          target: "nas",
          commands: ["second"],
        }),
        deployment({
          target: "nas",
          commands: ["third"],
        }),
      ],
    },
    targets: {
      dev: target,
      nas: target,
    },
    sshExec,
    sendNotification: notify,
  });
  await expect(
    repo.update({
      body: {},
    }),
  ).resolves.toBe(false);
  await expect(
    repo.update({
      body: {
        ref: "refs/tags/v1",
        commits: [],
      },
    }),
  ).resolves.toBe(true);
  await expect(
    repo.update({
      body,
    }),
  ).resolves.toBe(false);
  expect(sshExec).toHaveBeenCalledTimes(3);
  expect(notify).toHaveBeenCalled();
});
test("uses the shared notifier for tag notifications", async () => {
  const repo = createSshRepo({
    config: {
      deployments: [],
    },
    targets: {},
  });
  const { default: notifier } = await import("../../../src/discord/notifier/state.mjs");
  const client = {
    channels: {
      fetch: jest.fn().mockResolvedValue({
        send: jest.fn().mockResolvedValue(undefined),
      }),
    },
  };
  notifier.setDiscordClient(client);
  notifier.setChannelResolver(jest.fn().mockResolvedValue("channel"));
  await expect(
    repo.update({
      body: {
        ref: "refs/tags/v1",
        commits: [],
        repository: {
          full_name: "o/r",
        },
      },
    }),
  ).resolves.toBe(true);
  expect(createSshRepo().targets).toEqual([]);
});

test.each(["refs/heads/main", "refs/tags/v25.0.0"])(
  "sends a notification without SSH for %s",
  async (ref) => {
    const sshExec = jest.fn();
    const sendNotification = jest.fn();
    const repo = createSshRepo({
      config: { deployments: [] },
      sshExec,
      sendNotification,
    });
    const post = { ...body, ref };
    await expect(repo.update({ body: post })).resolves.toBe(true);
    expect(sendNotification).toHaveBeenCalledWith(
      expect.objectContaining({ body: post, hasError: false }),
    );
    expect(sshExec).not.toHaveBeenCalled();
  },
);

test.each(["refs/heads/main", "refs/tags/v25.0.0"])(
  "delivers the configured notification without deployment for %s",
  async (ref) => {
    const workflow = yaml.load(
      "version: 1\non:\n  push:\n    deployments: []\n  tags:\n    v*:\n      deployments: []",
    );
    const send = jest.fn().mockResolvedValue({});
    const client = { channels: { fetch: jest.fn().mockResolvedValue({ send }) } };
    notifierState.setDiscordClient(client);
    notifierState.setChannelResolver(async () => "123456789012345678");
    const body = {
      ref,
      after: "a".repeat(40),
      commits: [],
      repository: { full_name: "eliware/knit", html_url: "https://github.com/eliware/knit" },
      pusher: { name: "smoke" },
    };
    try {
      const repo = await get({
        name: "eliware/knit",
        body,
        targetLoader: { load: () => ({ targets: {} }) },
        workflowLoader: async () => ({ workflow }),
      });
      expect(repo.targets).toEqual([]);
      await expect(repo.update({ body })).resolves.toBe(true);
      expect(client.channels.fetch).toHaveBeenCalledWith("123456789012345678");
      expect(send).toHaveBeenCalledTimes(1);
      expect(send).toHaveBeenCalledWith({
        embeds: [expect.objectContaining({ title: expect.any(String) })],
      });
    } finally {
      notifierState.clearDiscordClient();
    }
  },
);
