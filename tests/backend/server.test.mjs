import { jest } from "@jest/globals";
import startApp from "../../src/backend/server.mjs";

test("requires a Fastify app before server start", async () => {
  await expect(startApp({})).rejects.toThrow("Create the Fastify server before starting it");
  await expect(startApp()).rejects.toThrow("Create the Fastify server before starting it");
});

test("starts Fastify and logs the listener port", async () => {
  const appInstance = { listen: jest.fn().mockResolvedValue("http://0.0.0.0:1234") };
  const log = { info: jest.fn() };
  await expect(startApp({ appInstance, PORT: 1234, log })).resolves.toBe(appInstance);
  expect(appInstance.listen).toHaveBeenCalledWith({ port: 1234, host: "0.0.0.0" });
  expect(log.info).toHaveBeenCalledWith("@eliware/knit accepts connections on TCP endpoint 1234");
});

test("rejects ports outside the valid TCP range", async () => {
  const appInstance = { listen: jest.fn() };
  await expect(startApp({ appInstance, PORT: 65536 })).rejects.toThrow(
    "PORT must be an integer from 1 through 65535",
  );
  expect(appInstance.listen).not.toHaveBeenCalled();
});
