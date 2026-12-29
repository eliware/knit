import Fastify from "fastify";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { log as logger } from "@eliware/common";
import packageJson from "../../package.json" with { type: "json" };
import configureMiddleware from "./app/middleware.mjs";
import configureErrorHandler from "./app/error-handler.mjs";
import createWebhookProcessor from "./webhook/processor.mjs";
import renderLandingPage from "./landing-page/index.mjs";
import configureRunRoutes from "./api/configure-run-routes.mjs";
import createAuthMiddleware from "./api/create-auth-middleware.mjs";
import configureAuthRoutes from "./auth/configure-auth-routes.mjs";
import registerKnitSession from "./auth/register-session.mjs";

const root = fileURLToPath(new URL("../..", import.meta.url));
const staticFiles = new Map([
  ["/assets/landing-page.css", ["assets", "landing-page.css", "text/css; charset=utf-8"]],
  ["/assets/knit.png", ["assets", "knit.png", "image/png"]],
  ["/assets/github.png", ["assets", "github.png", "image/png"]],
  ["/public/dashboard.css", ["public", "dashboard.css", "text/css; charset=utf-8"]],
  ["/dist/dashboard.js", ["dist", "dashboard.js", "text/javascript; charset=utf-8"]],
]);

function configureStaticRoutes(server, readFile) {
  for (const [url, [directory, file, contentType]] of staticFiles) {
    server.get(url, async (_request, reply) => {
      try {
        const content = await readFile(path.join(root, directory, file));
        return reply.type(contentType).send(content);
      } catch (error) {
        if (error.code === "ENOENT") return reply.code(404).send("Not found");
        throw error;
      }
    });
  }
}

async function createApp({
  webhookProcessorFactory = createWebhookProcessor,
  publisher,
  runStore,
  database,
  sessionStore,
  sessionSecret,
  authClient,
  allowedSubject,
  apiToken,
  log = logger,
  version = packageJson.version,
  readFile = fs.readFile,
} = {}) {
  const app = Fastify({
    logger: false,
    trustProxy: process.env.KNIT_TRUST_PROXY === "true",
    bodyLimit: 25 * 1024 * 1024,
    ajv: { customOptions: { removeAdditional: false } },
  });
  configureMiddleware(app);
  await registerKnitSession(app, { secret: sessionSecret, store: sessionStore });
  const processor = webhookProcessorFactory({ publisher, runStore, log });
  app.get("/", async (_request, reply) => reply.type("text/html").send(renderLandingPage(version)));
  app.get("/health", async (_request, reply) => {
    try {
      await database.execute("SELECT 1");
      return reply.send({ status: "ok", version });
    } catch {
      return reply.code(503).send({ status: "unavailable", version });
    }
  });
  app.post("/webhooks/github", async (request, reply) => processor.process(request, reply));
  configureStaticRoutes(app, readFile);

  configureAuthRoutes(app, { client: authClient, allowedSubject, log });
  configureRunRoutes(app, runStore, createAuthMiddleware({ token: apiToken, allowedSubject }));

  configureErrorHandler(app, log);
  return app;
}

export default createApp;
Object.assign(createApp, { createApp });
