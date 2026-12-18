import Fastify from "fastify";
import { jest } from "@jest/globals";
import configureErrorHandler from "../../../src/backend/app/error-handler.mjs";

test("logs request details and sends a safe error response", async () => {
  const app = Fastify();
  const log = { error: jest.fn() };
  configureErrorHandler(app, log);
  app.get("/failure", async () => {
    throw new Error("internal details");
  });
  try {
    const response = await app.inject({ method: "GET", url: "/failure?code=private-value" });
    expect(response.statusCode).toBe(500);
    expect(response.json()).toEqual({ error: "Request failed" });
    expect(log.error).toHaveBeenCalledWith(
      "HTTP request failed",
      expect.objectContaining({
        method: "GET",
        url: "/failure",
        statusCode: 500,
      }),
    );
  } finally {
    await app.close();
  }
});
