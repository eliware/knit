import { jest } from "@jest/globals";
import { log as logger } from "@eliware/common";
import __knitModule0 from "../../../src/discord/event/router.mjs";
import __knitModule1 from "../../../src/backend/repo/loader.mjs";
const { repositoryName, resolveEventTarget } = __knitModule0;
const { get } = __knitModule1;
describe("eventRouter", () => {
  test("ignores a repository without a matching workflow action", async () => {
    const RepoMod = { get: jest.fn().mockResolvedValue(null) };
    await expect(
      resolveEventTarget({ post: { repository: { full_name: "eliware/knit" } }, RepoMod }),
    ).resolves.toEqual({ kind: "repository", name: "eliware/knit", repo: null, ignored: true });
  });
  test("extracts repository names", () => {
    expect(
      repositoryName({
        repository: {
          full_name: "eliware/knit",
        },
      }),
    ).toBe("eliware/knit");
    expect(
      repositoryName({
        repository: {},
      }),
    ).toBeNull();
    expect(repositoryName()).toBeNull();
  });
  test("routes repository events with the webhook body", async () => {
    const repo = {
      update: jest.fn(),
    };
    const RepoMod = {
      get: jest.fn().mockResolvedValue(repo),
    };
    const targetLoader = {
      load: jest.fn(),
    };
    const post = {
      after: "a".repeat(40),
      repository: {
        full_name: "eliware/knit",
      },
    };
    await expect(
      resolveEventTarget({
        post,
        RepoMod,
        targetLoader,
      }),
    ).resolves.toEqual({
      kind: "repository",
      name: "eliware/knit",
      repo,
      ignored: false,
    });
    expect(RepoMod.get).toHaveBeenCalledWith({
      name: "eliware/knit",
      body: post,
      event: "push",
      targetLoader,
      log: logger,
    });
  });
  test("resolves non-push events without loading a deployment workflow", async () => {
    const targetLoader = {
      load: jest.fn().mockReturnValue({
        targets: {},
      }),
    };
    const workflowLoader = jest.fn();
    const RepoMod = {
      get: (options) =>
        get({
          ...options,
          targetLoader,
          workflowLoader,
        }),
    };
    const post = {
      repository: {
        full_name: "eliware/knit",
      },
    };
    await expect(
      resolveEventTarget({
        post,
        event: "issues",
        RepoMod,
      }),
    ).resolves.toMatchObject({
      kind: "repository",
      name: "eliware/knit",
      ignored: false,
    });
    expect(workflowLoader).not.toHaveBeenCalled();
  });
  test("rejects events without a repository instead of using a fallback", async () => {
    await expect(resolveEventTarget({})).resolves.toEqual({
      kind: "organization",
      name: null,
      repo: null,
      ignored: true,
    });
  });
});
test("routes an empty default event", async () => {
  await expect(resolveEventTarget()).resolves.toMatchObject({
    kind: "organization",
    ignored: true,
  });
});
