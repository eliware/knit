import { createHmac, randomBytes } from "node:crypto";
import { jest } from "@jest/globals";
import createApp from "../../src/backend/app.mjs";
import createWebhookProcessor from "../../src/backend/webhook/processor.mjs";

function createDependencies(overrides = {}) {
  const sessionStore = {
    get: jest.fn((_id, callback) => callback(null, null)),
    set: jest.fn((_id, _session, callback) => callback()),
    compareAndSet: jest.fn((_id, _generation, _session, callback) => callback()),
    destroy: jest.fn((_id, callback) => callback()),
  };
  return {
    sessionStore,
    sessionSecret: randomBytes(48).toString("base64url"),
    authClient: {
      createAuthorizationRequest: jest.fn().mockResolvedValue({
        authorizationUrl: "https://issuer.example.test/authorize",
        transaction: { state: "state" },
      }),
      exchangeAuthorizationCode: jest.fn(),
    },
    allowedSubject: "subject-1",
    apiToken: "test-api-token",
    runStore: {
      listRuns: jest.fn().mockResolvedValue([{ id: "123" }]),
      getRun: jest.fn().mockResolvedValue({ id: "123", status: "succeeded" }),
      getSteps: jest.fn().mockResolvedValue([{ position: 1, stdout: "done" }]),
    },
    database: { execute: jest.fn().mockResolvedValue([[{ 1: 1 }]]) },
    webhookProcessorFactory: () => ({
      process: (_request, reply) => reply.code(202).send("accepted"),
    }),
    log: { info: jest.fn(), warn: jest.fn(), error: jest.fn() },
    ...overrides,
  };
}

async function withApp(overrides, callback) {
  const app = await createApp(createDependencies(overrides));
  try {
    await callback(app);
  } finally {
    await app.close();
  }
}

test("creates the Fastify application", async () => {
  await withApp({}, async (app) => {
    expect(typeof app.inject).toBe("function");
  });
});

test("returns health status and version", async () => {
  await withApp({ version: "9.9.9" }, async (app) => {
    const response = await app.inject({ method: "GET", url: "/health" });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: "ok", version: "9.9.9" });
  });
});

test("reports the application as unavailable when MariaDB is unavailable", async () => {
  const database = { execute: jest.fn().mockRejectedValue(new Error("database unavailable")) };
  await withApp({ database, version: "9.9.9" }, async (app) => {
    const response = await app.inject({ method: "GET", url: "/health" });
    expect(response.statusCode).toBe(503);
    expect(response.json()).toEqual({ status: "unavailable", version: "9.9.9" });
  });
});

test("serves the @eliware/knit landing page", async () => {
  await withApp({ version: "9.9.9" }, async (app) => {
    const response = await app.inject({ method: "GET", url: "/" });
    expect(response.statusCode).toBe(200);
    expect(response.body).toContain("<title>@eliware/knit · Deployment history</title>");
    expect(response.body).toContain("Running @eliware/knit 9.9.9");
    expect(response.body).toContain("/auth/login");
  });
});

test("serves static assets and returns 404 when a bundle is absent", async () => {
  const readFile = async (filePath) => {
    if (filePath.endsWith("dashboard.js"))
      throw Object.assign(new Error("File not found"), { code: "ENOENT" });
    return Buffer.from("body {}");
  };
  await withApp({ readFile }, async (app) => {
    const asset = await app.inject({ method: "GET", url: "/assets/landing-page.css" });
    expect(asset.statusCode).toBe(200);
    expect(asset.headers["content-type"]).toContain("text/css");
    const missingBundle = await app.inject({ method: "GET", url: "/dist/dashboard.js" });
    expect(missingBundle.statusCode).toBe(404);
    expect(missingBundle.body).toBe("Not found");
  });
});

test("reports static file errors that are not missing files", async () => {
  const log = { info: jest.fn(), warn: jest.fn(), error: jest.fn() };
  const readFile = async () => {
    throw Object.assign(new Error("Permission denied"), { code: "EACCES" });
  };
  await withApp({ log, readFile }, async (app) => {
    const response = await app.inject({ method: "GET", url: "/assets/landing-page.css" });
    expect(response.statusCode).toBe(500);
    expect(response.json()).toEqual({ error: "Request failed" });
  });
});

test("uses the createApp defaults when settings are omitted", async () => {
  await expect(createApp()).rejects.toThrow("Set KNIT_SESSION_SECRET");
});

test("preserves the raw JSON body for webhook processing", async () => {
  const processWebhook = jest.fn((_request, reply) => reply.code(202).send("accepted"));
  await withApp({ webhookProcessorFactory: () => ({ process: processWebhook }) }, async (app) => {
    const response = await app.inject({
      method: "POST",
      url: "/webhooks/github",
      headers: { "content-type": "application/json" },
      body: '{"event":"push"}',
    });
    expect(response.statusCode).toBe(202);
    expect(response.body).toBe("accepted");
    expect(processWebhook).toHaveBeenCalledWith(
      expect.objectContaining({ rawBody: '{"event":"push"}' }),
      expect.anything(),
    );
  });
});

