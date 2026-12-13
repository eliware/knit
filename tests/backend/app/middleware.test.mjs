import Fastify from "fastify";
import configureMiddleware from "../../../src/backend/app/middleware.mjs";

test("preserves a valid JSON request body", async () => {
  const app = Fastify();
  configureMiddleware(app);
  app.post("/", async (request) => ({ rawBody: request.rawBody, body: request.body }));
  try {
    const response = await app.inject({
      method: "POST",
      url: "/",
      headers: { "content-type": "application/json" },
      body: '{"event":"push"}',
    });
    expect(response.json()).toEqual({ rawBody: '{"event":"push"}', body: { event: "push" } });
  } finally {
    await app.close();
  }
});

test("rejects malformed JSON", async () => {
  const app = Fastify();
  configureMiddleware(app);
  app.post("/", async () => ({ accepted: true }));
  try {
    const response = await app.inject({
      method: "POST",
      url: "/",
      headers: { "content-type": "application/json" },
      body: "{invalid",
    });
    expect(response.statusCode).toBe(400);
  } finally {
    await app.close();
  }
});
