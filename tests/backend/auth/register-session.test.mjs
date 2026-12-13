import { randomBytes } from "node:crypto";
import Fastify from "fastify";
import { jest } from "@jest/globals";
import registerKnitSession from "../../../src/backend/auth/register-session.mjs";

function createStore() {
  return {
    get: jest.fn((_id, callback) => callback(null, null)),
    set: jest.fn((_id, _session, callback) => callback()),
    compareAndSet: jest.fn((_id, _generation, _session, callback) => callback()),
    destroy: jest.fn((_id, callback) => callback()),
  };
}

test("registers persistent Fastify sessions with a strong secret", async () => {
  const server = Fastify();
  const store = createStore();
  await registerKnitSession(server, {
    secret: randomBytes(48).toString("base64url"),
    store,
  });
  server.get("/session", async (request) => {
    request.session.set("value", "stored");
    return { saved: true };
  });
  try {
    const response = await server.inject({ method: "GET", url: "/session" });
    expect(response.statusCode).toBe(200);
    expect(response.headers["set-cookie"].toString()).toContain("knit_session=");
    expect(store.set).toHaveBeenCalled();
  } finally {
    await server.close();
  }
});

test("rejects weak secrets and missing persistent stores", async () => {
  const server = Fastify();
  await expect(
    registerKnitSession(server, { secret: "weak", store: createStore() }),
  ).rejects.toThrow("Set KNIT_SESSION_SECRET to a 48-byte base64url secret");
  await expect(
    registerKnitSession(server, {
      secret: randomBytes(48).toString("base64url"),
    }),
  ).rejects.toThrow("A persistent MariaDB session store is required");
  await server.close();
  await expect(registerKnitSession(Fastify())).rejects.toThrow(
    "Set KNIT_SESSION_SECRET to a 48-byte base64url secret",
  );
});
