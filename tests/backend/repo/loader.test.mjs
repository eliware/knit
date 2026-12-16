import "../../../test-fixtures/silenceConsole.mjs";
import { jest } from "@jest/globals";
import __knitModule0 from "../../../src/backend/repo/loader.mjs";
import __knitModule1 from "../../../src/backend/repo/factory.mjs";
const { get } = __knitModule0;
const { createSshRepo } = __knitModule1;
const deployment = (overrides) => ({
  target: "dev",
  cwd: "/opt/app",
  commands: ["one", "two"],
  ...overrides,
});
const target = {
  host: "host",
  user: "user",
  identity: "/key",
  knownHosts: "/known",
  hostCa: "/ca",
};
const body = {
  commits: [
    {
      id: "commit",
    },
  ],
};
test("loads, validates, and authorizes a repository workflow", async () => {
  const targetLoader = {
    load: jest.fn().mockReturnValue({
      targets: {
        dev: target,
      },
    }),
  };
  const workflowLoader = jest.fn().mockResolvedValue({
    workflow: {
      version: 1,
      on: {
        push: {
          deployments: [deployment()],
        },
        tags: {
          "v*": {
            deployments: [deployment()],
          },
        },
      },
    },
  });
  await expect(
    get({
      name: "eliware/app",
      body: {
        after: "a".repeat(40),
      },
      targetLoader,
      workflowLoader,
    }),
  ).resolves.toBeDefined();
  expect(workflowLoader).toHaveBeenCalledWith({
    repository: "eliware/app",
    commit: "a".repeat(40),
  });
});
test("loads a push-only workflow without a tags section", async () => {
  await expect(
    get({
      name: "eliware/app",
      body: { after: "a".repeat(40), ref: "refs/heads/main" },
      targetLoader: { load: () => ({ targets: { dev: target } }) },
      workflowLoader: async () => ({
        workflow: {
          version: 1,
          on: { push: { deployments: [deployment()] } },
        },
      }),
    }),
  ).resolves.toBeDefined();
});
test("rejects malformed and unknown-target workflows", async () => {
  const targetLoader = {
    load: () => ({
      targets: {
        dev: target,
      },
    }),
  };
  await expect(
    get({
      name: "eliware/app",
      body: {
        after: "a".repeat(40),
      },
      targetLoader,
      workflowLoader: async () => ({
        workflow: {
          version: 1,
          on: {
            push: {
              deployments: [],
            },
            tags: {
              "v*": {
                deployments: [deployment()],
              },
            },
          },
        },
      }),
    }),
  ).rejects.toThrow("Invalid repository workflow");
  await expect(
    get({
      name: "eliware/app",
      body: {
        after: "a".repeat(40),
      },
      targetLoader,
      workflowLoader: async () => ({
        workflow: {
          version: 1,
          on: {
            push: {
              deployments: [
                deployment({
                  target: "missing",
                }),
              ],
            },
            tags: {
              "v*": {
                deployments: [deployment()],
              },
            },
          },
        },
      }),
    }),
  ).rejects.toThrow("Unknown deployment target: missing");
});
test("supports the default notification path when no notifier is supplied", async () => {
  const repo = createSshRepo({
    config: {
      deployments: [],
    },
    targets: {},
  });
  await expect(
    repo.update({
      body,
    }),
  ).resolves.toBe(true);
});
test("rejects unauthorized repository workflows", async () => {
  const targetLoader = {
    load: () => ({
      targets: {
        nas: {
          ...target,
          allowedRepositories: ["eliware/other"],
        },
      },
    }),
  };
  const workflowLoader = async () => ({
    workflow: {
      version: 1,
      on: {
        push: {
          deployments: [
            deployment({
              target: "nas",
            }),
          ],
        },
        tags: {
          "v*": {
            deployments: [deployment()],
          },
        },
      },
    },
  });
  await expect(
    get({
      name: "eliware/app",
      body: {
        after: "a".repeat(40),
      },
      targetLoader,
      workflowLoader,
    }),
  ).rejects.toThrow("Repository is not approved for target: nas");
});
test("ignores unmatched tags", async () => {
  const workflow = {
    version: 1,
    on: {
      push: {
        deployments: [deployment()],
      },
      tags: {
        "v*": {
          deployments: [deployment()],
        },
      },
    },
  };
  await expect(
    get({
      name: "eliware/app",
      body: {
        after: "a".repeat(40),
        ref: "refs/tags/beta",
      },
      targetLoader: {
        load: () => ({
          targets: {
            dev: target,
          },
        }),
      },
      workflowLoader: async () => ({
        workflow,
      }),
    }),
  ).resolves.toBeNull();
});
test("rejects unmatched tags when another workflow action is unauthorized", async () => {
  const log = { error: jest.fn() };
  await expect(
    get({
      name: "eliware/app",
      body: { after: "a".repeat(40), ref: "refs/tags/beta" },
      log,
      targetLoader: {
        load: () => ({
          targets: {
            restricted: { ...target, allowedRepositories: ["eliware/other"] },
            dev: target,
          },
        }),
      },
      workflowLoader: async () => ({
        workflow: {
          version: 1,
          on: {
            push: { deployments: [deployment({ target: "restricted" })] },
            tags: { "v*": { deployments: [deployment()] } },
          },
        },
      }),
    }),
  ).rejects.toThrow("Repository is not approved for target: restricted");
  expect(log.error).toHaveBeenCalledWith(
    "[Repo] Workflow load failed",
    expect.objectContaining({
      error: "Repository is not approved for target: restricted",
    }),
  );
});
test("uses an empty target map for notification events without target configuration", async () => {
  await expect(
    get({
      name: "eliware/app",
      event: "issues",
      body: {},
      targetLoader: {
        load: () => ({}),
      },
    }),
  ).resolves.toBeDefined();
});
test("uses default repository loader inputs", async () => {
  await expect(get()).rejects.toThrow();
});
