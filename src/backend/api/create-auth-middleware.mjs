import crypto from "node:crypto";

function createAuthMiddleware({ token = process.env.KNIT_API_TOKEN || "", allowedSubject } = {}) {
  return async function requireAuthentication(request, reply) {
    const authorization = request.headers.authorization || "";
    const supplied = Buffer.from(authorization.replace(/^Bearer\s+/iu, ""));
    const expected = Buffer.from(token);
    const bearerValid =
      token &&
      /^Bearer\s+/iu.test(authorization) &&
      supplied.length === expected.length &&
      crypto.timingSafeEqual(supplied, expected);
    if (bearerValid) return;
    const identity = request.session?.get("identity");
    if (identity && (!allowedSubject || identity.subject === allowedSubject)) return;
    return reply.code(401).send({ error: "Authentication required" });
  };
}

export default createAuthMiddleware;
Object.assign(createAuthMiddleware, { createAuthMiddleware });
