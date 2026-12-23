import { jest } from "@jest/globals";
import push from "../../../src/backend/git/push.mjs";
test("push invokes git without a shell", async () => {
  const execFile = jest.fn((_file, _args, callback) => callback(null, "ok", ""));
  const log = { info: jest.fn(), error: jest.fn() };
  await expect(push({ execFile, log })).resolves.toBe("ok");
  expect(execFile.mock.calls[0][0]).toBe("git");
});
