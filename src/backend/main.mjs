import "dotenv/config";
import { log, registerHandlers, registerSignals } from "@eliware/common";
import createApp from "./app.mjs";
import startApp from "./server.mjs";
import discordClientModule from "../discord/client/index.mjs";
import { defaultTargetLoader } from "./targets/loader.mjs";
const { startDiscordClient, stopDiscordClient } = discordClientModule;
import createDatabase from "./database/create-database.mjs";
import createRunStore from "./database/run/store.mjs";
import createRunIdGenerator from "./database/snowflake.mjs";
import createMysqlSessionStore from "./auth/mysql-session-store.mjs";
import createKnitEliDClient from "./auth/eli-d-client.mjs";

async function main({
  databaseFactory = createDatabase,
  runStoreFactory = createRunStore,
  idGeneratorFactory = createRunIdGenerator,
  sessionStoreFactory = createMysqlSessionStore,
  authClientFactory = createKnitEliDClient,
  targetLoader = defaultTargetLoader,
  now = Date.now,
} = {}) {
  const removeErrorHandlers = registerHandlers({ log });
  let removeSignalHandlers;
  let database;
  let discordClient;
  let server;
  let sessionCleanupTimer;
  let shutdownStarted = false;
  try {
    log.info("@eliware/knit is starting");
    if (!(await targetLoader.validateAll()))
      throw new Error("@eliware/knit target configuration validation failed");
    const retentionDays = Number(process.env.KNIT_LOG_RETENTION_DAYS || 30);
    if (!Number.isInteger(retentionDays) || retentionDays < 1 || retentionDays > 3650)
      throw new Error("KNIT_LOG_RETENTION_DAYS must be an integer from 1 to 3650");
    database = await databaseFactory();
    const runStore = runStoreFactory(database, { createId: idGeneratorFactory() });
    await runStore.markInterrupted();
    await runStore.pruneBefore(new Date(now() - retentionDays * 86400000).toISOString());
    const sessionPersistence = sessionStoreFactory({
      pool: database,
      secret: process.env.KNIT_SESSION_SECRET,
      log,
    });
    await sessionPersistence.deleteExpired();
    sessionCleanupTimer = setInterval(
      () => {
        sessionPersistence.deleteExpired().catch((error) => {
          log.warn("Expired @eliware/knit sessions could not be removed", { code: error?.code });
        });
      },
      60 * 60 * 1000,
    );
    sessionCleanupTimer.unref?.();
    const authClient = authClientFactory();
    discordClient = await startDiscordClient({ log, targetLoader });
    const app = await createApp({
      log,
      runStore,
      database,
      sessionStore: sessionPersistence.store,
      sessionSecret: process.env.KNIT_SESSION_SECRET,
      authClient,
      allowedSubject: process.env.ELID_ALLOWED_SUBJECT,
      apiToken: process.env.KNIT_API_TOKEN,
    });
    server = await startApp({ appInstance: app, log });
    removeSignalHandlers = registerSignals({
      log,
      shutdownHook: async (signal) => {
        if (shutdownStarted) return;
        shutdownStarted = true;
        clearInterval(sessionCleanupTimer);
        for (const [name, close] of [
          ["HTTP server", () => server.close()],
          ["Discord client", () => stopDiscordClient(discordClient)],
          ["MariaDB pool", () => database.end()],
        ]) {
          try {
            await close();
          } catch (error) {
            log.warn("@eliware/knit could not close a resource", {
              resource: name,
              code: error?.code,
            });
          }
        }
        removeErrorHandlers.removeHandlers?.();
        log.debug(`Shutdown complete after ${signal}`);
      },
    });
    return { server, database, discordClient };
  } catch (error) {
    clearInterval(sessionCleanupTimer);
    if (server) await server.close().catch(() => {});
    if (discordClient) await stopDiscordClient(discordClient).catch(() => {});
    if (database) await database.end().catch(() => {});
    removeSignalHandlers?.removeHandlers?.();
    removeErrorHandlers.removeHandlers?.();
    throw error;
  }
}

function start(runtime) {
  return main(runtime).catch((error) => {
    log.error("@eliware/knit could not start", { code: error?.code, message: error?.message });
    process.exit(1);
  });
}

export default main;
Object.assign(main, { main, start });
