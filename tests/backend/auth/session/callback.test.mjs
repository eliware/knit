import once from "../../../../src/backend/auth/session/callback.mjs";
import { jest } from "@jest/globals";

test("calls a callback once even if it throws", () => {
  const callback = jest.fn(() => {
    throw new Error("failure");
  });
  const done = once(callback);
  expect(() => done("first")).toThrow("failure");
  done("second");
  expect(callback).toHaveBeenCalledTimes(1);
  expect(callback).toHaveBeenCalledWith("first");
});
