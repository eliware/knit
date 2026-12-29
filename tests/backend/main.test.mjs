import { jest } from "@jest/globals";

describe("backend main", () => {
  const log = { info: jest.fn(), debug: jest.fn(), warn: jest.fn(), error: jest.fn() };
  const createApp = jest.fn();
  const startApp = jest.fn();
  const errorHandlers = { removeHandlers: jest.fn() };
  const signalHandlers = { removeHandlers: jest.fn() };
  const registerHandlers = jest.fn(() => errorHandlers);
  const registerSignals = jest.fn(() => signalHandlers);
  const startDiscordClient = jest.fn().mockResolvedValue(null);
  const stopDiscordClient = jest.fn().mockResolvedValue(undefined);
  const validateAll = jest.fn().mockResolvedValue(true);
  const database = { end: jest.fn().mockResolvedValue(undefined) };
  const runStore = {
    markInterrupted: jest.fn().mockResolvedValue(0),
    pruneBefore: jest.fn().mockResolvedValue(0),
  };
  const sessionStore = { store: {}, deleteExpired: jest.fn().mockResolvedValue(0) };
  const authClient = {};
  const databaseFactory = jest.fn().mockResolvedValue(database);
  const runStoreFactory = jest.fn(() => runStore);
  const idGeneratorFactory = jest.fn(() => jest.fn(() => "1"));
  const sessionStoreFactory = jest.fn(() => sessionStore);
  const authClientFactory = jest.fn(() => authClient);
  const targetLoader = { validateAll };
  const runtime = {
    databaseFactory,
    runStoreFactory,
    idGeneratorFactory,
    sessionStoreFactory,
    authClientFactory,
    targetLoader,
    now: () => Date.parse("2026-12-13T00:00:00Z"),
  };

  beforeAll(async () => {
    jest.unstable_mockModule("@eliware/common", () => ({ log, registerHandlers, registerSignals }));
    jest.unstable_mockModule("../../src/backend/app.mjs", () => ({
      default: Object.assign(createApp, { createApp }),
    }));
    jest.unstable_mockModule("../../src/backend/server.mjs", () => ({
      default: Object.assign(startApp, { startApp }),
    }));
    jest.unstable_mockModule("../../src/discord/client/index.mjs", () => ({
      default: Object.assign(startDiscordClient, { startDiscordClient, stopDiscordClient }),
      stopDiscordClient,
    }));
    jest.unstable_mockModule("../../src/backend/targets/loader.mjs", () => ({
      defaultTargetLoader: targetLoader,
    }));
    jest.unstable_mockModule("../../src/backend/database/create-database.mjs", () => ({
      default: databaseFactory,
    }));
    jest.unstable_mockModule("../../src/backend/database/run/store.mjs", () => ({
      default: runStoreFactory,
    }));
    jest.unstable_mockModule("../../src/backend/database/snowflake.mjs", () => ({
      default: idGeneratorFactory,
    }));
    jest.unstable_mockModule("../../src/backend/auth/mysql-session-store.mjs", () => ({
      default: sessionStoreFactory,
    }));
    jest.unstable_mockModule("../../src/backend/auth/eli-d-client.mjs", () => ({
      default: authClientFactory,
    }));
    process.env.NODE_ENV = "test";
    await import("../../src/backend/main.mjs");
  });

  beforeEach(() => {
    jest.clearAllMocks();
    databaseFactory.mockResolvedValue(database);
    runStoreFactory.mockReturnValue(runStore);
    sessionStoreFactory.mockReturnValue(sessionStore);
    startDiscordClient.mockResolvedValue(null);
  });

  test("starts the application and shuts down the database cleanly", async () => {
    const server = { close: jest.fn().mockResolvedValue(undefined) };
    const app = {};
    createApp.mockResolvedValue(app);
    startApp.mockResolvedValue(server);
    const main = (await import("../../src/backend/main.mjs")).default.main;
    await main(runtime);
    expect(log.info).toHaveBeenCalledWith("@eliware/knit is starting");
    expect(runStore.markInterrupted).toHaveBeenCalled();
    expect(runStore.pruneBefore).toHaveBeenCalledWith(expect.any(String));
    expect(sessionStore.deleteExpired).toHaveBeenCalled();
    expect(createApp).toHaveBeenCalledWith(
      expect.objectContaining({
        runStore,
        sessionStore: sessionStore.store,
        authClient,
      }),
    );
    expect(startDiscordClient).toHaveBeenCalledWith({ log, targetLoader });
    expect(startApp).toHaveBeenCalledWith({ appInstance: app, log });
    const signalOptions = registerSignals.mock.calls.at(-1)[0];
    await signalOptions.shutdownHook("SIGTERM");
    await signalOptions.shutdownHook("SIGINT");
    expect(server.close).toHaveBeenCalled();
    expect(stopDiscordClient).toHaveBeenCalledWith(null);
    expect(database.end).toHaveBeenCalled();
    expect(database.end).toHaveBeenCalledTimes(1);
    expect(errorHandlers.removeHandlers).toHaveBeenCalled();
  });

  test("continues shutdown when the HTTP server fails to close", async () => {
    const server = { close: jest.fn().mockRejectedValue(new Error("close failed")) };
    createApp.mockResolvedValue({});
    startApp.mockResolvedValue(server);
    await (await import("../../src/backend/main.mjs")).default.main(runtime);
    await registerSignals.mock.calls.at(-1)[0].shutdownHook("SIGTERM");
    expect(stopDiscordClient).toHaveBeenCalled();
    expect(database.end).toHaveBeenCalled();
    expect(errorHandlers.removeHandlers).toHaveBeenCalled();
    expect(log.warn).toHaveBeenCalledWith(
      "@eliware/knit could not close a resource",
      expect.any(Object),
    );
  });

  test("propagates startup errors and closes resources", async () => {
    const error = new Error("startup failed");
    const activeDiscordClient = {};
    startDiscordClient.mockResolvedValue(activeDiscordClient);
    createApp.mockRejectedValue(error);
    await expect((await import("../../src/backend/main.mjs")).default.main(runtime)).rejects.toBe(
      error,
    );
    expect(stopDiscordClient).toHaveBeenCalledWith(activeDiscordClient);
    expect(database.end).toHaveBeenCalled();
    expect(errorHandlers.removeHandlers).toHaveBeenCalled();
  });

  test("rejects invalid target configuration before opening MariaDB", async () => {
    validateAll.mockResolvedValueOnce(false);
    await expect((await import("../../src/backend/main.mjs")).default.main()).rejects.toThrow(
      "@eliware/knit target configuration validation failed",
    );
    expect(databaseFactory).not.toHaveBeenCalled();
  });

  test("logs a failed scheduled session cleanup", async () => {
    const server = { close: jest.fn().mockResolvedValue(undefined) };
    createApp.mockResolvedValue({});
    startApp.mockResolvedValue(server);
    sessionStore.deleteExpired
      .mockResolvedValueOnce(0)
      .mockRejectedValueOnce(Object.assign(new Error("cleanup failed"), { code: "ER_DB" }));
    const callbacks = [];
    const setInterval = jest.spyOn(globalThis, "setInterval").mockImplementation((callback) => {
      callbacks.push(callback);
      return { unref: jest.fn() };
    });
    const clearInterval = jest.spyOn(globalThis, "clearInterval").mockImplementation(() => {});
    try {
      await (await import("../../src/backend/main.mjs")).default.main(runtime);
      callbacks[0]();
      await Promise.resolve();
      expect(log.warn).toHaveBeenCalledWith("Expired @eliware/knit sessions could not be removed", {
        code: "ER_DB",
      });
      await registerSignals.mock.calls.at(-1)[0].shutdownHook("SIGTERM");
    } finally {
      setInterval.mockRestore();
      clearInterval.mockRestore();
    }
  });

  test("closes started services when signal registration fails", async () => {
    const error = new Error("signal setup failed");
    const server = { close: jest.fn().mockRejectedValue(new Error("close failed")) };
    startDiscordClient.mockResolvedValue({ id: "discord" });
    stopDiscordClient.mockRejectedValueOnce(new Error("Discord close failed"));
    database.end.mockRejectedValueOnce(new Error("database close failed"));
    createApp.mockResolvedValue({});
    startApp.mockResolvedValue(server);
    registerSignals.mockImplementationOnce(() => {
      throw error;
    });
    await expect((await import("../../src/backend/main.mjs")).default.main(runtime)).rejects.toBe(
      error,
    );
    expect(server.close).toHaveBeenCalled();
    expect(stopDiscordClient).toHaveBeenCalledWith({ id: "discord" });
    expect(database.end).toHaveBeenCalled();
  });

  test("rejects invalid retention settings before opening MariaDB", async () => {
    const previous = process.env.KNIT_LOG_RETENTION_DAYS;
    process.env.KNIT_LOG_RETENTION_DAYS = "0";
    try {
      await expect(
        (await import("../../src/backend/main.mjs")).default.main(runtime),
      ).rejects.toThrow("KNIT_LOG_RETENTION_DAYS must be an integer from 1 to 3650");
      expect(databaseFactory).not.toHaveBeenCalled();
    } finally {
      if (previous === undefined) delete process.env.KNIT_LOG_RETENTION_DAYS;
      else process.env.KNIT_LOG_RETENTION_DAYS = previous;
    }
  });

  test("logs startup errors and exits with status 1", async () => {
    const error = new Error("startup failed");
    createApp.mockRejectedValue(error);
    const exit = jest.spyOn(process, "exit").mockImplementation(() => undefined);
    await (await import("../../src/backend/main.mjs")).default.start(runtime);
    expect(log.error).toHaveBeenCalledWith("@eliware/knit could not start", {
      code: undefined,
      message: "startup failed",
    });
    expect(exit).toHaveBeenCalledWith(1);
    exit.mockRestore();
  });

  test("does not start automatically when imported", async () => {
    const previousEnvironment = process.env.NODE_ENV;
    process.env.NODE_ENV = "development";
    try {
      await import("../../src/backend/main.mjs?automatic-start-test");
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
      expect(validateAll).not.toHaveBeenCalled();
    } finally {
      if (previousEnvironment === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = previousEnvironment;
    }
  });
});
