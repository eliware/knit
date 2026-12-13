import getCookieSessionId from "../../../src/backend/auth/cookie-session-id.mjs";
test("reads the session cookie and rejects absent or malformed values", () => {
  expect(getCookieSessionId("other=x; knit_session=abc%201")).toBe("abc 1");
  expect(getCookieSessionId("other=x")).toBeNull();
  expect(getCookieSessionId("knit_session=%xx")).toBeNull();
  expect(getCookieSessionId()).toBeNull();
});
