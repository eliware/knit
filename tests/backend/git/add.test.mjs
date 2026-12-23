import { jest } from "@jest/globals";
import add from "../../../src/backend/git/add.mjs";
test("add invokes git without a shell", async () => {
  const execFile = jest.fn((_file, _args, callback) => callback(null, "ok", ""));
  const log = { info: jest.fn(), error: jest.fn() };
  await expect(add({ filePath: "file", execFile, log })).resolves.toBe("ok");
  expect(execFile.mock.calls[0][0]).toBe("git");
});
