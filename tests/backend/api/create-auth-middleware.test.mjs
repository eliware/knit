import { jest } from "@jest/globals";
import createAuthMiddleware from "../../../src/backend/api/create-auth-middleware.mjs";

function createReply() {
  const reply = { code: jest.fn(), send: jest.fn() };
  reply.code.mockReturnValue(reply);
  return reply;
}

test("allows a valid bearer token or an allowed elid session", async () => {
  const auth = createAuthMiddleware({ token: "secret", allowedSubject: "user-1" });
  const bearerReply = createReply();
  await expect(
    auth({ headers: { authorization: "Bearer secret" } }, bearerReply),
  ).resolves.toBeUndefined();
  expect(bearerReply.send).not.toHaveBeenCalled();

  const sessionReply = createReply();
  const request = { headers: {}, session: { get: jest.fn(() => ({ subject: "user-1" })) } };
  await expect(auth(request, sessionReply)).resolves.toBeUndefined();
  expect(request.session.get).toHaveBeenCalledWith("identity");
  expect(sessionReply.send).not.toHaveBeenCalled();
});

test("rejects invalid bearer tokens and sessions", async () => {
  const auth = createAuthMiddleware({ token: "secret", allowedSubject: "user-1" });
  const invalid = createReply();
  await auth(
    { headers: { authorization: "Bearer another" }, session: { get: () => null } },
    invalid,
  );
  expect(invalid.code).toHaveBeenCalledWith(401);
  expect(invalid.send).toHaveBeenCalledWith({ error: "Authentication required" });

  const disallowed = createReply();
  await auth({ headers: {}, session: { get: () => ({ subject: "user-2" }) } }, disallowed);
  expect(disallowed.code).toHaveBeenCalledWith(401);
});

test("allows a bearer token when no session exists", async () => {
  const auth = createAuthMiddleware({ token: "secret" });
  const reply = createReply();
  await expect(
    auth({ headers: { authorization: "Bearer secret" } }, reply),
  ).resolves.toBeUndefined();
});

test("uses defaults and allows a session when no subject restriction exists", async () => {
  const auth = createAuthMiddleware();
  const reply = createReply();
  await auth({ headers: {}, session: { get: () => ({ subject: "any-subject" }) } }, reply);
  expect(reply.send).not.toHaveBeenCalled();
});