test("rejects malformed webhook JSON before processing", async () => {
  const processWebhook = jest.fn();
  await withApp({ webhookProcessorFactory: () => ({ process: processWebhook }) }, async (app) => {
    const response = await app.inject({
      method: "POST",
      url: "/webhooks/github",
      headers: { "content-type": "application/json" },
      body: "{invalid",
    });
    expect(response.statusCode).toBe(400);
    expect(processWebhook).not.toHaveBeenCalled();
  });
});

test("accepts signed deliveries only at the GitHub webhook route", async () => {
  const previousSecret = process.env.GITHUB_WEBHOOK_SECRET;
  process.env.GITHUB_WEBHOOK_SECRET = "test-webhook-secret";
  const publisher = { publish: jest.fn() };
  const runStore = { createRun: jest.fn().mockResolvedValue({ id: "123", duplicate: false }) };
  const payload = '{"repository":{"full_name":"example/project"}}';
  const signature = `sha256=${createHmac("sha256", "test-webhook-secret").update(payload).digest("hex")}`;
  const headers = {
    "content-type": "application/json",
    "x-hub-signature-256": signature,
    "x-github-delivery": "delivery-1",
    "x-github-event": "push",
  };
  try {
    await withApp(
      {
        runStore,
        webhookProcessorFactory: (options) => createWebhookProcessor({ ...options, publisher }),
      },
      async (app) => {
        expect((await app.inject({ method: "GET", url: "/" })).statusCode).toBe(200);
        expect((await app.inject({ method: "POST", url: "/", headers, payload })).statusCode).toBe(
          404,
        );
        for (const method of ["GET", "HEAD", "PUT", "PATCH", "DELETE", "OPTIONS"]) {
          expect((await app.inject({ method, url: "/webhooks/github" })).statusCode).toBe(404);
        }
        const invalid = await app.inject({
          method: "POST",
          url: "/webhooks/github",
          headers: { ...headers, "x-hub-signature-256": "sha256=invalid" },
          payload,
        });
        expect(invalid.statusCode).toBe(400);
        expect(runStore.createRun).not.toHaveBeenCalled();
        expect(publisher.publish).not.toHaveBeenCalled();
        const valid = await app.inject({
          method: "POST",
          url: "/webhooks/github",
          headers,
          payload,
        });
        expect(valid.statusCode).toBe(200);
        expect(runStore.createRun).toHaveBeenCalledTimes(1);
        expect(publisher.publish).toHaveBeenCalledTimes(1);
        runStore.createRun.mockResolvedValue({ id: "123", duplicate: true });
        const duplicate = await app.inject({
          method: "POST",
          url: "/webhooks/github",
          headers,
          payload,
        });
        expect(duplicate.statusCode).toBe(200);
        expect(publisher.publish).toHaveBeenCalledTimes(1);
      },
    );
  } finally {
    if (previousSecret === undefined) delete process.env.GITHUB_WEBHOOK_SECRET;
    else process.env.GITHUB_WEBHOOK_SECRET = previousSecret;
  }
});

test("serves authenticated run routes and elid sign-in", async () => {
  const dependencies = createDependencies();
  await withApp(dependencies, async (app) => {
    const denied = await app.inject({ method: "GET", url: "/api/runs" });
    expect(denied.statusCode).toBe(401);
    const listed = await app.inject({
      method: "GET",
      url: "/api/runs?limit=1",
      headers: { authorization: "Bearer test-api-token" },
    });
    expect(listed.statusCode).toBe(200);
    expect(listed.json().runs).toEqual([{ id: "123" }]);
    const detail = await app.inject({
      method: "GET",
      url: "/api/runs/123",
      headers: { authorization: "Bearer test-api-token" },
    });
    expect(detail.json().steps).toEqual([{ position: 1, stdout: "done" }]);
    const login = await app.inject({ method: "GET", url: "/auth/login" });
    expect(login.statusCode).toBe(302);
    expect(login.headers.location).toBe("https://issuer.example.test/authorize");
    expect(login.headers["set-cookie"].toString()).toContain("HttpOnly");
  });
});

test("routes application errors through the Fastify error handler", async () => {
  const log = { info: jest.fn(), warn: jest.fn(), error: jest.fn() };
  await withApp(
    {
      log,
      webhookProcessorFactory: () => ({
        process: () => {
          throw new Error("route failed");
        },
      }),
    },
    async (app) => {
      const response = await app.inject({ method: "POST", url: "/webhooks/github", payload: {} });
      expect(response.statusCode).toBe(500);
      expect(response.json()).toEqual({ error: "Request failed" });
      expect(log.error).toHaveBeenCalledWith("HTTP request failed", expect.anything());
    },
  );
});
