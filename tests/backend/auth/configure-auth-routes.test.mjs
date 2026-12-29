import Fastify from "fastify";
import { jest } from "@jest/globals";
import configureAuthRoutes from "../../../src/backend/auth/configure-auth-routes.mjs";

function setup({ client, allowedSubject = "user-1" }) {
  const app = Fastify();
  const sessions = new Map();
  app.decorateRequest("session", null);
  app.addHook("onRequest", async (request) => {
    const sessionId =
      /knit_session=([^;]+)/u.exec(request.headers.cookie || "")?.[1] || "test-session";
    const values = sessions.get(sessionId) || {};
    request.session = {
      get: (key) => values[key],
      set: (key, value) => {
        values[key] = value;
        sessions.set(sessionId, values);
      },
      regenerate: async () => {
        sessions.delete(sessionId);
      },
      destroy: async () => {
        sessions.delete(sessionId);
      },
    };
  });
  configureAuthRoutes(app, { client, allowedSubject, log: { info: jest.fn(), warn: jest.fn() } });
  return { app, sessions };
}

test("starts elid sign-in and accepts a verified callback", async () => {
  const client = {
    createAuthorizationRequest: jest.fn().mockResolvedValue({
      authorizationUrl: "https://login.test",
      transaction: { state: "state-1" },
    }),
    exchangeAuthorizationCode: jest.fn().mockResolvedValue({ identity: { subject: "user-1" } }),
  };
  const { app, sessions } = setup({ client });
  try {
    const login = await app.inject({ method: "GET", url: "/auth/login" });
    expect(login.statusCode).toBe(302);
    expect(login.headers.location).toBe("https://login.test");
    expect(sessions.get("test-session").oauthTransaction).toEqual({ state: "state-1" });

    const callback = await app.inject({
      method: "GET",
      url: "/auth/callback?code=code-1&state=state-1",
      headers: { cookie: "knit_session=test-session" },
    });
    expect(callback.statusCode).toBe(302);
    expect(callback.headers.location).toBe("/");
    expect(client.exchangeAuthorizationCode).toHaveBeenCalledWith({
      code: "code-1",
      state: "state-1",
      error: undefined,
      transaction: { state: "state-1" },
    });
  } finally {
    await app.close();
  }
});

test("rejects invalid OAuth state and disallowed identities", async () => {
  const client = {
    createAuthorizationRequest: jest.fn(),
    exchangeAuthorizationCode: jest.fn().mockResolvedValue({ identity: { subject: "other-user" } }),
  };
  const { app, sessions } = setup({ client });
  try {
    sessions.set("test-session", { oauthTransaction: { state: "expected" } });
    const invalidState = await app.inject({
      method: "GET",
      url: "/auth/callback?code=code&state=wrong",
      headers: { cookie: "knit_session=test-session" },
    });
    expect(invalidState.statusCode).toBe(400);

    sessions.set("test-session", { oauthTransaction: { state: "state" } });
    const deniedIdentity = await app.inject({
      method: "GET",
      url: "/auth/callback?code=code&state=state",
      headers: { cookie: "knit_session=test-session" },
    });
    expect(deniedIdentity.statusCode).toBe(401);
  } finally {
    await app.close();
  }
});

test("rejects callbacks without an authorization code", async () => {
  const client = {
    createAuthorizationRequest: jest.fn(),
    exchangeAuthorizationCode: jest.fn(),
  };
  const { app, sessions } = setup({ client });
  try {
    sessions.set("test-session", { oauthTransaction: { state: "state-1" } });
    const callback = await app.inject({
      method: "GET",
      url: "/auth/callback?state=state-1",
      headers: { cookie: "knit_session=test-session" },
    });
    expect(callback.statusCode).toBe(401);
    expect(client.exchangeAuthorizationCode).not.toHaveBeenCalled();
  } finally {
    await app.close();
  }
});

test("reports session state and destroys sessions on logout", async () => {
  const client = { createAuthorizationRequest: jest.fn(), exchangeAuthorizationCode: jest.fn() };
  const { app, sessions } = setup({ client });
  try {
    sessions.set("test-session", { identity: { subject: "user-1" } });
    const session = await app.inject({
      method: "GET",
      url: "/auth/session",
      headers: { cookie: "knit_session=test-session" },
    });
    expect(session.json()).toEqual({ authenticated: true, identity: { subject: "user-1" } });
    const logout = await app.inject({
      method: "POST",
      url: "/auth/logout",
      headers: { cookie: "knit_session=test-session" },
    });
    expect(logout.statusCode).toBe(204);
    expect(sessions.has("test-session")).toBe(false);
  } finally {
    await app.close();
  }
});

test("reports unauthenticated sessions and handles sign-in provider errors", async () => {
  const client = {
    createAuthorizationRequest: jest.fn().mockRejectedValue(
      Object.assign(new Error("offline"), {
        code: "issuer_unavailable",
      }),
    ),
    exchangeAuthorizationCode: jest.fn(),
  };
  const { app } = setup({ client });
  try {
    const session = await app.inject({ method: "GET", url: "/auth/session" });
    expect(session.json()).toEqual({ authenticated: false, identity: null });
    const login = await app.inject({ method: "GET", url: "/auth/login" });
    expect(login.statusCode).toBe(503);
    expect(login.body).toBe("Sign-in is unavailable.");
  } finally {
    await app.close();
  }
});

test("requires elid client and allowed subject settings", () => {
  expect(() => configureAuthRoutes(Fastify())).toThrow("An elid client is required");
  expect(() => configureAuthRoutes(Fastify(), { client: {} })).toThrow(
    "ELID_ALLOWED_SUBJECT is required",
  );
});
