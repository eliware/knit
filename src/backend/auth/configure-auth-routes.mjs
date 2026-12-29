function configureAuthRoutes(server, { client, allowedSubject, log } = {}) {
  if (!client) throw new Error("An elid client is required");
  if (!allowedSubject) throw new Error("ELID_ALLOWED_SUBJECT is required");

  server.get("/auth/login", async (request, reply) => {
    try {
      const { authorizationUrl, transaction } = await client.createAuthorizationRequest();
      request.session.set("oauthTransaction", transaction);
      log?.info("elid sign-in started", { requestId: request.id });
      return reply.redirect(authorizationUrl);
    } catch (error) {
      log?.warn("elid sign-in could not start", { requestId: request.id, code: error?.code });
      return reply.code(503).send("Sign-in is unavailable.");
    }
  });

  server.get(
    "/auth/callback",
    {
      schema: {
        querystring: {
          type: "object",
          properties: {
            code: { type: "string" },
            state: { type: "string" },
            error: { type: "string" },
            error_description: { type: "string" },
          },
          required: ["state"],
          additionalProperties: false,
        },
      },
    },
    async (request, reply) => {
      const transaction = request.session.get("oauthTransaction");
      request.session.set("oauthTransaction", undefined);
      if (!transaction || !request.query.state || transaction.state !== request.query.state) {
        await request.session.destroy();
        return reply.code(400).send("The sign-in transaction is invalid or expired.");
      }
      if (request.query.error || !request.query.code)
        return reply.code(401).send("Sign-in failed.");
      try {
        const tokens = await client.exchangeAuthorizationCode({
          code: request.query.code,
          state: request.query.state,
          error: request.query.error,
          transaction,
        });
        if (!tokens.identity || tokens.identity.subject !== allowedSubject)
          throw new Error("Identity is not allowed");
        await request.session.regenerate();
        request.session.set("identity", tokens.identity);
        log?.info("elid sign-in completed", { requestId: request.id });
        return reply.redirect("/");
      } catch (error) {
        await request.session.destroy();
        log?.warn("elid sign-in failed", { requestId: request.id, code: error?.code });
        return reply.code(401).send("Sign-in failed.");
      }
    },
  );

  server.get("/auth/session", async (request, reply) => {
    const identity = request.session.get("identity");
    const authenticated = Boolean(identity && identity.subject === allowedSubject);
    return reply.send({ authenticated, identity: authenticated ? identity : null });
  });

  server.post("/auth/logout", async (request, reply) => {
    await request.session.destroy();
    return reply.code(204).send();
  });
}

export default configureAuthRoutes;
Object.assign(configureAuthRoutes, { configureAuthRoutes });
