import "../../../test-fixtures/silenceConsole.mjs";
import { jest } from "@jest/globals";
import __knitModule0 from "../../../src/backend/workflow/validator.mjs";
const { validateWorkflow } = __knitModule0;
test("accepts separate push and tag actions", () =>
  expect(
    validateWorkflow({
      config: {
        version: 1,
        on: {
          push: {
            deployments: [
              {
                target: "dev",
                cwd: "/opt/app",
                commands: ["npm test"],
              },
            ],
          },
          tags: {
            "v*": {
              deployments: [
                {
                  target: "dev",
                  cwd: "/opt/app",
                  commands: ["npm test"],
                },
              ],
            },
          },
        },
      },
    }),
  ).toBe(true));
test("accepts a tag action without deployments", () =>
  expect(
    validateWorkflow({
      config: {
        version: 1,
        on: {
          push: {
            deployments: [
              {
                target: "dev",
                cwd: "/opt/app",
                commands: ["npm test"],
              },
            ],
          },
          tags: {
            "v*": {
              deployments: [],
            },
          },
        },
      },
      log: {
        error: jest.fn(),
      },
    }),
  ).toBe(true));
test("accepts bounded deployment timeouts and rejects unsafe values", () => {
  const base = {
    version: 1,
    on: {
      push: {
        deployments: [
          {
            target: "dev",
            cwd: "/opt/app",
            commands: ["npm test"],
            timeoutMs: 300000,
          },
        ],
      },
    },
  };
  expect(
    validateWorkflow({
      config: base,
    }),
  ).toBe(true);
  expect(
    validateWorkflow({
      config: {
        ...base,
        on: {
          push: {
            deployments: [
              {
                ...base.on.push.deployments[0],
                timeoutMs: 300001,
              },
            ],
          },
        },
      },
      log: {
        error: jest.fn(),
      },
    }),
  ).toBe(false);
});
test("rejects legacy workflow shapes", () =>
  expect(
    validateWorkflow({
      config: {
        repository: "o/r",
        targets: [],
      },
      log: {
        error: jest.fn(),
      },
    }),
  ).toBe(false));
test("uses default inputs for workflow validation", () => {
  expect(validateWorkflow({})).toBe(false);
});

test("accepts empty push and tag lists and rejects invalid entries", () => {
  const config = {
    version: 1,
    on: { push: { deployments: [] }, tags: { "v*": { deployments: [] } } },
  };
  expect(validateWorkflow({ config })).toBe(true);
  config.on.push.deployments.push(null);
  expect(validateWorkflow({ config, log: { error: jest.fn() } })).toBe(false);
});

test("rejects ambiguous version tag patterns", () => {
  const action = { deployments: [] };
  expect(
    validateWorkflow({
      config: { version: 1, on: { push: action, tags: { v: action, "v*": action } } },
      log: { error: jest.fn() },
    }),
  ).toBe(false);
});
