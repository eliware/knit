import { log as logger } from "@eliware/common";

async function startApp({ appInstance, PORT = process.env.PORT || 1100, log = logger } = {}) {
  if (!appInstance) throw new Error("Create the Fastify server before starting it");
  const port = Number(PORT);
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw new Error("PORT must be an integer from 1 through 65535");
  await appInstance.listen({ port, host: "0.0.0.0" });
  log.info(`@eliware/knit accepts connections on TCP endpoint ${port}`);
  return appInstance;
}

export default startApp;
Object.assign(startApp, { startApp });
