import fastifyCookie from "@fastify/cookie";
import fastifySession from "@fastify/session";

function isStrongSessionSecret(secret) {
  if (typeof secret !== "string" || !/^[A-Za-z0-9_-]{64}$/u.test(secret)) return false;
  const decoded = Buffer.from(secret, "base64url");
  return (
    decoded.length === 48 && decoded.toString("base64url") === secret && new Set(decoded).size >= 32
  );
}

async function registerKnitSession(server, { secret, store } = {}) {
  if (!isStrongSessionSecret(secret))
    throw new Error("Set KNIT_SESSION_SECRET to a 48-byte base64url secret");
  if (!store) throw new Error("A persistent MariaDB session store is required");
  await server.register(fastifyCookie);
  await server.register(fastifySession, {
    secret,
    store,
    cookieName: "knit_session",
    saveUninitialized: false,
    rolling: true,
    cookie: {
      path: "/",
      httpOnly: true,
      secure: "auto",
      sameSite: "lax",
      maxAge: 43_200_000,
    },
  });
}

export default registerKnitSession;
Object.assign(registerKnitSession, { registerKnitSession, isStrongSessionSecret });
