import validateTargetFiles from "../../../src/backend/targets/files.mjs";
import { jest } from "@jest/globals";

test("rejects non-file and unreadable SSH paths", () => {
  const config = { targets: { dev: { identity: "/key", knownHosts: "/known", hostCa: "/ca" } } };
  const fsModule = { accessSync: jest.fn(), statSync: () => ({ isFile: () => false }) };
  expect(validateTargetFiles(config, fsModule)).toBe(false);
  fsModule.accessSync.mockImplementation(() => {
    throw new Error("unreadable");
  });
  expect(validateTargetFiles(config, fsModule)).toBe(false);
});
