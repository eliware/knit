import { jest } from "@jest/globals";
import commit from "../../../src/backend/git/commit.mjs";
test("commit invokes git without a shell", async () => {
  const execFile = jest.fn((_file, _args, callback) => callback(null, "ok", ""));
  const log = { info: jest.fn(), error: jest.fn() };
  await expect(commit({ message: "message", execFile, log })).resolves.toBe("ok");
  expect(execFile.mock.calls[0][0]).toBe("git");
});
