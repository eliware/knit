import Fastify from "fastify";
import { jest } from "@jest/globals";
import configureRunRoutes from "../../../src/backend/api/configure-run-routes.mjs";

test("registers authenticated run list, detail, and log routes", async () => {
  const app = Fastify();
  const store = {
    listRuns: jest.fn().mockResolvedValue([{ id: "1" }]),
    getRun: jest.fn(async (id) => (id === "missing" ? null : { id, status: "succeeded" })),
    getSteps: jest.fn().mockResolvedValue([{ position: 1 }]),
  };
  const auth = jest.fn(async (request, reply) => {
    if (!request.headers.authorization)
      return reply.code(401).send({ error: "Authentication required" });
  });
  configureRunRoutes(app, store, auth);
  try {
    const denied = await app.inject({ method: "GET", url: "/api/runs" });
    expect(denied.statusCode).toBe(401);
    const list = await app.inject({
      method: "GET",
      url: "/api/runs",
      headers: { authorization: "Bearer token" },
    });
    expect(list.json()).toEqual({ runs: [{ id: "1" }], limit: 50, offset: 0 });
    const invalidLimit = await app.inject({
      method: "GET",
      url: "/api/runs?limit=0",
      headers: { authorization: "Bearer token" },
    });
    expect(invalidLimit.statusCode).toBe(400);
    expect(store.listRuns).toHaveBeenCalledTimes(1);
    const detail = await app.inject({
      method: "GET",
      url: "/api/runs/1",
      headers: { authorization: "Bearer token" },
    });
    expect(detail.json().steps).toEqual([{ position: 1 }]);
    const logs = await app.inject({
      method: "GET",
      url: "/api/runs/1/logs?after=2",
      headers: { authorization: "Bearer token" },
    });
    expect(store.getSteps).toHaveBeenLastCalledWith("1", 2);
    expect(logs.json()).toEqual({ steps: [{ position: 1 }], status: "succeeded" });
    await app.inject({
      method: "GET",
      url: "/api/runs/1/logs",
      headers: { authorization: "Bearer token" },
    });
    expect(store.getSteps).toHaveBeenLastCalledWith("1", 0);
    const missingLogs = await app.inject({
      method: "GET",
      url: "/api/runs/missing/logs",
      headers: { authorization: "Bearer token" },
    });
    expect(missingLogs.statusCode).toBe(404);
    const missing = await app.inject({
      method: "GET",
      url: "/api/runs/missing",
      headers: { authorization: "Bearer token" },
    });
    expect(missing.statusCode).toBe(404);
  } finally {
    await app.close();
  }
});
